"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

const icons = {
  down: "M6 9l6 6 6-6",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  people:
    "M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M16 4a3.5 3.5 0 0 1 0 7m1 4q5 0 5 6",
  data: "M3 6a9 3.5 0 1 0 18 0 9 3.5 0 1 0-18 0v12a9 3.5 0 0 0 18 0V6 M3 12a9 3.5 0 0 0 18 0",
  recruit:
    "M4 7h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V9q0-2 2-2z M8 7V5q0-2 2-2h4q2 0 2 2v2 M2 12q10 4 20 0M12 13v3",
  directory:
    "M5 3h14v18H5zM3 8h3m-3 8h3M14.5 9a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0 M8 17q4-7 8 0",
  settings:
    "M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9 M10 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M12 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  file: "M5 3h9l5 5v13H5z M14 3v6h5M9 13h6m-6 4h4",
  finance:
    "M20 8H5a2 2 0 0 1 0-4h13v4M3 6v12a2 2 0 0 0 2 2h15V8M21 12h-5a2 2 0 0 0 0 4h5z",
  time: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2",
  ops: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  chart: "M4 20v-6m7 6V10m7 10V7M3 9l6-5 5 2 6-4",
  training: "M2 9l10-5 10 5-10 5zM6 12v5q6 5 12 0v-5m4-3v8",
  self: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "M5 5l14 14M19 5L5 19",
  sidebar: "M3 4h18v16H3zM9 4v16",
  up: "M5 12l7-7 7 7M12 5v15",
  exit: "M10 4H4v16h6m5-13 5 5-5 5M8 12h12",
};
type Glyph = keyof typeof icons;
function Icon({ name }: { name: Glyph }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  );
}
const sections: [string, Glyph, Glyph[]][] = [
  ["Kepegawaian", "people", ["people", "directory", "recruit", "file"]],
  ["Kehadiran & cuti", "time", ["time", "self"]],
  ["Operasional", "ops", ["ops", "chart", "training"]],
  ["Penggajian", "finance", ["finance"]],
  ["Pengaturan", "settings", ["data", "settings"]],
];
const terms: Partial<Record<Glyph, string>> = {
  people: "hr pegawai mutasi penempatan ktp cv",
  data: "brand outlet lokasi jabatan divisi perusahaan cv struktur organisasi master data",
  recruit: "lowongan kandidat pelamar seleksi recruitment",
  time: "absen shift jadwal koreksi kehadiran attendance",
  self: "cuti izin surat permohonan",
  finance: "gaji payroll periode verifikasi",
  ops: "harian planning daily report",
  training: "training evaluasi",
  chart: "evaluasi performance",
  settings: "administrasi aktifkan nonaktifkan modul",
};
const short: Partial<Record<Glyph, string>> = {
  people: "Karyawan",
  recruit: "Rekrutmen",
  time: "Absensi",
  data: "Master",
  finance: "Keuangan",
  self: "Pengajuan",
  file: "Surat",
  ops: "Operasi",
  training: "Pelatihan",
  chart: "Kinerja",
  settings: "Pengaturan",
  directory: "Direktori",
};
export default function WorkspaceShell({
  menus,
  visible,
  current,
  select,
  organization,
  role,
  actions,
  busy,
  children,
}: {
  menus: string[];
  visible: (i: number) => boolean;
  current: number;
  select: (i: number) => void;
  organization: string;
  role: string;
  actions: ReactNode;
  busy: boolean;
  children: ReactNode;
}) {
  const [compact, setCompact] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const main = useRef<HTMLElement>(null);
  const keys: Glyph[] = [
    "people",
    "data",
    "recruit",
    ...(menus.includes("Direktori") ? ["directory" as const] : []),
    "settings",
    "file",
    "finance",
    "time",
    "ops",
    "chart",
    "training",
    "self",
  ];
  const allowed = (k: Glyph) => keys.includes(k) && visible(keys.indexOf(k));
  const quick = (
    [
      "people",
      "recruit",
      "time",
      "data",
      "self",
      "finance",
      "file",
      "ops",
      "training",
      "chart",
      "directory",
    ] as Glyph[]
  )
    .filter(allowed)
    .slice(0, 4);
  const active = keys[current];
  const group = sections.find(([, , items]) => items.includes(active))?.[0];
  const [expanded, expand] = useState<string | null>(group ?? null);
  const [query, search] = useState("");
  const term = query.toLowerCase().trim();
  useEffect(() => {
    expand(group ?? null);
  }, [group, current]);
  const toggle = () => {
    search("");
    try {
      localStorage.setItem("jojo.sidebar", compact ? "full" : "compact");
    } catch {}
    setCompact(!compact);
  };
  useEffect(() => {
    try {
      setCompact(localStorage.getItem("jojo.sidebar") === "compact");
    } catch {}
    const wide = matchMedia("(min-width: 851px)");
    const reset = () => {
      if (wide.matches) drawer.current?.close();
    };
    wide.addEventListener("change", reset);
    return () => wide.removeEventListener("change", reset);
  }, []);
  function go(i: number) {
    drawer.current?.close();
    search("");
    expand(
      sections.find(([, , items]) => items.includes(keys[i]))?.[0] ?? null,
    );
    if (current !== i) select(i);
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }
  function link(k: Glyph, mobile = false, child = false) {
    const i = keys.indexOf(k),
      label = menus[i];
    return (
      <button
        key={k}
        type="button"
        className="ws-link"
        aria-label={label}
        aria-current={current === i ? "page" : undefined}
        disabled={busy}
        title={label}
        onClick={() => go(i)}
      >
        {!child && <Icon name={k} />}
        <span>{mobile ? short[k] : label}</span>
      </button>
    );
  }
  function links(rail = false) {
    if (rail)
      return sections.flatMap(([, , items]) =>
        items.filter(allowed).map((k) => link(k)),
      );
    const groups = sections.map(([title, icon, items]) => {
      const available = items.filter(allowed);
      const matches = available.filter((k) =>
        [title, menus[keys.indexOf(k)], terms[k], short[k]]
          .join(" ")
          .toLowerCase()
          .includes(term),
      );
      if (!matches.length) return null;
      if (available.length === 1) return link(matches[0]);
      const shown = Boolean(term) || expanded === title;
      return (
        <div className="ws-group" key={title}>
          <button
            type="button"
            className="ws-link ws-parent"
            aria-expanded={shown}
            aria-disabled={term ? true : undefined}
            data-current={group === title}
            onClick={() => {
              if (!term) expand(shown ? null : title);
            }}
          >
            <Icon name={icon} />
            <span>{title}</span>
            <Icon name="down" />
          </button>
          {shown && (
            <div className="ws-tree">
              {matches.map((k) => (
                <div key={k}>{link(k, false, true)}</div>
              ))}
            </div>
          )}
        </div>
      );
    });
    return (
      <>
        <label className="ws-search">
          <Icon name="search" />
          <input
            type="search"
            placeholder="Cari menu"
            aria-label="Cari menu"
            value={query}
            onInput={(e) => search(e.currentTarget.value)}
          />
        </label>
        {groups.some(Boolean) ? (
          groups
        ) : (
          <p role="status" className="ws-empty">
            Menu tidak ditemukan. Coba kata lain.
          </p>
        )}
      </>
    );
  }
  const open = () => {
    search("");
    expand(group ?? null);
    drawer.current?.showModal();
  };
  const initials = organization
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
  return (
    <div className={"shell ws" + (compact ? " is-compact" : "")}>
      <aside className="ws-side">
        <div className="ws-logo">
          <strong>JOJO.</strong>
          <span>Workspace</span>
        </div>
        <nav aria-label="Navigasi utama">{links(compact)}</nav>
        <div className="ws-account" title={organization}>
          <b>{initials}</b>
          <div>
            <strong>{organization}</strong>
            <small>Workspace internal</small>
          </div>
        </div>
      </aside>
      <div className="ws-page">
        <header className="ws-head">
          <button
            className="ws-icon ws-toggle"
            aria-expanded={!compact}
            aria-label={compact ? "Perluas sidebar" : "Ringkas sidebar"}
            onClick={toggle}
          >
            <Icon name="sidebar" />
          </button>
          <button
            className="ws-icon ws-open"
            aria-label="Buka navigasi"
            onClick={open}
          >
            <Icon name="menu" />
          </button>
          <div className="ws-path">
            {group !== menus[current] && <span>{group}</span>}
            <strong>{menus[current]}</strong>
          </div>
          <div className="ws-role">{role.replaceAll("_", " ")}</div>
          <div className="ws-actions">{actions}</div>
        </header>
        <main tabIndex={-1} ref={main}>
          {children}
        </main>
        <footer className="ws-foot">
          <span>{organization} · Workspace</span>
          <button className="ws-icon" onClick={() => go(current)}>
            <Icon name="up" />
            Ke atas
          </button>
        </footer>
      </div>
      <nav className="ws-dock" aria-label="Akses cepat">
        {quick.map((k) => link(k, true))}
        <button
          type="button"
          className="ws-link"
          aria-haspopup="dialog"
          aria-current={!quick.includes(active) ? "page" : undefined}
          onClick={open}
        >
          <Icon name="menu" />
          <span>Menu</span>
        </button>
      </nav>
      <dialog
        ref={drawer}
        aria-label="Semua menu"
        className="ws-sheet"
        onClick={(e) => {
          if (e.target === e.currentTarget) drawer.current?.close();
        }}
      >
        <div>
          <div className="ws-sheet-title">
            <strong>{organization}</strong>
            <button
              className="ws-icon"
              aria-label="Tutup menu"
              onClick={() => drawer.current?.close()}
            >
              <Icon name="close" />
            </button>
          </div>
          <nav aria-label="Daftar modul">{links()}</nav>
        </div>
      </dialog>
    </div>
  );
}
export function SignOut() {
  return (
    <>
      <Icon name="exit" />
      <span>Keluar</span>
    </>
  );
}
