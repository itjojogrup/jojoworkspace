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
  const [tab, choose] = useState(0);
  const [preview, showPreview] = useState(false);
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
      choose(0);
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
      setStatus(next ? "Pengaturan perusahaan tersimpan." : "");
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

  const canRead =
    session && ["owner", "hr"].includes(session.role) && active.includes("hr");
  const menus = [
    "Human Resources",
    "Master data",
    "Recruitment",
    "Direktori",
    "Administration",
  ];
  const current =
    canRead && (tab !== 2 || active.includes("recruitment")) ? tab : 4;
  if (!ready) return <main>Memuat…</main>;
  const loginOnly = !session && !preview;
  return (
    <div className="shell">
      <aside>
        <h2>
          <span>JOJO.</span> Workspace
        </h2>
        <small>WORKSPACE</small>
        <nav>
          {loginOnly ? (
            <>
              <b className="selected">Overview</b>
              {[
                "Human Resources",
                "Payroll",
                "Recruitment",
                "Attendance",
                "Operations",
                "Employee Services",
                "Approval Center",
                "Administration",
              ].map((t) => (
                <span key={t}>{t}</span>
              ))}
            </>
          ) : (
            menus.map(
              (t, i) =>
                (i === 4 ||
                  (canRead && (i !== 2 || active.includes("recruitment")))) && (
                  <button
                    key={t}
                    disabled={busy}
                    className={current === i ? "selected" : ""}
                    onClick={() => {
                      choose(i);
                      setStatus("");
                    }}
                  >
                    {t}
                  </button>
                ),
            )
          )}
        </nav>
        <small>JOJO GROUP / INTERNAL</small>
      </aside>
      <main>
        <div className="top">
          <span>
            Workspace　/　
            {loginOnly ? "Overview / Login Workspace" : menus[current]}
          </span>
          {session ? (
            <>
              <span className="badge">{session.role.toUpperCase()}</span>
              <button disabled={busy} onClick={() => sync(session.token)}>
                Muat ulang
              </button>
              <button disabled={busy} onClick={logout}>
                Keluar
              </button>
            </>
          ) : (
            <span className="badge">
              {preview ? "Pratinjau" : "Akun berwenang"}
            </span>
          )}
        </div>
        <div role="status">{status}</div>
        {loginOnly ? (
          <>
            <div className="heading">
              <div>
                <h1>Login Workspace</h1>
                <p>Akses internal berdasarkan identitas dan peran.</p>
              </div>
              <button className="save" form="login" disabled={busy}>
                Masuk
              </button>
            </div>
            <details>
              <summary>Lupa kata sandi?</summary>Hubungi administrator JOJO
              untuk pemulihan akun.
            </details>
            <form
              id="login"
              onSubmit={(e) => {
                e.preventDefault();
                login(new FormData(e.currentTarget));
              }}
            >
              <section>
                <h2>Informasi utama</h2>
                <div className="fields">
                  <label>
                    Email kerja
                    <input
                      name="email"
                      type="email"
                      autoComplete="username"
                      placeholder="Masukkan email kerja"
                      required
                    />
                  </label>
                  <label>
                    Kata sandi
                    <input
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="••••••••"
                      required
                    />
                  </label>
                </div>
              </section>
              <div className="actions">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    showPreview(true);
                    setStatus("");
                  }}
                >
                  Pratinjau modul
                </button>
                <button className="save" disabled={busy}>
                  {busy ? "Memeriksa…" : "Masuk"}
                </button>
              </div>
            </form>
          </>
        ) : current < 3 && session ? (
          <Admin
            key={current + "-" + session.revision}
            tab={current}
            token={session.token}
            owner={session.manage}
          />
        ) : current === 3 && session ? (
          <Directory token={session.token} key={session.revision} />
        ) : (
          <>
            <div className="heading">
              <div>
                <h1>Pengaturan modul</h1>
                <p>
                  {!session
                    ? "Pratinjau lokal. Perubahan hanya berlaku di browser ini."
                    : session.manage
                      ? "Perubahan langsung disimpan untuk perusahaan ini."
                      : "Akses hanya baca."}
                </p>
              </div>
              {!session && (
                <button
                  className="save"
                  onClick={() => {
                    showPreview(false);
                    setStatus("");
                  }}
                >
                  Kembali ke login
                </button>
              )}
            </div>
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
