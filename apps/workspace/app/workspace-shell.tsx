"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

const icons = {
  inventory: "M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7 5l9 5",
  tasks: "M9 5H5v16h14V5h-4M9 3h6v4H9zM8 14l3 3 5-6",
  team: "M9 3h6v5H9zM12 8v4M5 16v-4h14v4M2 16h6v5H2zM16 16h6v5h-6z",
  accounts:
    "M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M16 11l2 2 4-5",
  roles: "M4 6h16v15H4zM9 3h6v5H9zM8 12h8M8 16h5",
  rights: "M12 2l9 4v5q0 7-9 11-9-4-9-11V6zM8 11l3 3 5-5",
  history: "M3 5v6h6M3 11a9 9 0 1 1 2 7M12 7v5l4 2",
  list: "M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1",
  columns: "M3 4h18v16H3z M9 4v16M15 4v16",
  pin: "M12 22Q4 14 4 9a8 8 0 1 1 16 0q0 5-8 13M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  shop: "M3 10l2-6h14l2 6q-2 4-6 1-3 3-6 0-4 3-6-1M5 12v8h14v-8M9 20v-5h6v5",
  building: "M4 21V3h11v18M15 9h5v12H2M8 7h3M8 11h3M8 15h3",
  check: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7",
  flag: "M5 21V4q4-3 8 0t7 0v10q-3 3-7 0t-8 0",
  pause: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M10 8v8m4-8v8",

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
export function Icon({ name }: { name: Glyph }) {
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
const sections: [string, Glyph[]][] = [
  ["Kepegawaian", ["people", "directory", "recruit", "file", "time", "self"]],
  [
    "Operasional",
    ["ops", "chart", "training", "finance", "inventory", "tasks"],
  ],
  [
    "Administrasi",
    ["data", "team", "accounts", "roles", "rights", "history", "settings"],
  ],
];
const terms: Partial<Record<Glyph, string>> = {
  inventory: "aset serah terima inventaris perawatan",
  tasks: "tugas onboarding offboarding checklist",
  team: "area outlet tim atasan wilayah cakupan struktur organisasi",
  accounts: "akun user sesi undangan",
  roles: "role jabatan",
  rights: "permission izin",
  history: "log aktivitas riwayat",
  people: "hr pegawai mutasi penempatan ktp cv nonaktif resign tanggal lahir",
  data: "brand outlet lokasi jabatan divisi perusahaan cv struktur organisasi master data alasan keluar",
  recruit: "lowongan kandidat pelamar seleksi recruitment onboarding",
  time: "absen shift jadwal koreksi kehadiran attendance",
  self: "cuti izin surat permohonan",
  file: "kontrak dokumen permintaan surat tinjauan",
  finance: "gaji payroll periode verifikasi",
  ops: "harian planning daily report tindakan perbaikan",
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
    "accounts",
    "roles",
    "rights",
    "history",
    "team",
    "inventory",
    "tasks",
  ];
  const allowed = (k: Glyph) =>
    keys.includes(k) &&
    keys.indexOf(k) < menus.length &&
    visible(keys.indexOf(k));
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
  const group = sections.find(([, items]) => items.includes(active))?.[0];
  const [closed, setClosed] = useState<string[]>([]);
  const [query, search] = useState("");
  const term = query.toLowerCase().trim();
  const desktopSearch = useRef<HTMLInputElement>(null);
  const mobileSearch = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (group) setClosed((prev) => prev.filter((t) => t !== group));
  }, [group, current]);
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== "k")
        return;
      if (document.querySelector("dialog[open]") && !drawer.current?.open)
        return;
      e.preventDefault();
      const wide = matchMedia("(min-width: 851px)").matches;
      if (wide) setCompact(false);
      else if (!drawer.current?.open) drawer.current?.showModal();
      requestAnimationFrame(() => {
        const field = wide ? desktopSearch.current : mobileSearch.current;
        field?.focus();
        field?.select();
      });
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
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
    setClosed((prev) =>
      prev.filter(
        (title) =>
          !sections.some(
            ([t, items]) => title === t && items.includes(keys[i]),
          ),
      ),
    );
    if (current !== i) select(i);
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }
  function link(k: Glyph, mobile = false) {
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
        <Icon name={k} />
        <span>{mobile ? short[k] : label}</span>
      </button>
    );
  }
  function links(rail = false, mobile = false) {
    const groups = sections.map(([title, items]) => {
      const matches = items.filter(allowed).filter((k) => {
        const words = [title, menus[keys.indexOf(k)], terms[k], short[k]]
          .join(" ")
          .toLowerCase();
        return rail || term.split(/\s+/).every((word) => words.includes(word));
      });
      if (!matches.length) return null;
      const shown = rail || !!term || !closed.includes(title);
      return (
        <div className="ws-group" key={title}>
          {!rail &&
            (term ? (
              <div className="ws-caption">{title}</div>
            ) : (
              <button
                className="ws-parent"
                type="button"
                aria-expanded={shown}
                data-current={group === title}
                onClick={() =>
                  setClosed((prev) =>
                    shown ? [...prev, title] : prev.filter((t) => t !== title),
                  )
                }
              >
                {title}
                <Icon name="down" />
              </button>
            ))}
          {shown && (
            <div className="ws-tree">{matches.map((k) => link(k))}</div>
          )}
        </div>
      );
    });
    return (
      <>
        {!rail && (
          <label className="ws-search">
            <Icon name="search" />
            <input
              type="search"
              ref={mobile ? mobileSearch : desktopSearch}
              placeholder="Cari menu"
              aria-label="Cari menu"
              aria-keyshortcuts="Control+k Meta+k"
              value={query}
              onInput={(e) => search(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && query) {
                  e.preventDefault();
                  search("");
                }
                if (e.key === "Enter" && term)
                  e.currentTarget
                    .closest("nav")
                    ?.querySelector<HTMLButtonElement>(".ws-tree button")
                    ?.click();
              }}
            />
            {!mobile && !query && <kbd>Ctrl K</kbd>}
          </label>
        )}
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
    if (group) setClosed((prev) => prev.filter((t) => t !== group));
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
          <strong aria-label="JOJO" role="img" />
          <span>Workspace</span>
        </div>
        <nav aria-label="Navigasi utama">{links(compact)}</nav>
        <div className="ws-account" title={organization}>
          <b>{initials}</b>
          <div>
            <strong>{organization}</strong>
            <small>{role.replaceAll("_", " ")}</small>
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
          <nav aria-label="Daftar modul">{links(false, true)}</nav>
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
