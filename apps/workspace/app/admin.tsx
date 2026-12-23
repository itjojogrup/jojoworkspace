"use client";
import { useEffect, useState, FormEvent } from "react";

import { Icon } from "./workspace-shell";
import DocumentField from "./document-field";
import { EmployeeFields, type Profile } from "./employee-fields";

type Item = {
  id: number;
  name: string;
  brand_id?: number;
  company_id?: number;
  has_logo?: boolean;
  code?: string;
  timezone_name?: string;
  division_id?: number;
  revision?: string;
  description?: string;
  address?: string;
  city?: string;
  phone?: string;
  email?: string;
  npwp?: string;
  nib?: string;
  severity?: string;
  rehirable?: number;
};
type Hire = {
  candidate: string;
  full_name: string;
  email: string;
  phone: string;
  title: string;
  brand_id: number;
  outlet: number;
  position_id: number;
  start_date: string;
};
type Staff = Item & {
  join_date?: string;
  exit_date?: string;
  exit_reason_id?: number;
  can_rehire?: boolean | null;
  outlet_name?: string;
  outlet_active?: boolean;
  gaps?: string[];
  code: string;
  revision: string;
  active: boolean;
  location_id: number;
  company_id: number;
  position_id: number;
};
type Application = {
  id: string;
  name: string;
  title: string;
  stage: string;
  link_state: string;
  offer_status?: string;
};
export type Data = {
  activeCount: number;
  dateCount?: number;
  closedCount?: number;
  inactiveCount: number;
  stages: Record<string, number>;
  brands: Item[];
  companies: Item[];
  locations: Item[];
  positions: Item[];
  divisions: Item[];
  reasons: Item[];
  zones: string[];
  staff: Staff[];
  recruitment: boolean;
  canRecruit: boolean;
  jobs: {
    id: string;
    title: string;
    location: string;
    status: string;
    headcount: number;
  }[];
  applications: Application[];
};
const labels = {
  brand: "Brand",
  company: "Perusahaan / CV",
  location: "Outlet",
  division: "Divisi",
  position: "Jabatan",
  reason: "Alasan keluar",
  create: "Tambah karyawan",
  edit: "Edit dan mutasi",
  exit: "Nonaktifkan",
  reactivate: "Batalkan penonaktifan",
  rehire: "Rehire karyawan",
  job: "Draf lowongan",
  stage: "Ubah tahap",
};
type Action = keyof typeof labels;
const next: Record<string, string[]> = {
  Applied: ["Screening", "Rejected"],
  Screening: ["Interview", "Rejected"],
  Interview: ["Offering", "Rejected"],
};
const tabs = ["Data karyawan", "Data master", "Rekrutmen"];
function select(name: string, label: string, items: Item[], initial?: number) {
  return (
    <label>
      {label}
      <select required name={name} defaultValue={initial ?? ""}>
        <option value="">Pilih {label.toLowerCase()}</option>
        {items.map((i) => (
          <option key={i.id} value={i.id}>
            {i.name}
          </option>
        ))}
      </select>
    </label>
  );
}
export default function Admin({
  token,
  owner,
  tab,
  documents = false,
  extended = false,
  initialGap = "",
  simulate,
}: {
  token: string;
  owner: boolean;
  tab: number;
  documents?: boolean;
  extended?: boolean;
  initialGap?: string;
  simulate?: (body: object) => Data | void;
}) {
  const [detailStaff, showStaff] = useState<Staff | null>(null);
  const [detailProfile, setDetailProfile] = useState<{
    id: number; revision: string; owner: boolean; value?: Profile; error?: boolean;
  } | null>(null);
  const [detailTab, setDetailTab] = useState("Pekerjaan");
  const [category, setCategory] = useState<Action>("brand");
  const [lookup, setLookup] = useState("");
  const [archived, setArchived] = useState<Item[] | null>(null);
  const [impact, setImpact] = useState<{
    item: Item;
    revision: string;
    count: number;
    sources?: string;
    active: boolean;
  } | null>(null);
  const [correct, setCorrect] = useState<Item | null>(null);
  const [view, setView] = useState(initialGap ? "Tabel" : "Papan");
  const [draft, setDraft] = useState("");
  const [hires, setHires] = useState<Hire[]>([]);
  const [hire, chooseHire] = useState<Hire | null>(null);
  const [division, setDivision] = useState(0);
  const [outlet, setOutlet] = useState(0);
  const [profile, setProfile] = useState<Profile>({});
  const [data, set] = useState<Data | null>(null),
    [busy, wait] = useState(false),
    [message, notify] = useState(""),
    [target, dropTo] = useState(""),
    [filters, refine] = useState({
      gap: initialGap,
      brandFilter: "",
      locationFilter: "",
      state: initialGap ? "true" : "",
    });
  const [action, open] = useState<Action | null>(null),
    [staff, edit] = useState<Staff | null>(null),
    [app, review] = useState<Application | null>(null),
    [brand, filter] = useState(0);
  const [query, search] = useState(""),
    [page, go] = useState(0),
    [appPage, move] = useState(0),
    [version, reload] = useState(0);
  async function request(body: object, signal?: AbortSignal) {
    if (simulate) return simulate(body);
    const files = new FormData();
    const payload: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(body)) {
      if (v instanceof File) {
        if (!v.name) continue;
        if (!v.size || v.size > 5242880)
          throw Error("Batas berkas 5 MB. Pilih berkas yang tidak kosong.");
        files.set(k, v);
      } else payload[k] = v;
    }
    const multi = !!Array.from(files.keys()).length;
    if (multi) files.set("payload", JSON.stringify(payload));
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: {
        authorization: "Bearer " + token,
        ...(multi ? {} : { "content-type": "application/json" }),
      },
      body: multi ? files : JSON.stringify(payload),
      cache: "no-store",
      signal,
    });
    if (!res.ok)
      throw new Error(
        res.status === 403 || res.status === 401
          ? "Periksa sesi, hak akses, dan versi data. Muat ulang sebelum mencoba lagi."
          : res.status === 409
            ? action === "create" || action === "edit"
              ? "Kode karyawan atau NIK sudah digunakan."
              : "Kode sudah digunakan."
            : res.status === 400
              ? "Periksa isian, tanggal, tautan HTTPS, dan format berkas."
              : "Layanan tidak tersedia. Muat ulang untuk memastikan status penyimpanan.",
      );
    return res.json();
  }
  useEffect(() => {
    const controller = new AbortController();
    wait(true);
    request(
      {
        action: tab === 2 ? "recruitment_read" : "read",
        ...filters,
        query,
        page: String(page),
        appPage: String(appPage),
      },
      controller.signal,
    )
      .then((d) => {
        if (!controller.signal.aborted) set(d);
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          set(null);
          notify(e.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) wait(false);
      });
    return () => controller.abort();
  }, [token, filters, query, page, appPage, version]);
  useEffect(() => {
    setDetailProfile(null);
    setDetailTab("Pekerjaan");
    if (!detailStaff?.active || !extended) return;
    const controller = new AbortController();
    const { id, revision } = detailStaff;
    request({ action: "employee_profile", id: String(id), revision }, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted)
          setDetailProfile({ id, revision, owner, value });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setDetailProfile({ id, revision, owner, error: true });
      });
    return () => controller.abort();
  }, [detailStaff, token, owner, extended, version]);
  const visibleDetail = detailProfile && detailStaff &&
    detailProfile.id === detailStaff.id &&
    detailProfile.revision === detailStaff.revision &&
    detailProfile.owner === owner ? detailProfile : null;
  function detailValue(key: string) {
    const value = visibleDetail?.value?.[key];
    return value === null || value === undefined || value === ""
      ? "Belum diisi" : String(value);
  }
  function detailSaved(key: string) {
    return visibleDetail?.value?.[key] === true ? "Tersimpan" : "Belum tercatat";
  }
  async function start(
    a: Action | null,
    s: Staff | null = null,
    c: Application | null = null,
  ) {
    chooseHire(null);
    setHires([]);
    if (extended && a === "create" && data?.canRecruit) {
      wait(true);
      try {
        setHires((await request({ action: "hire_candidates" })).items);
      } catch (e) {
        notify((e as Error).message);
        return;
      } finally {
        wait(false);
      }
    }
    if (extended && a === "edit" && s) {
      wait(true);
      try {
        setProfile(
          await request({
            action: "employee_profile",
            id: String(s.id),
            revision: s.revision,
          }),
        );
      } catch (e) {
        notify((e as Error).message);
        return;
      } finally {
        wait(false);
      }
    } else setProfile({});
    showStaff(null);
    dropTo("");
    edit(s);
    window.scrollTo(0, 0);
    review(c);
    open(a);
    setDivision(
      data?.positions.find((p) => p.id === s?.position_id)?.division_id ?? 0,
    );
    setOutlet(s?.location_id ?? 0);
    filter(s?.brand_id ?? 0);
    notify("");
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !action) return;
    const body = Object.fromEntries(new FormData(e.currentTarget));
    const joined = staff?.join_date || body.join;
    if (
      (action === "create" || action === "edit") &&
      typeof joined === "string" &&
      typeof body.birth_date === "string" &&
      body.birth_date &&
      body.birth_date >= joined &&
      body.birth_date !== profile.birth_date
    ) {
      notify("Tanggal lahir harus sebelum tanggal masuk.");
      window.scrollTo(0, 0);
      return;
    }
    if (
      action === "exit" &&
      !confirm(
        "Nonaktifkan " + staff?.name + "? Riwayat kerja tetap tersimpan.",
      )
    )
      return;
    if ((action === "reactivate" || action === "rehire") &&
      !confirm(labels[action] + " " + staff?.name + "? Nomor karyawan tetap; perubahan dicatat.")) return;
    wait(true);
    notify("");
    try {
      await request({
        ...body,
        action,
        ...(staff ? { id: String(staff.id), revision: staff.revision } : {}),
        ...(app ? { id: app.id, from: app.stage } : {}),
      });
      start(null);
      notify(labels[action] + " berhasil disimpan.");
      reload((n) => n + 1);
    } catch (e) {
      notify((e as Error).message);
      wait(false);
    }
  }
  const master: Partial<Record<Action, Item[]>> = data
    ? {
        brand: data.brands,
        company: data.companies,
        location: data.locations,
        division: data.divisions,
        position: data.positions,
        ...(owner ? { reason: data.reasons } : {}),
      }
    : {};
  const name = (items: Item[], id: number) =>
    items.find((i) => i.id === id)?.name ?? "—";
  function relation(i: Item) {
    if (!data) return "";
    if (category === "brand") return i.code;
    if (category === "position") return name(data.divisions, i.division_id!);
    if (category === "location")
      return [
        name(data.brands, i.brand_id!),
        i.company_id ? name(data.companies, i.company_id) : "CV belum dipilih",
        i.timezone_name,
      ]
        .filter(Boolean)
        .join(" · ");
    if (category === "company") return name(data.brands, i.brand_id!);
    return "";
  }
  const masterHelp: Partial<Record<Action, string>> = {
    brand: "Buat brand sebelum menambahkan perusahaan atau outlet.",
    company:
      "Satu brand dapat memiliki beberapa CV. Setiap CV mengikuti satu brand.",
    location:
      "Pilih brand, lalu CV dan zona waktu. Penempatan karyawan mengikuti CV outlet.",
    division: "Buat divisi sebelum menambahkan jabatan.",
    position: "Nama jabatan harus unik dalam satu divisi.",
    reason: "Owner menetapkan kategori dan kelayakan untuk direkrut kembali.",
  };
  const matches = (archived ?? master[category] ?? []).filter((i) =>
    [i.name, relation(i)]
      .join(" ")
      .toLowerCase()
      .includes(lookup.trim().toLowerCase()),
  );
  async function inspectMaster(item?: Item) {
    if (busy || !owner) return;
    wait(true);
    notify("");
    try {
      if (item) {
        const check = await request({
          action: "master_impact",
          entity: category,
          id: String(item.id),
        });
        if (check.active !== (archived === null))
          throw Error("Status berubah. Muat ulang daftar.");
        setImpact({ ...check, item });
        window.scrollTo(0, 0);
      } else {
        const result = archived
          ? null
          : await request({ action: "master_archived", entity: category });
        setArchived(result?.items ?? null);
        setLookup("");
      }
    } catch (error) {
      notify((error as Error).message);
    } finally {
      wait(false);
    }
  }
  async function changeStatus(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!impact || busy || !owner) return;
    const reason = String(
      new FormData(e.currentTarget).get("reason") ?? "",
    ).trim();
    if (!reason) return notify("Alasan wajib diisi.");
    wait(true);
    try {
      await request({
        action: "master_status",
        entity: category,
        id: String(impact.item.id),
        to: impact.active ? "archive" : "restore",
        revision: impact.revision,
        reason,
      });
      notify(
        impact.active
          ? "Data diarsipkan. Riwayat tetap tersimpan."
          : "Data dipulihkan.",
      );
      setImpact(null);
      setArchived(null);
      setLookup("");
      reload((n) => n + 1);
    } catch {
      notify("Status belum berubah. Periksa kembali relasi dan versi data.");
      wait(false);
    }
  }
  async function openMaster(item: Item) {
    if (busy) return;
    wait(true);
    notify("");
    try {
      const detail = await request({
        action: "master_detail",
        entity: category,
        id: String(item.id),
      });
      if (!detail?.revision) throw Error("Muat ulang Data Master.");
      setCorrect({ ...item, ...detail });
      window.scrollTo(0, 0);
    } catch (error) {
      notify((error as Error).message);
    } finally {
      wait(false);
    }
  }
  async function saveMaster(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!correct || busy) return;
    const fields = new FormData(e.currentTarget);
    const updated = String(fields.get("name")).trim();
    const reason = String(fields.get("reason")).trim();
    const changes = Object.fromEntries(
      Array.from(fields.entries()).filter(
        ([k, value]) =>
          !["name", "reason"].includes(k) &&
          String(value).trim() !== String(correct[k as keyof Item] ?? ""),
      ),
    );
    if (!updated || !reason) return notify("Nama dan alasan wajib diisi.");
    if (updated === correct.name && !Object.keys(changes).length)
      return notify("Belum ada perubahan.");
    wait(true);
    try {
      await request({
        ...changes,
        action: "master_update",
        id: String(correct.id),
        entity: category,
        revision: correct.revision,
        name: updated,
        reason,
      });
      setCorrect(null);
      setLookup("");
      notify("Data diperbarui. Relasi tetap sama.");
      reload((n) => n + 1);
    } catch {
      notify(
        "Perubahan belum tersimpan. Periksa nama ganda, akses dan versi data. Segarkan sebelum mencoba lagi.",
      );
      wait(false);
    }
  }
  const pager = (n: number, change: (i: number) => void, more: boolean) =>
    (n > 0 || more) && (
      <div className="bar">
        <button disabled={!n} onClick={() => change(n - 1)}>
          Sebelumnya
        </button>
        Halaman {n + 1}
        <button disabled={!more} onClick={() => change(n + 1)}>
          Berikutnya
        </button>
      </div>
    );

  const filterCount =
    Object.values(filters).filter(Boolean).length + Number(!!query);
  const staffPage = data?.staff?.slice(0, 50) ?? [];
  const groups = [
    [
      "flag",
      "Perlu ditinjau",
      staffPage.filter((s) => s.active && s.gaps?.length),
    ],
    [
      "check",
      "Aktif lainnya",
      staffPage.filter((s) => s.active && !s.gaps?.length),
    ],
    ["pause", "Nonaktif", staffPage.filter((s) => !s.active)],
  ] as const;
  const lanes = ["Applied", "Screening", "Interview", "Offering"];
  const titles = ["Pelamar baru", "Review", "Interview", "Offer"];
  const metrics =
    data &&
    (tab === 0
      ? [
          ["Karyawan aktif", data.activeCount, "Master karyawan"],
          ["Nonaktif", data.inactiveCount, "Riwayat kerja"],
          ["Brand", data.brands.length, "Brand aktif"],
          ["Outlet", data.locations.length, "Lokasi aktif"],
        ]
      : [
          ["Lowongan", data.jobs.length, "Termasuk draf"],
          ["Pelamar baru", data.stages?.Applied ?? 0, "Perlu screening"],
          ["Interview", data.stages?.Interview ?? 0, "Tahap wawancara"],
          ["Offer", data.stages?.Offering ?? 0, "Tahap penawaran"],
        ]);
  return (
    <section className="hr">
      {detailStaff && data && (
        <dialog className="jj-person" style={{width:"min(680px, 92vw)"}}
          ref={el=>{if(el && !el.open) el.showModal()}}
          aria-labelledby="jj-person-name" onClose={()=>showStaff(null)}>
          <small>Profil karyawan · {detailStaff.code}</small>
          <h2 id="jj-person-name">{detailStaff.name}</h2>
          <p><span className={detailStaff.active ? "green" : "badge"}>
            {detailStaff.active ? "Aktif" : "Nonaktif"}
          </span></p>
          <div className="view-tabs" role="group" aria-label="Bagian profil">
            {["Pekerjaan", ...(extended && detailStaff.active
              ? ["Kontak", "Pribadi", ...(owner ? ["Dokumen & identitas"] : [])]
              : [])].map(t => (
              <button type="button" key={t} aria-pressed={detailTab === t}
                onClick={()=>setDetailTab(t)}>{t}</button>
            ))}
          </div>
          {detailTab === "Pekerjaan" ? (
            <dl>
              {[
                ["Kode karyawan", detailStaff.code],
                ["Brand", name(data.brands,detailStaff.brand_id!)],
                ["Perusahaan / CV", name(data.companies,detailStaff.company_id)],
                ["Outlet", detailStaff.outlet_name || name(data.locations,detailStaff.location_id)],
                ["Divisi", name(data.divisions,data.positions.find(p=>p.id===detailStaff.position_id)?.division_id ?? 0)],
                ["Jabatan", name(data.positions,detailStaff.position_id)],
                ["Tanggal masuk", detailStaff.join_date || "Belum diisi"],
                ...(!detailStaff.active ? [["Tanggal keluar", detailStaff.exit_date || "Belum tercatat"]] : []),
                ["Penempatan", detailStaff.outlet_active === false ? "Outlet nonaktif" : "Lihat data outlet"],
                ["Perlu ditinjau",detailStaff.gaps?.join(" · ") || "Tidak ada penanda"]
              ].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          ) : !visibleDetail ? (
            <p role="status">Memuat profil sesuai hak akses…</p>
          ) : visibleDetail.error || !visibleDetail.value ? (
            <p role="alert">Profil tambahan tidak tersedia. Periksa akses atau muat ulang daftar.</p>
          ) : (
            <dl>
              {(detailTab === "Kontak" ? [
                ["Nomor HP",detailValue("phone")], ["Email",detailValue("email")],
                ["Alamat domisili",detailValue("address_current")], ["Alamat KTP",detailValue("address_ktp")]
              ] : detailTab === "Pribadi" ? [
                ["Tempat lahir",detailValue("birth_place")], ["Tanggal lahir",detailValue("birth_date")],
                ...(owner ? [
                  ["Agama",detailValue("religion")], ["Golongan darah",detailValue("blood_type")],
                  ["Status pernikahan",detailValue("marital_status")], ["Nama ibu kandung",detailValue("mother_name")],
                  ["Jumlah anak",detailValue("children_count")]
                ] : [])
              ] : owner && detailTab === "Dokumen & identitas" ? [
                ["KTP",detailValue("ktp_source")], ["CV",detailValue("cv_source")],
                ["NIK",detailSaved("nik_saved")], ["NPWP",detailSaved("npwp_saved")],
                ["Bank",detailValue("bank_name")], ["Rekening",detailSaved("account_saved")]
              ] : []).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          )}
          {detailTab === "Dokumen & identitas" && owner && <p><small>Nomor identitas dan rekening tidak ditampilkan. Status berkas bukan bukti verifikasi dokumen.</small></p>}
          {!detailStaff.active && <p><small>Profil tambahan nonaktif belum tersedia melalui API ini.</small></p>}
          {!detailStaff.active && <div className="staff-actions">
            <button type="button" onClick={()=>start("reactivate",detailStaff)}>Batalkan penonaktifan</button>
            <button type="button" disabled={detailStaff.can_rehire !== true} onClick={()=>start("rehire",detailStaff)}>Rehire</button>
            {detailStaff.can_rehire !== true && <small>Alasan keluar tidak mengizinkan rehire.</small>}
          </div>}
          <form method="dialog"><button>Tutup</button></form>
        </dialog>
      )}
      <fieldset disabled={busy}>
        <div className="heading">
          <div>
            <h1>{tabs[tab]}</h1>
            <p>
              {
                [
                  "Kelola data karyawan dan penempatan.",
                  "Kelola struktur organisasi dan lokasi kerja.",
                  "Kelola proses seleksi pelamar.",
                ][tab]
              }
            </p>
          </div>
          {data && !action && (tab === 0 || (tab === 2 && data.canRecruit)) && (
            <button
              className="save"
              onClick={() => start(tab === 0 ? "create" : "job")}
            >
              {tab === 0 ? "Tambah karyawan" : "Buat lowongan"}
            </button>
          )}
        </div>
        {data && !action && tab === 0 && (
          <div
            className="view-tabs"
            role="group"
            aria-label="Tampilan karyawan"
          >
            {(
              [
                ["columns", "Papan"],
                ["list", "Tabel"],
                ["chart", "Ringkasan"],
              ] as const
            ).map(([icon, title]) => (
              <button
                key={title}
                type="button"
                aria-pressed={view === title}
                onClick={() => setView(title)}
              >
                <Icon name={icon} />
                {title}
              </button>
            ))}
          </div>
        )}
        {metrics &&
          !action &&
          (tab === 2 || (tab === 0 && view === "Ringkasan")) && (
            <div className="metrics">
              {metrics.map(([label, value, hint]) => (
                <div key={label}>
                  {label}
                  <strong>{value ?? "—"}</strong>
                  <small>{hint}</small>
                </div>
              ))}
            </div>
          )}
        <p role="status">{busy ? "Memproses…" : message}</p>
        {data && action && (
          <form
            key={action}
            onSubmit={submit}
            className={
              ["create", "edit", "rehire"].includes(action) ? "employee-form" : ""
            }
          >
            <h2>
              {labels[action]} {staff?.name || app?.name}
            </h2>
            {["create", "edit"].includes(action) &&
              data &&
              (!data.brands.length ||
                !data.companies.length ||
                !data.locations.length ||
                !data.positions.length) && (
                <p className="missing">
                  Lengkapi brand, perusahaan, outlet, divisi dan jabatan di menu
                  Master data sebelum menyimpan karyawan.
                </p>
              )}
            {action === "create" && extended && data.canRecruit && (
              <label className="wide">
                Sumber karyawan
                <select
                  name="candidate"
                  value={hire?.candidate ?? ""}
                  onChange={(e) => {
                    const h =
                      hires.find(
                        (i) => i.candidate === e.currentTarget.value,
                      ) ?? null;
                    chooseHire(h);
                    setOutlet(h?.outlet ?? 0);
                    filter(h?.brand_id ?? 0);
                    setProfile(h ? { email: h.email, phone: h.phone } : {});
                  }}
                >
                  <option value="">Input manual</option>
                  {hires.map((h) => (
                    <option key={h.candidate} value={h.candidate}>
                      {h.full_name} · {h.title} · #{h.candidate}
                    </option>
                  ))}
                </select>
                <small>
                  {hire
                    ? "Penempatan dan tanggal masuk mengikuti penawaran yang diterima."
                    : "Pelamar muncul setelah diterima, CV bersih, dan transfer diverifikasi."}
                </small>
              </label>
            )}
            {action === "edit" && !!staff?.gaps?.length && (
              <p className="missing">
                Perlu ditinjau · {staff.gaps.join(" · ")}
              </p>
            )}
            {["edit", "reactivate", "rehire"].includes(action) && (
              <label>
                Kode karyawan
                <input readOnly value={staff?.code} />
              </label>
            )}
            {action === "create" && (
              <label>
                Kode karyawan
                <input value="Dibuat otomatis saat disimpan" readOnly />
              </label>
            )}
            {action === "brand" && (
              <label>
                Kode
                <input name="code" maxLength={30} required />
              </label>
            )}
            {!["exit", "stage", "reactivate", "rehire"].includes(action) && (
              <label>
                {action === "job"
                  ? "Judul lowongan"
                  : ["create", "edit"].includes(action)
                    ? "Nama lengkap"
                    : "Nama"}
                <input
                  required
                  name="name"
                  key={hire?.candidate ?? "manual"}
                  readOnly={!!hire}
                  defaultValue={hire?.full_name ?? staff?.name}
                  maxLength={
                    [
                      "company",
                      "location",
                      "create",
                      "edit",
                      "reason",
                    ].includes(action)
                      ? 150
                      : action === "position"
                        ? 120
                        : 100
                  }
                />
              </label>
            )}
            {["company", "location", "create", "edit", "rehire", "job"].includes(
              action,
            ) && (
              <label>
                Brand
                <select
                  name="brand"
                  required
                  value={brand || ""}
                  onChange={(e) => {
                    filter(+e.target.value);
                    setOutlet(0);
                  }}
                >
                  <option value="">Pilih brand</option>
                  {data.brands
                    .filter((b) => !hire || b.id === hire.brand_id)
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {documents && owner && action === "company" && (
              <label>
                Logo kop surat · JPG atau PNG, maks. 5 MB
                <input name="logo" type="file" accept="image/png,image/jpeg" />
              </label>
            )}
            {owner &&
              extended &&
              (action === "create" || action === "edit") && (
                <div
                  className="wide doc-area"
                  key={hire?.candidate ?? "manual-docs"}
                >
                  <h3>Dokumen karyawan</h3>
                  <p>
                    Pilih sumber untuk tiap dokumen. Biarkan kosong jika tidak
                    ada perubahan.
                  </p>
                  <div className="doc-grid">
                    {(["ktp", "cv"] as const).map((kind) => (
                      <DocumentField
                        key={kind}
                        kind={kind}
                        employee={staff?.id}
                        source={profile[kind + "_source"]}
                        enabled={documents}
                      />
                    ))}
                  </div>
                </div>
              )}
            {action === "brand" && (
              <label>
                Deskripsi
                <textarea name="description" maxLength={1000} />
              </label>
            )}
            {action === "location" && (
              <label>
                Kota
                <input name="city" maxLength={100} />
              </label>
            )}
            {(action === "company" || action === "location") && (
              <label>
                Alamat
                <textarea name="address" maxLength={1000} />
              </label>
            )}
            {action === "company" && (
              <div className="placement">
                <label>
                  Telepon
                  <input type="tel" name="phone" maxLength={50} />
                </label>
                <label>
                  Email perusahaan
                  <input type="email" name="email" maxLength={100} />
                </label>
                {owner && (
                  <>
                    <label>
                      NPWP perusahaan
                      <input name="companyTax" maxLength={50} />
                    </label>
                    <label>
                      NIB
                      <input name="nib" maxLength={50} />
                    </label>
                  </>
                )}
              </div>
            )}
            {action === "reason" && (
              <div className="placement">
                <label>
                  Kategori
                  <select name="severity">
                    <option value="GREEN">Hijau</option>
                    <option value="YELLOW">Kuning</option>
                    <option value="RED">Merah</option>
                  </select>
                </label>
                <label>
                  Dapat direkrut kembali
                  <select name="rehirable">
                    <option value="1">Ya</option>
                    <option value="0">Tidak</option>
                  </select>
                </label>
              </div>
            )}
            {action === "location" && (
              <div key={brand}>
                {select(
                  "company",
                  "Perusahaan / CV",
                  data.companies.filter((c) => c.brand_id === brand),
                )}
                {!!brand &&
                  !data.companies.some((c) => c.brand_id === brand) && (
                    <p>Tambahkan CV untuk brand ini terlebih dahulu.</p>
                  )}
              </div>
            )}
            {action === "location" && (
              <label>
                Zona waktu
                <select name="zone" required>
                  <option value="">Pilih zona waktu</option>
                  {data.zones.map((z) => (
                    <option key={z}>{z}</option>
                  ))}
                </select>
              </label>
            )}
            {action === "position" &&
              select("division", "Divisi", data.divisions)}
            {["edit", "create", "rehire", "job"].includes(action) && (
              <div key={hire?.candidate ?? brand} className="placement">
                <label>
                  Outlet
                  <select
                    name="location"
                    required
                    value={outlet || ""}
                    onChange={(e) => setOutlet(+e.currentTarget.value)}
                  >
                    <option value="">Pilih outlet</option>
                    {action !== "rehire" && staff?.outlet_active === false &&
                      staff.brand_id === brand && (
                        <option value={staff.location_id}>
                          {staff.outlet_name} · Nonaktif
                        </option>
                      )}
                    {data.locations
                      .filter(
                        (l) =>
                          l.brand_id === brand &&
                          (!hire || l.id === hire.outlet),
                      )
                      .map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                  </select>
                </label>
                {action !== "job" &&
                  (() => {
                    const mapped =
                      data.locations.find((l) => l.id === outlet)?.company_id ??
                      (outlet === staff?.location_id
                        ? staff.company_id
                        : undefined);
                    const choices = data.companies.filter(
                      (c) => c.brand_id === brand && c.id === mapped,
                    );
                    return (
                      <label key={outlet}>
                        Perusahaan / CV
                        <select
                          name="company"
                          required
                          defaultValue={
                            mapped ??
                            (choices.length === 1 ? choices[0].id : "")
                          }
                        >
                          <option value="">Pilih perusahaan</option>
                          {choices.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        {mapped && <small>Mengikuti outlet yang dipilih</small>}
                        {!!outlet && !choices.length && (
                          <small>
                            Periksa pemetaan CV outlet di Data Master.
                          </small>
                        )}
                      </label>
                    );
                  })()}
                {!hire && (
                  <label>
                    Divisi
                    <select
                      required
                      name="division"
                      value={division || ""}
                      onChange={(e) => setDivision(+e.currentTarget.value)}
                    >
                      <option value="">Pilih divisi</option>
                      {data.divisions.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <div key={hire?.candidate ?? division}>
                  {select(
                    "position",
                    "Jabatan",
                    data.positions
                      .filter((p) =>
                        hire
                          ? p.id === hire.position_id
                          : p.division_id === division,
                      )
                      .map((p) => ({
                        ...p,
                        name:
                          name(data.divisions, p.division_id!) + " / " + p.name,
                      })),
                    hire?.position_id ?? staff?.position_id,
                  )}
                </div>
              </div>
            )}
            {action === "edit" && (
              <label>
                Tanggal masuk
                <input
                  type="date"
                  readOnly
                  defaultValue={staff?.join_date ?? ""}
                />
              </label>
            )}
            {action === "create" && (
              <label>
                Tanggal masuk
                <input
                  key={hire?.candidate ?? "manual"}
                  type="date"
                  name="join"
                  required
                  readOnly={!!hire}
                  defaultValue={hire?.start_date}
                />
              </label>
            )}
            {extended && (action === "create" || action === "edit") && (
              <EmployeeFields
                key={hire?.candidate ?? "manual"}
                owner={owner}
                profile={profile}
              />
            )}
            {action === "reactivate" && <p>Hanya untuk kesalahan administrasi. Tanggal masuk dan penempatan tetap; tanggal dan alasan keluar dibatalkan dengan riwayat audit.</p>}
            {action === "rehire" && <>
              <p>Nomor karyawan tetap. Riwayat sebelumnya disimpan; periksa penempatan dan tanggal bergabung kembali. Kontrak, payroll, dan hak akses tidak diaktifkan otomatis.</p>
              <label>Tanggal bergabung kembali<input name="rejoin" type="date" required /></label>
            </>}
            {action === "exit" && (
              <>
                {!data.reasons.length && (
                  <p role="alert">
                    Minta Owner menambahkan alasan keluar di Data Master sebelum
                    melanjutkan.
                  </p>
                )}
                {select("exitReason", "Alasan keluar", data.reasons)}
                <label>
                  Tanggal keluar
                  <input name="exitDate" type="date" required />
                </label>
              </>
            )}
            {action === "job" && (
              <>
                <label>
                  Jenis kontrak
                  <select name="employment">
                    <option>PKWT</option>
                    <option>PKWTT</option>
                  </select>
                </label>
                <label>
                  Kebutuhan
                  <input
                    required
                    type="number"
                    min="1"
                    max="10000"
                    name="count"
                  />
                </label>
                <label>
                  Deskripsi
                  <textarea required name="description" maxLength={1000} />
                </label>
              </>
            )}
            {action === "stage" && app && (
              <label>
                Tahap berikutnya
                <select
                  name="to"
                  required
                  value={target}
                  onChange={(e) => dropTo(e.target.value)}
                >
                  <option value="">Pilih tahap</option>
                  {next[app.stage].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
            )}
            {["edit", "stage", "reactivate", "rehire"].includes(action) && (
              <label>
                Alasan perubahan
                <input name="reason" required maxLength={160} />
              </label>
            )}
            <div className="bar">
              <button className="save">Simpan</button>
              <button type="button" onClick={() => start(null)}>
                Batal
              </button>
            </div>
          </form>
        )}
        {data &&
          !action &&
          tab === 0 &&
          data.closedCount != null &&
          data.dateCount != null &&
          data.closedCount + data.dateCount > 0 && (
            <div className="review-links">
              <strong>Periksa karyawan aktif</strong>
              {(
                [
                  ["Outlet nonaktif", data.closedCount],
                  ["Cek tanggal lahir", data.dateCount],
                ] as const
              ).map(([gap, count]) => (
                <button
                  key={gap}
                  aria-pressed={
                    filters.gap === gap &&
                    filters.state === "true" &&
                    view === "Tabel"
                  }
                  onClick={() => {
                    setDraft("");
                    search("");
                    go(0);
                    setView("Tabel");
                    refine({
                      brandFilter: "",
                      locationFilter: "",
                      gap,
                      state: "true",
                    });
                  }}
                >
                  {gap} · {count}
                </button>
              ))}
            </div>
          )}
        {data && !action && tab === 0 && view !== "Ringkasan" && (
          <>
            <form
              className="filters"
              onSubmit={(e) => {
                e.preventDefault();
                go(0);
                search(String(new FormData(e.currentTarget).get("q")));
                reload((v) => v + 1);
              }}
            >
              <button
                type="button"
                className="filter-reset"
                aria-label="Hapus semua filter"
                title="Hapus semua filter"
                disabled={!filterCount && !draft}
                onClick={() => {
                  go(0);
                  setDraft("");
                  search("");
                  refine({
                    gap: "",
                    brandFilter: "",
                    locationFilter: "",
                    state: "",
                  });
                }}
              >
                <Icon name="settings" /> Filter {filterCount}{" "}
                {filterCount > 0 && "×"}
              </button>
              <select
                aria-label="Brand"
                value={filters.brandFilter}
                onChange={(e) => {
                  go(0);
                  refine({
                    ...filters,
                    brandFilter: e.target.value,
                    locationFilter: "",
                  });
                }}
              >
                <option value="">Semua brand</option>
                {data.brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Outlet"
                value={filters.locationFilter}
                onChange={(e) => {
                  go(0);
                  refine({ ...filters, locationFilter: e.target.value });
                }}
              >
                <option value="">Semua outlet</option>
                {data.locations
                  .filter(
                    (l) =>
                      !filters.brandFilter ||
                      String(l.brand_id) === filters.brandFilter,
                  )
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
              </select>
              <select
                aria-label="Perlu ditinjau"
                value={filters.gap}
                onChange={(e) => {
                  go(0);
                  refine({ ...filters, gap: e.currentTarget.value });
                }}
              >
                <option value="">Semua kelengkapan</option>
                <option value="urgent">Prioritas · tanggal atau outlet</option>
                <option value="any">Perlu ditinjau</option>
                {[
                  "Outlet nonaktif",
                  "Cek tanggal lahir",
                  "Data lahir",
                  "Email",
                  "Telepon",
                  "Tanggal masuk",
                  ...(owner ? ["NIK", "NPWP", "Bank atau rekening"] : []),
                ].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
              <select
                aria-label="Status"
                value={filters.state}
                onChange={(e) => {
                  go(0);
                  refine({ ...filters, state: e.target.value });
                }}
              >
                <option value="">Semua status</option>
                <option value="true">Aktif</option>
                <option value="false">Nonaktif</option>
              </select>
              <input
                name="q"
                value={draft}
                onInput={(e) => setDraft(e.currentTarget.value)}
                placeholder="Cari nama atau ID karyawan…"
                aria-label="Nama atau kode"
              />
              <button>Cari</button>
            </form>
            {view === "Papan" ? (
              <>
                {!staffPage.length ? (
                  <p>Belum ada karyawan yang cocok.</p>
                ) : (
                  <div
                    key={JSON.stringify([filters, query, page])}
                    className="staff-board"
                    aria-label="Karyawan di halaman ini"
                    role="region"
                  >
                    {groups.map(([icon, title, rows]) => (
                      <section
                        key={title}
                        className="staff-lane"
                        data-empty={!rows.length}
                      >
                        <h3>
                          <Icon name={icon} />
                          {title} <span>{rows.length}</span>
                        </h3>
                        {!rows.length && <p>Tidak ada di halaman ini.</p>}
                        {rows.map((s) => (
                          <article className="staff-card" key={s.id}>
                            <div className="person">
                              <b>
                                {s.name
                                  .trim()
                                  .split(/\s+/)
                                  .slice(0, 2)
                                  .map((n) => n[0])
                                  .join("")
                                  .toUpperCase()}
                              </b>
                              <div>
                                <strong>{s.name}</strong>
                                <small>{s.code}</small>
                              </div>
                            </div>
                            <dl>
                              {(
                                [
                                  [
                                    "shop",
                                    "Brand",
                                    name(data.brands, s.brand_id!),
                                  ],
                                  [
                                    "building",
                                    "CV",
                                    name(data.companies, s.company_id),
                                  ],
                                  [
                                    "pin",
                                    "Outlet",
                                    s.outlet_name ??
                                      name(data.locations, s.location_id),
                                  ],
                                  [
                                    "recruit",
                                    "Jabatan",
                                    name(data.positions, s.position_id),
                                  ],
                                ] as const
                              ).map(([symbol, label, value]) => (
                                <div key={label}>
                                  <dt>
                                    <Icon name={symbol} />
                                    {label}
                                  </dt>
                                  <dd>{value}</dd>
                                </div>
                              ))}
                              <div className="chips">
                                <dt className={s.active ? "green" : "badge"}>
                                  {s.active ? "Aktif" : "Nonaktif"}
                                </dt>
                                {!!s.gaps?.length && (
                                  <dd>
                                    <details>
                                      <summary>
                                        {s.gaps.length} perlu ditinjau
                                      </summary>
                                      {s.gaps.join(" · ")}
                                    </details>
                                  </dd>
                                )}
                              </div>
                            </dl>
                            <button onClick={()=>showStaff(s)}>Detail karyawan</button>
                            {!s.active && <div className="staff-actions">
                              <button onClick={() => start("reactivate", s)}>Batalkan penonaktifan</button>
                              <button disabled={s.can_rehire !== true} onClick={() => start("rehire", s)}>Rehire</button>
                            </div>}
                            {s.active && (
                              <div className="staff-actions">
                                <button onClick={() => start("edit", s)}>
                                  Edit / mutasi
                                </button>
                                <button onClick={() => start("exit", s)}>
                                  Nonaktifkan
                                </button>
                              </div>
                            )}
                          </article>
                        ))}
                      </section>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="panel">
                <h2>Daftar karyawan</h2>
                {!data.staff.length ? (
                  <p>Belum ada karyawan yang cocok.</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        {[
                          "Nama / ID",
                          "Brand / CV",
                          "Outlet",
                          "Jabatan",
                          "Status",
                          "Tindakan",
                        ].map((t) => (
                          <th key={t}>{t}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.staff.slice(0, 50).map((s) => (
                        <tr key={s.id}>
                          <td>
                            <b>{s.name}</b>
                            <small>{s.code}</small>
                            {!!s.gaps?.length && (
                              <details>
                                <summary>
                                  Perlu ditinjau ({s.gaps.length})
                                </summary>
                                {s.gaps.join(" · ")}
                              </details>
                            )}
                          </td>
                          <td>
                            {name(data.brands, s.brand_id!)}
                            <small>{name(data.companies, s.company_id)}</small>
                          </td>
                          <td>
                            {s.outlet_name ??
                              name(data.locations, s.location_id)}
                          </td>
                          <td>{name(data.positions, s.position_id)}</td>
                          <td>
                            <span className={s.active ? "green" : "badge"}>
                              {s.active ? "Aktif" : "Nonaktif"}
                            </span>
                          </td>
                          <td>
                            <button onClick={()=>showStaff(s)}>Detail karyawan</button>
                            {!s.active && <>
                              <button onClick={() => start("reactivate", s)}>Batalkan penonaktifan</button>{" "}
                              <button disabled={s.can_rehire !== true} onClick={() => start("rehire", s)}>Rehire</button>
                            </>}
                            {s.active && (
                              <>
                                <button onClick={() => start("edit", s)}>
                                  Edit / mutasi
                                </button>{" "}
                                <button onClick={() => start("exit", s)}>
                                  Nonaktifkan
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
            {pager(page, go, data.staff.length > 50)}
          </>
        )}
        {data && !action && tab === 1 && (
          <>
            {impact ? (
              <form onSubmit={changeStatus}>
                <h2>
                  {impact.active ? "Arsipkan" : "Pulihkan"} {labels[category]}
                </h2>
                <p>
                  <strong>{impact.item.name}</strong> · ID {impact.item.id}
                </p>
                {impact.active && impact.count > 0 ? (
                  <>
                    <p role="alert">
                      Arsip diblokir. Ada {impact.count} referensi ke data ini,
                      termasuk riwayat.
                    </p>
                    <p style={{ overflowWrap: "anywhere" }}>{impact.sources}</p>
                    <p>
                      Periksa keterkaitan bersama HR. Pertahankan riwayat
                      transaksi.
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      {impact.active
                        ? "Tidak ada referensi penghalang. Data akan hilang dari pilihan aktif tanpa menghapus ID."
                        : "ID dan relasi lama akan tersedia kembali untuk transaksi baru."}
                    </p>
                    <label>
                      Alasan perubahan
                      <input name="reason" maxLength={160} required />
                    </label>
                    <button type="submit" className="save">
                      {impact.active ? "Konfirmasi arsip" : "Pulihkan data"}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setImpact(null);
                    notify("");
                  }}
                >
                  Kembali
                </button>
              </form>
            ) : correct ? (
              <form onSubmit={saveMaster}>
                <h2>Edit {labels[category]}</h2>
                <p>{relation(correct)}</p>
                <p>Nama sebelumnya · {correct.name}</p>
                <p>
                  Perubahan berlaku untuk semua data yang memakai ID ini.
                  Penempatan karyawan tetap sama.
                </p>
                <label>
                  Nama
                  <input
                    name="name"
                    required
                    defaultValue={correct.name}
                    maxLength={
                      category === "brand" || category === "division"
                        ? 100
                        : category === "position"
                          ? 120
                          : 150
                    }
                  />
                </label>
                {category === "brand" && (
                  <>
                    <label>
                      Kode brand
                      <input
                        name="code"
                        required
                        maxLength={30}
                        defaultValue={correct.code}
                      />
                    </label>
                    <label>
                      Deskripsi
                      <textarea
                        name="description"
                        maxLength={1000}
                        defaultValue={correct.description ?? ""}
                      />
                    </label>
                  </>
                )}
                {category === "location" && (
                  <div className="placement">
                    <label>
                      Kota
                      <input
                        name="city"
                        maxLength={100}
                        defaultValue={correct.city ?? ""}
                      />
                    </label>
                    <label>
                      Zona waktu
                      <select
                        name="timezone_name"
                        required
                        defaultValue={correct.timezone_name ?? ""}
                      >
                        <option value="">Pilih zona waktu</option>
                        {data.zones.map((z) => (
                          <option key={z} value={z}>
                            {z}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
                {(category === "location" || category === "company") && (
                  <label>
                    Alamat
                    <textarea
                      name="address"
                      maxLength={1000}
                      defaultValue={correct.address ?? ""}
                    />
                  </label>
                )}
                {category === "company" && (
                  <div className="placement">
                    <label>
                      Telepon
                      <input
                        name="phone"
                        type="tel"
                        maxLength={50}
                        defaultValue={correct.phone ?? ""}
                      />
                    </label>
                    <label>
                      Email
                      <input
                        name="email"
                        type="email"
                        maxLength={100}
                        defaultValue={correct.email ?? ""}
                      />
                    </label>
                    {owner && (
                      <>
                        <label>
                          NPWP perusahaan
                          <input
                            name="npwp"
                            maxLength={50}
                            defaultValue={correct.npwp ?? ""}
                          />
                        </label>
                        <label>
                          NIB
                          <input
                            name="nib"
                            maxLength={50}
                            defaultValue={correct.nib ?? ""}
                          />
                        </label>
                      </>
                    )}
                  </div>
                )}
                {category === "reason" && owner && (
                  <div className="placement">
                    <label>
                      Kategori
                      <select name="severity" defaultValue={correct.severity}>
                        <option value="GREEN">Hijau</option>
                        <option value="YELLOW">Kuning</option>
                        <option value="RED">Merah</option>
                      </select>
                    </label>
                    <label>
                      Dapat direkrut kembali
                      <select
                        name="rehirable"
                        defaultValue={String(correct.rehirable)}
                      >
                        <option value="1">Ya</option>
                        <option value="0">Tidak</option>
                      </select>
                    </label>
                  </div>
                )}
                <label>
                  Alasan perubahan
                  <input name="reason" required maxLength={160} />
                </label>
                <div className="bar">
                  <button className="save">Simpan perubahan</button>
                  <button
                    type="button"
                    onClick={() => {
                      setCorrect(null);
                      notify("");
                    }}
                  >
                    Batal
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div
                  className="view-tabs master-tabs"
                  role="group"
                  aria-label="Jenis data master"
                >
                  {Object.entries(master).map(([key, items]) => (
                    <button
                      key={key}
                      aria-pressed={category === key}
                      onClick={() => {
                        setCategory(key as Action);
                        setArchived(null);
                        setLookup("");
                        notify("");
                      }}
                    >
                      {labels[key as Action]} ({items.length})
                    </button>
                  ))}
                </div>
                <p>{masterHelp[category]}</p>
                <div className="master-tools">
                  <input
                    type="search"
                    aria-label="Cari data master"
                    placeholder={
                      archived
                        ? "Cari nama dalam arsip…"
                        : "Cari nama atau relasi…"
                    }
                    value={lookup}
                    onInput={(e) => setLookup(e.currentTarget.value)}
                  />
                  {extended && owner && (
                    <button onClick={() => inspectMaster()}>
                      {archived ? "Kembali ke data aktif" : "Lihat arsip"}
                    </button>
                  )}
                  {!archived && (
                    <button className="save" onClick={() => start(category)}>
                      Tambah {labels[category].toLowerCase()}
                    </button>
                  )}
                </div>
                {matches.length === 0 && (
                  <p>
                    {lookup
                      ? "Tidak ada hasil yang cocok."
                      : archived
                        ? "Belum ada arsip dari aplikasi ini."
                        : "Belum ada data aktif."}
                  </p>
                )}
                {matches.map((i) => (
                  <div key={i.id} className="master-row">
                    <div>
                      <strong>{i.name}</strong>
                      <small>
                        {archived ? "Arsip · ID " + i.id : relation(i)}
                      </small>
                      <details className="jj-detail">
                        <summary>Lihat detail</summary>
                        <b>{labels[category]} · ID {i.id}</b>
                        <p>{i.name} · {archived ? "Diarsipkan" : "Aktif"}</p>
                        {!archived && <p>{relation(i)}</p>}
                      </details>
                    </div>
                    {documents &&
                      owner &&
                      category === "company" &&
                      i.has_logo && (
                        <a href={"/document?kind=logo&id=" + i.id}>
                          Unduh logo
                        </a>
                      )}
                    {extended && owner && (
                      <button onClick={() => inspectMaster(i)}>
                        {archived ? "Pulihkan" : "Cek dampak arsip"}
                      </button>
                    )}
                    {extended && !archived && (
                      <button onClick={() => openMaster(i)}>Edit</button>
                    )}
                  </div>
                ))}
              </>
            )}
          </>
        )}
        {data &&
          !action &&
          tab === 2 &&
          (!data.recruitment ? (
            <p>
              Modul Recruitment nonaktif. Owner dapat mengaktifkannya di
              pengaturan.
            </p>
          ) : (
            <>
              {!data.canRecruit && (
                <p>Akses baca saja. Akun belum terhubung ke perekrut aktif.</p>
              )}
              <div className="board">
                {lanes.map((lane, i) => {
                  const cards = data.applications
                    .slice(0, 50)
                    .filter((c) => c.stage === lane);
                  return (
                    <div
                      key={lane}
                      className="lane"
                      onDragOver={(e) => {
                        if (data.canRecruit) e.preventDefault();
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (!data.canRecruit || busy) return;
                        const c = data.applications.find(
                          (c) => c.id === e.dataTransfer.getData("text/plain"),
                        );
                        if (!c || c.stage === lane) return;
                        if (!next[c.stage]?.includes(lane)) {
                          notify("Pindahkan kandidat satu tahap ke depan.");
                          return;
                        }
                        start("stage", null, c);
                        dropTo(lane);
                      }}
                    >
                      <h3>
                        {titles[i]}{" "}
                        <span>{data.stages?.[lane] ?? cards.length}</span>
                      </h3>
                      {!cards.length && (
                        <p>Belum ada kandidat di halaman ini.</p>
                      )}
                      {cards.map((c) => (
                        <div
                          className="candidate"
                          draggable={data.canRecruit && !!next[c.stage]}
                          key={c.id}
                          onDragStart={(e) =>
                            e.dataTransfer.setData("text/plain", c.id)
                          }
                        >
                          <b>{c.name}</b>
                          <p>{c.title}</p>
                          <small>
                            {c.offer_status || "Belum ada penawaran"} ·{" "}
                            {c.link_state}
                          </small>
                          <details className="jj-detail">
                            <summary>Lihat detail</summary>
                            <b>Lamaran #{c.id} · {titles[i]}</b>
                            <p>{c.name} · {c.title}</p>
                            <p>{c.offer_status || "Belum ada penawaran"} · {c.link_state}</p>
                          </details>
                          {data.canRecruit && next[c.stage] && (
                            <button onClick={() => start("stage", null, c)}>
                              Ubah tahap
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
              {data.applications
                .slice(0, 50)
                .filter((c) => !lanes.includes(c.stage))
                .map((c) => (
                  <p key={c.id}>
                    {c.name} · {c.title} · {c.stage} · {c.link_state}
                  </p>
                ))}
              {pager(appPage, move, data.applications.length > 50)}
              <div className="panel">
                <p>
                  Penerimaan kandidat membutuhkan verifikasi HR sebelum impor ke
                  master karyawan.
                </p>
                <details>
                  <summary>Daftar lowongan ({data.jobs.length})</summary>
                  {data.jobs.map((j) => (
                    <p key={j.id}>
                      {j.title} · {j.location} · {j.headcount} orang ·{" "}
                      {j.status}
                    </p>
                  ))}
                </details>
              </div>
            </>
          ))}
        {!action && (
          <button
            onClick={() => {
              notify("");
              reload((n) => n + 1);
            }}
          >
            Segarkan
          </button>
        )}
      </fieldset>
    </section>
  );
}
