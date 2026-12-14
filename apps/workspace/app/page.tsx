"use client";
import Admin from "./admin";
import Directory from "./directory";
import { useEffect, useState } from "react";
import {
  catalog,
  defaults,
  parseSettings,
  toggle,
  type Id,
  type Mode,
  type Settings,
} from "./settings";

const key = "jojo.preview.modules.v1";

export default function Page() {
  const [settings, setSettings] = useState<Settings>(defaults);
  const [status, setStatus] = useState("");
  const [ready, setReady] = useState(false);
  const { active, mode } = settings;
  const attendance = active.includes("attendance");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) setSettings(parseSettings(raw));
    } catch {
      setStatus("Pilihan lokal gagal dimuat. Pengaturan awal ditampilkan.");
    }
    setReady(true);
  }, []);

  const [session, setSession] = useState<{
    token: string;
    role: string;
    revision: number;
    organization: string;
    manage: boolean;
  } | null>(null);
  const [directory, openDirectory] = useState(false);
  const [busy, setBusy] = useState(false);
  async function login(form: FormData) {
    setBusy(true);
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form)),
      });
      if (!res.ok) {
        setStatus(
          res.status === 401
            ? "Email atau kata sandi salah, atau akun terkunci."
            : "Layanan masuk belum tersedia. Coba lagi.",
        );
        return;
      }
      await sync((await res.json()).token);
    } catch {
      setStatus("Koneksi gagal. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    if (!session) return;
    setBusy(true);
    try {
      const res = await fetch("/api/session", {
        method: "DELETE",
        headers: { authorization: "Bearer " + session.token },
      });
      if (!res.ok) throw Error();
      location.reload();
    } catch {
      setStatus("Gagal menutup sesi di server. Coba lagi.");
      setBusy(false);
    }
  }
  async function sync(token: string, next?: Settings) {
    setBusy(true);
    try {
      const res = await fetch("/api/modules", {
        method: next ? "PUT" : "GET",
        headers: {
          authorization: "Bearer " + token,
          "content-type": "application/json",
        },
        body: next
          ? JSON.stringify({ ...next, revision: session?.revision })
          : undefined,
        cache: "no-store",
      });
      if (!res.ok) {
        if (res.status === 401) {
          setSession(null);
          setSettings(defaults);
        }
        setStatus(
          res.status === 409
            ? "Versi atau dependensi berubah. Muat ulang data perusahaan."
            : res.status === 401
              ? "Sesi tidak valid atau kedaluwarsa."
              : "Permintaan gagal. Periksa akses dan muat ulang data.",
        );
        return;
      }
      const data = await res.json();
      setSettings(parseSettings(JSON.stringify(data)));
      setSession({
        token,
        revision: data.revision,
        role: data.role,
        organization: data.organization,
        manage: data.manage,
      });
      setStatus(
        next ? "Pengaturan perusahaan tersimpan." : "Data perusahaan dimuat.",
      );
    } catch {
      setStatus("Koneksi gagal. Muat ulang data untuk memeriksa perubahan.");
    } finally {
      setBusy(false);
    }
  }
  function save(next: Settings) {
    if (session) return sync(session.token, next);
    setSettings(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setStatus("Pilihan tersimpan di browser ini.");
    } catch {
      setStatus(
        "Penyimpanan gagal. Perubahan hanya berlaku sampai halaman dimuat ulang.",
      );
    }
  }

  function changeModule(id: Id) {
    const next = toggle(settings, id);
    if (next) return save(next);
    if (session && !active.includes("finance")) {
      setStatus(
        "Aktifkan Finance dan ubah sumber lembur ke manual sebelum menonaktifkan Attendance.",
      );
      return;
    }
    if (
      window.confirm(
        "Menonaktifkan Attendance akan mengubah sumber lembur Payroll ke manual. Lanjutkan?",
      )
    ) {
      const confirmed = toggle(settings, id, true);
      if (confirmed) save(confirmed);
    }
  }
  const [manageHR, manage] = useState(false);
  const canRead =
    session && ["owner", "hr"].includes(session.role) && active.includes("hr");
  const viewing = canRead && directory;
  const managing = canRead && manageHR;
  if (!ready) return <main>Memuat pengaturan…</main>;
  return (
    <div className="shell">
      <aside>
        <h2>
          Workspace<span>.</span>
        </h2>
        <small>{session ? session.organization : "PREVIEW"}</small>
        <nav>
          <p>Overview</p>
          {catalog
            .filter(([id]) => active.includes(id))
            .map(([id, name]) => (
              <p key={id}>{name}</p>
            ))}
          <p className="selected">
            {managing
              ? "Kelola HR"
              : viewing
                ? "Direktori karyawan"
                : "Module settings"}
          </p>
        </nav>
      </aside>
      <main>
        <header>
          <small>
            {managing
              ? "HR / ADMINISTRASI"
              : viewing
                ? "HR / KARYAWAN"
                : "SETTINGS / MODULES"}
          </small>
          <h1>
            {managing ? "Kelola HR" : viewing ? "Karyawan" : "Pengaturan modul"}
          </h1>
          <p>
            {managing
              ? "Kelola data karyawan, penempatan dan lamaran."
              : viewing
                ? "Data kerja perusahaan yang terhubung."
                : session
                  ? session.manage
                    ? "Perubahan langsung disimpan untuk perusahaan ini."
                    : "Akses hanya baca."
                  : "Pratinjau lokal. Masuk dengan akun kerja untuk membuka data perusahaan."}
          </p>
          <div className="access">
            {session ? (
              <>
                {canRead && (
                  <button
                    disabled={busy}
                    onClick={() => {
                      manage(false);
                      openDirectory(!viewing);
                    }}
                  >
                    {viewing ? "Pengaturan modul" : "Lihat karyawan"}
                  </button>
                )}
                {canRead && (
                  <button
                    disabled={busy}
                    onClick={() => {
                      openDirectory(false);
                      manage(!managing);
                    }}
                  >
                    {managing ? "Pengaturan modul" : "Kelola HR"}
                  </button>
                )}
                <strong>
                  {session.role.replaceAll("_", " ").toUpperCase()}
                </strong>
                <button disabled={busy} onClick={() => sync(session.token)}>
                  Muat ulang
                </button>
                <button disabled={busy} onClick={logout}>
                  Keluar
                </button>
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = e.currentTarget;
                  login(new FormData(f));
                  f.reset();
                }}
              >
                <input
                  required
                  type="email"
                  name="email"
                  placeholder="Email kerja"
                  aria-label="Email kerja"
                  autoComplete="username"
                />
                <input
                  required
                  type="password"
                  name="password"
                  placeholder="Kata sandi"
                  aria-label="Kata sandi"
                  autoComplete="current-password"
                />
                <button disabled={busy}>Masuk</button>
              </form>
            )}
          </div>
          <div role="status">{status}</div>
        </header>
        {managing && session ? (
          <Admin
            token={session.token}
            owner={session.manage}
            key={session.revision}
          />
        ) : viewing && session ? (
          <Directory key={session.revision} token={session.token} />
        ) : (
          <>
            <section>
              <div className="sectionHead">
                <h2>Available modules</h2>
                <span>{active.length} / 8 active</span>
              </div>
              <div className="modules">
                {catalog.map(([id, name, desc]) => (
                  <article key={id}>
                    <div>
                      <h3>{name}</h3>
                      <p>{desc}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      disabled={busy || session?.manage === false}
                      aria-label={name}
                      aria-checked={active.includes(id)}
                      className={active.includes(id) ? "on" : "off"}
                      onClick={() => changeModule(id)}
                    >
                      <i />
                    </button>
                  </article>
                ))}
              </div>
            </section>
            {active.includes("finance") && (
              <section>
                <h2>Payroll input source</h2>
                <p>Absensi bukan prasyarat penggajian manual.</p>
                <label htmlFor="mode">Overtime data source</label>
                <select
                  id="mode"
                  disabled={busy || session?.manage === false}
                  value={mode}
                  onChange={(e) =>
                    save({ ...settings, mode: e.target.value as Mode })
                  }
                >
                  <option value="manual">Manual input</option>
                  <option value="import">Excel import (planned)</option>
                  <option value="integrated" disabled={!attendance}>
                    Attendance integration (planned)
                  </option>
                  <option value="hybrid" disabled={!attendance}>
                    Hybrid (planned)
                  </option>
                </select>
                {!attendance && (
                  <p>Aktifkan Attendance untuk memilih integrasi.</p>
                )}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
