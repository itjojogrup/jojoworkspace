import { useState, useEffect } from "preact/hooks";

const labels = {
  unreport: "Lepas atasan",
  unplace: "Lepas area",
  unlink: "Lepas tautan",
  area: "Tambah area",
  rename_area: "Edit nama area",
  archive_area: "Arsipkan area",
  restore_area: "Pulihkan area",
  place: "Atur area",
  report: "Atur atasan",
  link: "Tautkan karyawan",
  grant: "Tambah cakupan",
  revoke_scope: "Cabut akses",
};
const scopes = {
  OUTLET: "Outlet",
  AREA: "Area",
  BRAND: "Brand",
  COMPANY: "CV",
};
const managers = {
  operations_manager: Object.keys(scopes),
  area_manager: ["AREA", "OUTLET"],
  outlet_supervisor: ["OUTLET"],
};
const byId = (rows, id) => rows.find((x) => x.id === id);
const names = (rows, id) => byId(rows, id)?.name || "Belum diatur";
export async function api(payload) {
  const res = await fetch("/api/admin", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (res.status === 401) {
    location.reload();
    throw Error("Sesi berakhir.");
  }
  if (!res.ok)
    throw Error(
      "Perubahan ditolak. Periksa izin, kode unik, relasi atau versi data. Segarkan untuk melihat data terbaru.",
    );
  return res.json();
}
export default function Team({ owner, onBusy, review }) {
  const [data, set] = useState(null),
    [tab, select] = useState("Tim"),
    [query, search] = useState(""),
    [page, go] = useState(0),
    [busy, wait] = useState(true),
    [error, fail] = useState(""),
    [edit, start] = useState(null),
    [notice, tell] = useState(""),
    [scope, pick] = useState("OUTLET"),
    [filter, limit] = useState("");
  async function load() {
    wait(true);
    fail("");
    start(null);
    set(null);
    try {
      set(await api({ action: "team_list" }));
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function save(e) {
    e.preventDefault();
    if (busy) return;
    const input = Object.fromEntries(new FormData(e.currentTarget));
    if (input.reason.trim().length < 3)
      return fail("Alasan minimal tiga karakter.");
    wait(true);
    onBusy(true);
    fail("");
    tell("");
    try {
      await api({
        ...input,
        action: "team_change",
        verb:
          { unreport: "report", unplace: "place", unlink: "link" }[edit.verb] ||
          edit.verb,
        id: String(edit.row.id || ""),
        version: data.version,
      });
      tell("Perubahan tersimpan dan tercatat di log audit.");
      go(0);
      await load();
    } catch (e) {
      fail(e.message);
    } finally {
      onBusy(false);
      wait(false);
    }
  }
  const {
    staff = [],
    outlets = [],
    areas = [],
    accounts = [],
    grants = [],
  } = data || {};
  const tabs = owner
    ? ["Tim", "Outlet", "Area", "Akun", "Cakupan"]
    : ["Tim", "Outlet"];
  const items = {
    Tim: staff,
    Outlet: outlets,
    Area: areas,
    Akun: accounts,
    Cakupan: grants,
  };
  function show(key, f = "") {
    select(key);
    search("");
    go(0);
    limit(f);
    start(null);
    tell("");
    fail("");
  }
  const options = {
    OUTLET: outlets,
    AREA: areas.filter((a) => a.active === 1),
  };
  for (const [key, field] of [
    ["BRAND", "brand"],
    ["COMPANY", "company"],
  ]) {
    options[key] = Array.from(
      new Map(
        outlets.map((o) => [
          o[field + "Id"],
          { id: o[field + "Id"], name: o[field] },
        ]),
      ).values(),
    );
  }
  const info = (x) =>
    tab === "Tim"
      ? [
          x.code,
          x.job,
          names(outlets, x.location),
          x.boss ? "Atasan · " + names(staff, x.boss) : "Atasan belum terlihat",
        ]
      : tab === "Outlet"
        ? [
            x.brand,
            x.company,
            x.areaName || "Tanpa area",
            staff.filter((s) => s.location === x.id).length + " karyawan",
          ]
        : tab === "Area"
          ? [
              x.code,
              x.active ? "Aktif" : "Diarsipkan",
              outlets.filter((o) => o.area === x.id).length + " outlet",
            ]
          : tab === "Akun"
            ? [x.role.replaceAll("_", " "), names(staff, x.employee)]
            : [
                scopes[x.scope],
                names(options[x.scope] || [], x.dest),
                "ID " + x.dest,
              ];
  const rows = items[tab].filter(
    (x) =>
      (!filter || (filter === "boss" ? !x.boss : !x.area)) &&
      [x.name, ...info(x)]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  function action(verb, row = {}) {
    return (
      <button
        type="button"
        onClick={() => {
          start({ verb, row });
          pick("OUTLET");
          fail("");
          tell("");
          window.scrollTo(0, 0);
        }}
      >
        {labels[verb]}
      </button>
    );
  }
  const v = edit?.verb,
    r = edit?.row;
  const choices =
    v === "grant"
      ? options[scope]
      : v === "place"
        ? options.AREA
        : staff.filter((s) => v === "link" || s.id !== r?.id);
  return (
    <section className="hr team">
      <fieldset disabled={busy}>
        <div className="heading">
          <div>
            <h1>Struktur organisasi</h1>
            <p>Tim aktif sesuai penempatan dan wilayah akses Anda.</p>
          </div>
          <button
            onClick={() => {
              tell("");
              load();
            }}
          >
            Segarkan
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        {busy && !data && <p>Memuat tim…</p>}
        {data &&
          (edit ? (
            <form className="panel team-form" onSubmit={save}>
              <h2>{labels[v]}</h2>
              {r.name && (
                <p>
                  {r.name} · {info(r).join(" · ")}
                </p>
              )}
              {v === "area" && (
                <label>
                  Kode area
                  <input
                    name="code"
                    required
                    maxLength={40}
                    pattern={"[A-Za-z0-9_\\-]+"}
                  />
                </label>
              )}
              {["rename_area", "area"].includes(v) && (
                <label>
                  Nama area
                  <input
                    name="name"
                    required
                    minLength={2}
                    maxLength={120}
                    defaultValue={r.name}
                  />
                </label>
              )}
              {v === "grant" && (
                <label>
                  Jenis cakupan
                  <select
                    name="scope"
                    value={scope}
                    onChange={(e) => pick(e.currentTarget.value)}
                  >
                    {managers[r.role].map((k) => (
                      <option value={k}>{scopes[k]}</option>
                    ))}
                  </select>
                </label>
              )}
              {["place", "report", "link", "grant"].includes(v) && (
                <label>
                  {
                    {
                      place: "Area outlet",
                      report: "Atasan langsung",
                      link: "Karyawan",
                      grant: scopes[scope],
                    }[v]
                  }
                  <select key={scope} name="dest" required defaultValue="">
                    <option value="" disabled>
                      Pilih tujuan
                    </option>
                    {choices.map((x) => (
                      <option value={x.id}>
                        {x.name}
                        {x.code ? " · " + x.code : ""}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {v === "grant" && (
                <p>
                  Akses ini hanya membuka direktori tim dalam cakupan terpilih.
                  Akses wilayah mengikuti penempatan outlet.
                </p>
              )}
              {v === "place" && (
                <p>
                  Perpindahan outlet juga mengubah tim yang terlihat oleh
                  manajer area.
                </p>
              )}
              <label>
                Alasan perubahan
                <input name="reason" minLength={3} maxLength={160} required />
              </label>
              <div>
                <button className="save">Simpan</button>{" "}
                <button
                  type="button"
                  onClick={() => {
                    start(null);
                    fail("");
                  }}
                >
                  Batal
                </button>
              </div>
            </form>
          ) : (
            <>
              {data.activeCount != null && review && (
                <div className="review-links">
                  <strong>
                    {data.activeCount} karyawan aktif ·{" "}
                    {data.activeCount - staff.length} di luar direktori outlet
                    aktif
                  </strong>
                  <button onClick={() => review("Outlet nonaktif")}>
                    Outlet nonaktif · {data.closedCount}
                  </button>
                  <button onClick={() => review("Cek tanggal lahir")}>
                    Cek tanggal lahir · {data.dateCount}
                  </button>
                </div>
              )}
              <div className="metrics">
                {[
                  ["Di outlet aktif", staff.length, "Tim", ""],
                  ["Outlet aktif", outlets.length, "Outlet", ""],
                  [
                    "Tanpa area",
                    outlets.filter((x) => !x.area).length,
                    "Outlet",
                    "area",
                  ],
                  [
                    "Atasan belum terlihat",
                    staff.filter((x) => !x.boss).length,
                    "Tim",
                    "boss",
                  ],
                ].map(([t, n, k, f]) => (
                  <button onClick={() => show(k, f)}>
                    {t}
                    <strong>{n}</strong>
                  </button>
                ))}
              </div>
              <div className="view-tabs master-tabs">
                {tabs.map((t) => (
                  <button aria-pressed={t === tab} onClick={() => show(t)}>
                    {t}
                  </button>
                ))}
              </div>
              <div className="master-tools">
                <input
                  type="search"
                  placeholder={"Cari di " + tab}
                  value={query}
                  onInput={(e) => {
                    go(0);
                    search(e.currentTarget.value);
                  }}
                />
                {filter && (
                  <button onClick={() => show(tab)}>Hapus filter</button>
                )}
                <b>{rows.length} hasil</b>
                {tab === "Area" && action("area")}
              </div>
              {tab === "Cakupan" && (
                <p>
                  Pilih akun manajer atau supervisor di tab Akun untuk memberi
                  akses direktori.
                </p>
              )}
              {!rows.length && (
                <p>Belum ada data yang sesuai dengan akses dan filter Anda.</p>
              )}
              {rows.slice(page * 20, page * 20 + 20).map((x) => (
                <div className="master-row" key={tab + x.id}>
                  <div>
                    <strong>{x.name}</strong>
                    <small>{info(x).join(" · ")}</small>
                    {["Tim", "Area", "Outlet"].includes(tab) && (
                      <details className="jj-detail">
                        <summary>Lihat detail</summary>
                        {tab === "Tim" && (
                          <p>
                            {byId(outlets, x.location)?.brand} ·{" "}
                            {byId(outlets, x.location)?.company} ·{" "}
                            {byId(outlets, x.location)?.areaName ||
                              "Tanpa area"}
                          </p>
                        )}
                        <b>
                          {
                            {
                              Tim: "Bawahan langsung",
                              Area: "Daftar outlet",
                              Outlet: "Anggota tim",
                            }[tab]
                          }
                        </b>
                        <p>
                          {(tab === "Area"
                            ? outlets.filter((o) => o.area === x.id)
                            : staff.filter((s) =>
                                tab === "Tim"
                                  ? s.boss === x.id
                                  : s.location === x.id,
                              )
                          )
                            .map((y) => y.name)
                            .join(", ") || "Belum ada dalam cakupan Anda."}
                        </p>
                      </details>
                    )}
                  </div>
                  {owner && (
                    <div className="team-actions">
                      {tab === "Tim" && action("report", x)}
                      {tab === "Outlet" && action("place", x)}
                      {tab === "Area" && (
                        <>
                          {x.active === 1 && action("rename_area", x)}
                          {action(
                            x.active ? "archive_area" : "restore_area",
                            x,
                          )}
                        </>
                      )}
                      {tab === "Akun" && (
                        <>
                          {action("link", x)}
                          {managers[x.role] && action("grant", x)}
                        </>
                      )}
                      {tab === "Cakupan" && action("revoke_scope", x)}
                      {((tab === "Tim" && x.boss) ||
                        (tab === "Outlet" && x.area) ||
                        (tab === "Akun" && x.employee)) &&
                        action(
                          {
                            Tim: "unreport",
                            Outlet: "unplace",
                            Akun: "unlink",
                          }[tab],
                          x,
                        )}
                    </div>
                  )}
                </div>
              ))}
              {page > 0 && (
                <button onClick={() => go(page - 1)}>Sebelumnya</button>
              )}{" "}
              {rows.length > (page + 1) * 20 && (
                <button onClick={() => go(page + 1)}>Berikutnya</button>
              )}
            </>
          ))}
      </fieldset>
    </section>
  );
}
