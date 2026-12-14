"use client";
import { useEffect, useState, FormEvent } from "react";

import { EmployeeFields, type Profile } from "./employee-fields";

type Item = {
  id: number;
  name: string;
  brand_id?: number;
  division_id?: number;
};
type Staff = Item & {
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
  job: "Draf lowongan",
  stage: "Ubah tahap",
};
type Action = keyof typeof labels;
const next: Record<string, string[]> = {
  Applied: ["Screening", "Rejected"],
  Screening: ["Interview", "Rejected"],
  Interview: ["Offering", "Rejected"],
};
const tabs = ["Human Resources", "Master data", "Recruitment"];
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
  extended = false,
  simulate,
}: {
  token: string;
  owner: boolean;
  tab: number;
  extended?: boolean;
  simulate?: (body: object) => Data | void;
}) {
  const [profile, setProfile] = useState<Profile>({});
  const [data, set] = useState<Data | null>(null),
    [busy, wait] = useState(false),
    [message, notify] = useState(""),
    [target, dropTo] = useState(""),
    [filters, refine] = useState({
      brandFilter: "",
      locationFilter: "",
      state: "",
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
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: {
        authorization: "Bearer " + token,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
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
              ? "Periksa isian dan tanggal."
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
  async function start(
    a: Action | null,
    s: Staff | null = null,
    c: Application | null = null,
  ) {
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
    dropTo("");
    edit(s);
    window.scrollTo(0, 0);
    review(c);
    open(a);
    filter(s?.brand_id ?? 0);
    notify("");
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !action) return;
    const body = Object.fromEntries(new FormData(e.currentTarget));
    if (
      action === "exit" &&
      !confirm(
        "Nonaktifkan " + staff?.name + "? Riwayat kerja tetap tersimpan.",
      )
    )
      return;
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
        {metrics && !action && tab !== 1 && (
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
              ["create", "edit"].includes(action) ? "employee-form" : ""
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
            {action === "edit" && (
              <label>
                Kode karyawan
                <input readOnly value={staff?.code} />
              </label>
            )}
            {["brand", "create"].includes(action) && (
              <label>
                {action === "create" ? "Kode karyawan" : "Kode"}
                <input
                  name="code"
                  maxLength={action === "brand" ? 30 : 40}
                  required
                />
              </label>
            )}
            {!["exit", "stage"].includes(action) && (
              <label>
                {action === "job"
                  ? "Judul lowongan"
                  : ["create", "edit"].includes(action)
                    ? "Nama lengkap"
                    : "Nama"}
                <input
                  required
                  name="name"
                  defaultValue={staff?.name}
                  maxLength={
                    [
                      "company",
                      "location",
                      "create",
                      "edit",
                      "reason",
                    ].includes(action)
                      ? 150
                      : 100
                  }
                />
              </label>
            )}
            {["company", "location", "create", "edit", "job"].includes(
              action,
            ) && (
              <label>
                Brand
                <select
                  name="brand"
                  required
                  value={brand || ""}
                  onChange={(e) => filter(+e.target.value)}
                >
                  <option value="">Pilih brand</option>
                  {data.brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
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
            {["edit", "create", "job"].includes(action) && (
              <div key={brand} className="placement">
                {action !== "job" &&
                  select(
                    "company",
                    "Perusahaan",
                    data.companies.filter((c) => c.brand_id === brand),
                    staff?.company_id,
                  )}
                {select(
                  "location",
                  "Outlet",
                  data.locations.filter((l) => l.brand_id === brand),
                  staff?.location_id,
                )}
                {select(
                  "position",
                  "Jabatan",
                  data.positions.map((p) => ({
                    ...p,
                    name: name(data.divisions, p.division_id!) + " / " + p.name,
                  })),
                  staff?.position_id,
                )}
              </div>
            )}
            {action === "create" && (
              <label>
                Tanggal masuk
                <input type="date" name="join" required />
              </label>
            )}
            {extended && (action === "create" || action === "edit") && (
              <EmployeeFields owner={owner} profile={profile} />
            )}
            {action === "exit" && (
              <>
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
            {["edit", "stage"].includes(action) && (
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
        {data && !action && tab === 0 && (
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
                defaultValue={query}
                placeholder="Cari nama atau ID karyawan…"
                aria-label="Nama atau kode"
              />
              <button>Cari</button>
            </form>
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
                        </td>
                        <td>
                          {name(data.brands, s.brand_id!)}
                          <small>{name(data.companies, s.company_id)}</small>
                        </td>
                        <td>{name(data.locations, s.location_id)}</td>
                        <td>{name(data.positions, s.position_id)}</td>
                        <td>
                          <span className={s.active ? "green" : "badge"}>
                            {s.active ? "Aktif" : "Nonaktif"}
                          </span>
                        </td>
                        <td>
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
            {pager(page, go, data.staff.length > 50)}
          </>
        )}
        {data && !action && tab === 1 && (
          <>
            <p>
              Mulai dari brand, perusahaan, dan outlet. Buat divisi sebelum
              menambah jabatan.
            </p>
            <div className="master">
              {Object.entries(master).map(([key, list]) => (
                <div key={key}>
                  <h3>
                    {labels[key as Action]} · {list.length}
                  </h3>
                  <p>{list.map((i) => i.name).join(", ") || "Belum diisi"}</p>
                  <button onClick={() => start(key as Action)}>
                    Tambah {labels[key as Action].toLowerCase()}
                  </button>
                </div>
              ))}
            </div>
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
