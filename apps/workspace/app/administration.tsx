"use client";
import { useEffect, useState, type FormEvent } from "react";

export const adminMenus = ["Pengguna", "Peran", "Hak akses", "Log audit"];
const intro = [
  "Kelola undangan, peran, status dan sesi akun internal.",
  "Lihat anggota dan tanggung jawab setiap peran sistem.",
  "Batasi tindakan setiap peran di organisasi ini. Aturan modul dan persetujuan tetap berlaku.",
  "Telusuri perubahan administrasi, HR, modul dan pengajuan.",
];
type User = {
  id: number;
  name: string;
  email: string;
  role: string;
  self: boolean;
  status: string;
  version: string;
  last: string | null;
  sessions: number;
  assigned?: boolean;
};
type Role = { name: string; code: string; blocked: string[] };
type Entry = {
  at_time: string;
  source: string;
  event: string;
  ref: string;
  actor: string;
  note?: string;
};
type Change = { verb: string; user?: User; role?: Role; permission?: string };
const permissions: Record<string, string> = {
  employees: "Tambah, ubah dan nonaktifkan karyawan",
  master: "Ubah data master",
  recruit: "Buat lowongan dan pindahkan kandidat",
  submit: "Buat, edit dan kirim pengajuan",
  review: "Tinjau dan selesaikan pengajuan",
};
const verbs: Record<string, string> = {
  invite: "Undang pengguna",
  assign_recruiter: "Tugaskan rekrutmen",
  rename: "Edit nama",
  renew: "Buat kode baru",
  cancel: "Batalkan undangan",
  role: "Ubah peran",
  disable: "Nonaktifkan akun",
  enable: "Aktifkan akun",
  revoke: "Cabut semua sesi",
  block: "Batasi",
  restore: "Pulihkan",
};
const events: Record<string, string> = {
  admin_area: "Tambah area",
  admin_rename_area: "Edit area",
  admin_archive_area: "Arsipkan area",
  admin_restore_area: "Pulihkan area",
  admin_place: "Penempatan outlet",
  admin_report: "Atasan langsung",
  admin_link: "Tautan akun",
  admin_grant: "Cakupan direktori",
  admin_revoke_scope: "Cabut cakupan",
  admin_asset_add: "Tambah aset",
  admin_asset_edit: "Edit aset",
  admin_asset_assign: "Serahkan aset",
  admin_asset_return: "Pengembalian aset",
  admin_asset_archive: "Arsipkan aset",
  admin_asset_restore: "Pulihkan aset",
  admin_asset_maintenance: "Perawatan aset",
  admin_asset_ready: "Selesai perawatan",
  admin_task_add: "Tambah tugas",
  admin_task_edit: "Edit tugas",
  admin_task_done: "Selesaikan tugas",
  admin_task_reopen: "Buka kembali tugas",
  admin_task_archive: "Arsipkan tugas",
  admin_task_restore: "Pulihkan tugas",
  module_change: "Perubahan modul",
  approved: "Disetujui",
  done: "Selesai",
  review: "Ditinjau",
  archived: "Draf diarsipkan",
  draft: "Draf",
  create: "Tambah karyawan",
  edit: "Edit karyawan",
  exit: "Karyawan keluar",
  job: "Lowongan",
  stage: "Tahap seleksi",
  ...Object.fromEntries(
    Object.entries(verbs).map(([k, v]) => ["admin_" + k, v]),
  ),
};
const date = (value: string | null) =>
  value
    ? new Date(value).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Jakarta",
      }) + " WIB"
    : "Belum pernah";
