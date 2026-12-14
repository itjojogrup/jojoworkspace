"use client";
import { useEffect, useState, FormEvent } from "react";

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
type Data = {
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
const tabs = ["Karyawan", "Master data", "Rekrutmen"];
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
}: {
  token: string;
  owner: boolean;
}) {
  const [data, set] = useState<Data | null>(null),
    [busy, wait] = useState(false),
    [message, notify] = useState(""),
    [tab, choose] = useState(0);
  const [action, open] = useState<Action | null>(null),
    [staff, edit] = useState<Staff | null>(null),
    [app, review] = useState<Application | null>(null),
    [brand, filter] = useState(0);
  const [query, search] = useState(""),
    [page, go] = useState(0),
    [appPage, move] = useState(0),
    [version, reload] = useState(0);
  async function request(body: object, signal?: AbortSignal) {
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
            ? "Kode sudah digunakan."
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
      { action: "read", query, page: String(page), appPage: String(appPage) },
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
  }, [token, query, page, appPage, version]);
  function start(
    a: Action | null,
    s: Staff | null = null,
    c: Application | null = null,
  ) {
    edit(s);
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
  return (
    <section className="hr">
      <fieldset disabled={busy}>
        <div className="bar">
          {tabs.map((t, i) => (
            <button
              key={t}
              aria-pressed={tab === i}
              onClick={() => {
                choose(i);
                start(null);
              }}
            >
              {t}
            </button>
          ))}
          <button
            onClick={() => {
              start(null);
              reload((n) => n + 1);
            }}
          >
            Segarkan
          </button>
        </div>
        <p role="status">{busy ? "Memproses…" : message}</p>
        {data && action && (
          <form key={action} onSubmit={submit}>
            <h2>
              {labels[action]} {staff?.name || app?.name}
            </h2>
            {["brand", "create"].includes(action) && (
              <label>
                Kode
                <input
                  name="code"
                  maxLength={action === "brand" ? 30 : 40}
                  required
                />
              </label>
            )}
            {!["exit", "stage"].includes(action) && (
              <label>
                {action === "job" ? "Judul lowongan" : "Nama"}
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
                <select name="to" required>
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
            <div className="bar">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  go(0);
                  search(String(new FormData(e.currentTarget).get("q")));
                  reload((x) => x + 1);
                }}
              >
                <input
                  name="q"
                  placeholder="Nama atau kode"
                  aria-label="Nama atau kode"
                  defaultValue={query}
                />
                <button>Cari</button>
              </form>
              <button className="save" onClick={() => start("create")}>
                Tambah karyawan
              </button>
            </div>
            {!data.staff.length && (
              <p>
                {query
                  ? "Tidak ada hasil."
                  : "Belum ada karyawan. Lengkapi master data terlebih dahulu."}
              </p>
            )}
            {data.staff.slice(0, 50).map((s) => (
              <div className="record" key={s.id}>
                <div>
                  <b>{s.name}</b> · {s.code}
                  <p>
                    {name(data.companies, s.company_id)} ·{" "}
                    {name(data.locations, s.location_id)} ·{" "}
                    {name(data.positions, s.position_id)}
                  </p>
                </div>
                {s.active ? (
                  <div className="bar">
                    <button onClick={() => start("edit", s)}>
                      Edit / mutasi
                    </button>
                    <button onClick={() => start("exit", s)}>
                      Nonaktifkan
                    </button>
                  </div>
                ) : (
                  "Nonaktif"
                )}
              </div>
            ))}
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
              <h2>Lowongan</h2>
              {data.canRecruit ? (
                <button onClick={() => start("job")}>Buat draf</button>
              ) : (
                <p>Akses baca saja. Akun belum terhubung ke perekrut aktif.</p>
              )}
              {data.jobs.map((j) => (
                <p key={j.id}>
                  {j.title} · {j.location} · {j.headcount} orang · {j.status}
                </p>
              ))}
              <h2>Lamaran</h2>
              {!data.applications.length && <p>Belum ada lamaran.</p>}
              {data.applications.slice(0, 50).map((c) => (
                <div className="record" key={c.id}>
                  <div>
                    <b>{c.name}</b> · {c.title}
                    <p>
                      {c.stage} · {c.offer_status || "Belum ada penawaran"} ·{" "}
                      {c.link_state}
                    </p>
                  </div>
                  {data.canRecruit && next[c.stage] && (
                    <button onClick={() => start("stage", null, c)}>
                      Ubah tahap
                    </button>
                  )}
                </div>
              ))}
              {pager(appPage, move, data.applications.length > 50)}
            </>
          ))}
      </fieldset>
    </section>
  );
}
