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

  function save(next: Settings) {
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
        <small>PREVIEW</small>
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
            Aktifkan modul sesuai kebutuhan. Simulasi ini menyimpan pilihan di
            browser ini saja. Pengaturan server tidak berubah.
          </p>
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