async function request(body: object, signal?: AbortSignal) {
  const r = await fetch("/api/admin", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
    cache: "no-store",
  });
  if (r.status === 401) {
    location.reload();
    throw Error("Sesi berakhir.");
  }
  if (!r.ok)
    throw Error(
      "Permintaan gagal. Periksa data, hak akses atau email yang sudah terdaftar. Segarkan daftar sebelum mencoba kembali.",
    );
  return r.json();
}
export default function Administration({
  menu,
  onBusy,
}: {
  menu: number;
  onBusy: (state: boolean) => void;
}) {
  const [users, setUsers] = useState<User[]>([]),
    [roles, setRoles] = useState<Role[]>([]),
    [logs, setLogs] = useState<Entry[]>([]);
  const [search, find] = useState(""),
    [selected, select] = useState("hr"),
    [source, filter] = useState(""),
    [page, go] = useState(0);
  const [error, fail] = useState(""),
    [busy, wait] = useState(true),
    [reload, refresh] = useState(0),
    [change, edit] = useState<Change | null>(null),
    [code, show] = useState(""),
    [notice, tell] = useState("");
  useEffect(() => {
    const c = new AbortController();
    wait(true);
    fail("");
    setLogs([]);
    request(
      menu === 3
        ? { action: "admin_audit", source, page: String(page) }
        : { action: "admin_directory" },
      c.signal,
    )
      .then((d) => {
        if (c.signal.aborted) return;
        if (menu === 3) setLogs(d.events);
        else {
          setUsers(d.users);
          setRoles(d.roles);
        }
      })
      .catch((e) => {
        if (!c.signal.aborted) fail(e.message);
      })
      .finally(() => {
        if (!c.signal.aborted) wait(false);
      });
    return () => c.abort();
  }, [menu, source, page, reload]);
  const title = (key: string) => roles.find((r) => r.code === key)?.name || key;
  function start(next: Change | null) {
    edit(next);
    fail("");
    show("");
    tell("");
    window.scrollTo(0, 0);
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!change || busy) return;
    const { verb, user, role, permission } = change;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (String(data.reason).trim().length < 3) {
      fail("Tulis alasan minimal tiga karakter.");
      return;
    }
    wait(true);
    onBusy(true);
    fail("");
    try {
      const result = await request({
        action: permission ? "admin_access" : "admin_user",
        ...data,
        verb,
        permission,
        entity: role?.code || data.entity,
        id: user?.id.toString(),
        version: user?.version,
      });
      if (!result?.ok) throw Error("Perubahan belum terkonfirmasi.");
      edit(null);
      show(result.inviteCode || "");
      tell("Perubahan tersimpan.");
      find("");
      refresh((n) => n + 1);
    } catch (e) {
      fail((e as Error).message);
      wait(false);
    } finally {
      onBusy(false);
    }
  }
  const choices = roles.filter((r) => r.code !== "owner");
  const selectedRole = roles.find((r) => r.code === selected);
  const matching = users.filter((u) =>
    [u.name, u.email, title(u.role), u.status]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  return (
    <section className="hr adm">
      <div className="heading">
        <div>
          <h1>{adminMenus[menu]}</h1>
          <p>{intro[menu]}</p>
        </div>
        {!change && !code && (
          <button disabled={busy} onClick={() => refresh((n) => n + 1)}>
            Segarkan
          </button>
        )}
        {!change && !code && menu === 0 && (
          <button
            className="save"
            disabled={busy}
            onClick={() => start({ verb: "invite" })}
          >
            Undang pengguna
          </button>
        )}
      </div>
      {error && <div role="alert">{error}</div>}
      {notice && !code && <p aria-live="polite">{notice}</p>}
      {code && (
        <div className="panel">
          <h2>Kode aktivasi sekali pakai</h2>
          <p>
            Berlaku 24 jam. Salin sekarang dan berikan langsung kepada penerima
            lewat jalur privat. Email tidak dikirim otomatis.
          </p>
          <code>{code}</code>
          <p>Penerima membuka halaman Aktivasi akun pertama kali.</p>
          <button onClick={() => show("")}>Tutup kode</button>
        </div>
      )}
      {busy && <p aria-live="polite">Memproses…</p>}
      <fieldset disabled={busy}>
        {change ? (
          <form onSubmit={save}>
            <h2>{verbs[change.verb]}</h2>
            {change.user && (
              <p>
                {change.user.name} · {change.user.email} ·{" "}
                {title(change.user.role)}
              </p>
            )}
            {change.permission && (
              <p>
                {change.role?.name} · {permissions[change.permission]}
                <br />
                Perubahan berlaku untuk semua pengguna peran ini dalam
                organisasi.
              </p>
            )}
            {change.verb === "assign_recruiter" && (
              <p>
                Buat profil rekrutmen untuk akun ini. Pengguna akan dapat
                melihat kandidat dan mengelola seleksi di organisasi ini. Email
                yang sudah terdaftar tidak akan ditautkan otomatis.
              </p>
            )}
            {change.verb === "rename" && (
              <label>
                Nama pengguna
                <input
                  required
                  name="name"
                  defaultValue={change.user?.name}
                  maxLength={120}
                />
              </label>
            )}
            {change.verb === "invite" && (
              <>
                <label>
                  Nama lengkap
                  <input name="name" required maxLength={120} />
                </label>
                <label>
                  Email kerja
                  <input type="email" name="email" required maxLength={150} />
                </label>
              </>
            )}
            {["role", "invite"].includes(change.verb) && (
              <>
                <label>
                  Peran
                  <select name="entity" required defaultValue="">
                    <option value="">Pilih peran</option>
                    {choices
                      .filter((r) => r.code !== change.user?.role)
                      .map((r) => (
                        <option key={r.code} value={r.code}>
                          {r.name}
                        </option>
                      ))}
                  </select>
                </label>
                <p>
                  HR dapat membaca data karyawan lintas outlet di organisasi
                  ini. Manajer dan supervisor hanya melihat pengajuan milik
                  sendiri. Perubahan peran mencabut sesi dan membatalkan kode
                  lama.
                </p>
              </>
            )}
            <label>
              Alasan perubahan
              <input
                name="reason"
                required
                minLength={3}
                maxLength={160}
                placeholder="Tanpa data sensitif"
              />
            </label>
            <div className="bar">
              <button className="save" type="submit">
                Konfirmasi
              </button>
              <button type="button" onClick={() => start(null)}>
                Batal
              </button>
            </div>
          </form>
        ) : menu === 0 ? (
          <>
            <div className="master-tools">
              <input
                type="search"
                aria-label="Cari pengguna"
                placeholder="Cari nama, email atau peran…"
                value={search}
                onInput={(e) => find(e.currentTarget.value)}
              />
              <b>{matching.length} pengguna</b>
            </div>
            {matching.map((u) => (
              <div key={u.id} className="master-row">
                <div>
                  <strong>
                    {u.name}
                    {u.self ? " (Anda)" : ""}
                  </strong>
                  <small>
                    {u.email} · {title(u.role)}
                  </small>
                  <details className="jj-detail">
                    <summary>Detail akun</summary>
                    <b>
                      {title(u.role)} · {u.status}
                    </b>
                    <p>Login terakhir · {date(u.last)}</p>
                    <p>
                      {u.sessions} sesi aktif · ID {u.id}
                    </p>
                    <p>
                      {roles.find((r) => r.code === u.role)?.blocked.length ||
                        0}{" "}
                      pembatasan peran
                    </p>
                  </details>
                </div>
                <span className={u.status === "Aktif" ? "green" : "badge"}>
                  {u.status}
                </span>
                {u.role !== "owner" && !u.self && (
                  <details>
                    <summary>Kelola</summary>
                    {u.role === "recruiter" &&
                      u.status === "Aktif" &&
                      !u.assigned && (
                        <button
                          onClick={() =>
                            start({ user: u, verb: "assign_recruiter" })
                          }
                        >
                          Tugaskan rekrutmen
                        </button>
                      )}
                    <button onClick={() => start({ user: u, verb: "rename" })}>
                      Edit nama
                    </button>
                    {(u.status === "Aktif"
                      ? ["role", "revoke", "disable"]
                      : u.status === "Nonaktif"
                        ? ["role", "enable"]
                        : u.status === "Diundang"
                          ? ["renew", "cancel"]
                          : ["role", "renew"]
                    ).map((verb) => (
                      <button
                        key={verb}
                        type="button"
                        onClick={() => start({ user: u, verb })}
                      >
                        {verbs[verb]}
                      </button>
                    ))}
                  </details>
                )}
              </div>
            ))}
            {!busy && !matching.length && <p>Tidak ada pengguna yang cocok.</p>}
          </>
        ) : menu === 1 ? (
          <>
            {roles.map((r) => (
              <div className="master-row" key={r.code}>
                <div>
                  <strong>{r.name}</strong>
                  <p>
                    {r.code === "owner"
                      ? "Pengaturan organisasi, administrasi akun, dokumen privat dan persetujuan."
                      : r.code === "hr"
                        ? "HR lintas outlet, rekrutmen sesuai penugasan dan pengajuan. Persetujuan keuangan oleh Owner."
                        : (
                            {
                              finance:
                                "Persiapan dan verifikasi penggajian sendiri. Persetujuan oleh Owner.",
                              payroll:
                                "Pengajuan periode dan perubahan gaji sendiri. Tanpa akses pembayaran.",
                              auditor:
                                "Baca log organisasi tanpa nama pelaku dan catatan privat.",
                              recruiter:
                                "Lowongan dan seleksi sesuai penugasan rekrutmen aktif. Tanpa akses data karyawan.",
                              training:
                                "Rencana dan evaluasi pelatihan milik sendiri.",
                              it_admin:
                                "Layanan mandiri dan tampilan status modul. Pengaturan tetap dikelola Owner.",
                              staff: "Permohonan cuti dan surat pribadi.",
                            } as Record<string, string>
                          )[r.code] ||
                          "Laporan, kinerja, absensi dan pengajuan pribadi. Akses tim belum aktif."}
                  </p>
                  <small>
                    {
                      users.filter(
                        (u) => u.role === r.code && u.status === "Aktif",
                      ).length
                    }{" "}
                    akun aktif · {r.blocked.length} pembatasan
                  </small>
                  <details>
                    <summary>Lihat anggota</summary>
                    {users
                      .filter((u) => u.role === r.code)
                      .map((u) => (
                        <p key={u.id}>
                          {u.name} · {u.status}
                        </p>
                      ))}
                    {!users.some((u) => u.role === r.code) && (
                      <p>Belum ada anggota.</p>
                    )}
                  </details>
                </div>
              </div>
            ))}
          </>
        ) : menu === 2 ? (
          <>
            <div className="view-tabs master-tabs">
              {roles.map((r) => (
                <button
                  key={r.code}
                  aria-pressed={selected === r.code}
                  onClick={() => select(r.code)}
                >
                  {r.name}
                </button>
              ))}
            </div>
            <p>
              Kontrol ini membatasi perubahan. Akses baca tetap mengikuti peran.
              Memulihkan izin hanya mengembalikan akses dasar.
            </p>
            {selectedRole &&
              Object.entries(permissions).map(([key, label]) => {
                const canEdit =
                  selected !== "owner" &&
                  (selected === "hr" ||
                    key === "submit" ||
                    (selected === "recruiter" && key === "recruit"));
                const blocked = selectedRole.blocked.includes(key);
                return (
                  <div className="master-row" key={key}>
                    <div>
                      <strong>{label}</strong>
                      <small>
                        {selected === "owner"
                          ? "Tetap untuk Owner"
                          : !canEdit
                            ? "Tidak tersedia untuk peran ini"
                            : blocked
                              ? "Dibatasi"
                              : "Mengikuti izin dasar"}
                      </small>
                    </div>
                    {canEdit && (
                      <button
                        onClick={() =>
                          start({
                            role: selectedRole,
                            permission: key,
                            verb: blocked ? "restore" : "block",
                          })
                        }
                      >
                        {blocked ? "Pulihkan" : "Batasi"}
                      </button>
                    )}
                  </div>
                );
              })}
          </>
        ) : (
          <>
            <div className="view-tabs master-tabs">
              {["", "Administrasi", "HR", "Modul", "Pengajuan"].map((v) => (
                <button
                  key={v}
                  aria-pressed={source === v}
                  onClick={() => {
                    filter(v);
                    go(0);
                  }}
                >
                  {v || "Semua"}
                </button>
              ))}
            </div>
            {logs.slice(0, 50).map((l, i) => (
              <div className="master-row" key={i}>
                <div>
                  <strong>
                    {events[l.event] || l.event.replaceAll("_", " ")}
                  </strong>
                  <small>
                    {l.actor} · {date(l.at_time)}
                  </small>
                  {l.note && <p>{l.note}</p>}
                </div>
                <span className="badge">
                  {l.source} · {l.ref.slice(0, 10)}
                </span>
              </div>
            ))}
            {!logs.length && !busy && !error && <p>Belum ada aktivitas.</p>}
            <div className="bar">
              <button disabled={!page} onClick={() => go(page - 1)}>
                Sebelumnya
              </button>
              Halaman {page + 1}
              <button disabled={logs.length <= 50} onClick={() => go(page + 1)}>
                Berikutnya
              </button>
            </div>
          </>
        )}
      </fieldset>
    </section>
  );
}
