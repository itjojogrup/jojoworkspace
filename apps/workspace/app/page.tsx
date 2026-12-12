"use client";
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
    revision: number;
    organization: string;
    manage: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);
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
          <p className="selected">Module settings</p>
        </nav>
      </aside>
      <main>
        <header>
          <small>SETTINGS / MODULES</small>
          <h1>Configure your workspace.</h1>
          <p>
            {session
              ? session.manage
                ? "Perubahan langsung disimpan untuk perusahaan ini."
                : "Akses hanya baca."
              : "Pratinjau lokal. Masukkan token sesi untuk membuka data perusahaan."}
          </p>
          <div className="access">
            {session ? (
              <>
                <button disabled={busy} onClick={() => sync(session.token)}>
                  Muat ulang
                </button>
                <button disabled={busy} onClick={() => location.reload()}>
                  Keluar
                </button>
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = e.currentTarget;
                  const token = String(new FormData(f).get("token")).trim();
                  f.reset();
                  sync(token);
                }}
              >
                <input
                  type="password"
                  name="token"
                  aria-label="Token sesi"
                  placeholder="Token sesi"
                  required
                  autoComplete="off"
                  pattern="[0-9a-fA-F]{64}"
                />
                <button disabled={busy}>Hubungkan</button>
              </form>
            )}
          </div>
          <div role="status">{status}</div>
        </header>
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
            {!attendance && <p>Aktifkan Attendance untuk memilih integrasi.</p>}
          </section>
        )}
      </main>
    </div>
  );
}
