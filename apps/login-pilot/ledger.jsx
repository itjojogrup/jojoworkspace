import { useState, useEffect } from "preact/hooks";
import { api } from "./team";

const states = {
  AVAILABLE: "Tersedia",
  ASSIGNED: "Dipinjam",
  MAINTENANCE: "Perawatan",
  RETIRED: "Arsip",
  OPEN: "Belum selesai",
  DONE: "Selesai",
};
const actions = {
  add: "Tambah",
  edit: "Edit",
  assign: "Serahkan",
  return: "Kembalikan",
  maintenance: "Rawat",
  ready: "Selesai perawatan",
  archive: "Arsipkan",
  restore: "Pulihkan",
  done: "Tandai selesai",
  reopen: "Buka kembali",
};
const allowed = {
  AVAILABLE: ["edit", "assign", "maintenance", "archive"],
  ASSIGNED: ["edit", "return"],
  MAINTENANCE: ["edit", "ready"],
  RETIRED: ["restore"],
  OPEN: ["edit", "done", "archive"],
  DONE: ["reopen"],
};
const categories = {
  SERAGAM: "Seragam",
  PERALATAN: "Peralatan",
  ELEKTRONIK: "Elektronik",
  LAINNYA: "Lainnya",
  ONBOARDING: "Onboarding",
  OFFBOARDING: "Offboarding",
};
export default function Ledger({ asset, onBusy }) {
  const [data, set] = useState(null),
    [edit, start] = useState(null),
    [busy, wait] = useState(true),
    [error, fail] = useState(""),
    [notice, tell] = useState(""),
    [filter, limit] = useState(""),
    [query, search] = useState(""),
    [page, go] = useState(0);
  async function load() {
    wait(true);
    fail("");
    set(null);
    start(null);
    go(0);
    try {
      set(await api({ action: "ledger_list" }));
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  const { assets = [], tasks = [], people = [], companies = [] } = data || {};
  const title = asset ? "Inventaris aset" : "Checklist karyawan";
  const noun = asset ? "aset" : "tugas";
  const person = (x) => people.find((p) => p.id === x.employee);
  const label = (p) => (p ? p.name + " · " + p.code : "Belum diserahkan");
  const cv = (x) =>
    companies.find((c) => c.id === x.company)?.name || "CV nonaktif";
  const rows = asset ? assets : tasks;
  const visible = rows.filter(
    (x) =>
      (filter ? filter === x.state : x.state !== "RETIRED") &&
      [
        x.name,
        x.code,
        x.serial,
        cv(x),
        label(person(x)),
        categories[x.category],
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  function choose(s) {
    limit(s);
    go(0);
    search("");
  }
  function button(op, row = {}) {
    return (
      <button
        type="button"
        className={op === "add" ? "save" : ""}
        onClick={() => {
          start({ op, row });
          fail("");
          tell("");
          window.scrollTo(0, 0);
        }}
      >
        {actions[op]}
        {op === "add" ? " " + noun : ""}
      </button>
    );
  }
  const op = edit?.op,
    x = edit?.row;
  async function save(e) {
    e.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    if (fields.reason.trim().length < 3)
      return fail("Tulis alasan minimal tiga karakter.");
    fail("");
    wait(true);
    onBusy(true);
    try {
      await api({
        ...fields,
        action: "ledger_change",
        verb: (asset ? "asset_" : "task_") + op,
        id: String(x.id || ""),
        version: data.version,
      });
      tell("Perubahan tersimpan di log audit.");
      choose(op === "archive" ? "RETIRED" : "");
      await load();
    } catch (err) {
      fail(err.message);
    } finally {
      onBusy(false);
      wait(false);
    }
  }
  return (
    <section className="hr team">
      <fieldset disabled={busy}>
        <div className="heading">
          <div>
            <h1>{title}</h1>
            <p>
              {asset
                ? "Pantau penanggung jawab, pengembalian dan perawatan per CV."
                : "Tugas saat karyawan bergabung atau keluar."}
            </p>
          </div>
          {!edit && data && button("add")}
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
        {busy && !data && <p>Memuat…</p>}
        {data &&
          (edit ? (
            <form className="panel team-form" onSubmit={save}>
              <h2>
                {actions[op]} {noun}
              </h2>
              {x.name && (
                <p>
                  {x.name} · {asset ? x.code + " · " + cv(x) : label(person(x))}{" "}
                  · {states[x.state]}
                </p>
              )}
              {asset && op === "add" && (
                <>
                  <label>
                    Kode aset
                    <input required name="code" maxLength={60} />
                  </label>
                  <label>
                    CV pemilik
                    <select required name="dest">
                      <option value="">Pilih CV</option>
                      {companies.map((c) => (
                        <option value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              {["add", "edit"].includes(op) && (
                <label>
                  {asset ? "Nama aset" : "Nama tugas"}
                  <input
                    required
                    name="name"
                    defaultValue={x.name}
                    maxLength={150}
                  />
                </label>
              )}
              {(op === "add" || (asset && op === "edit")) && (
                <label>
                  Kategori
                  <select required name="category" defaultValue={x.category}>
                    {(asset
                      ? ["SERAGAM", "PERALATAN", "ELEKTRONIK", "LAINNYA"]
                      : ["ONBOARDING", "OFFBOARDING"]
                    ).map((k) => (
                      <option value={k}>{categories[k]}</option>
                    ))}
                  </select>
                </label>
              )}
              {asset && ["add", "edit"].includes(op) && (
                <>
                  <label>
                    Nomor seri
                    <input
                      name="serial"
                      defaultValue={x.serial}
                      maxLength={120}
                    />
                  </label>
                  <label>
                    Catatan
                    <input
                      name="notes"
                      defaultValue={x.notes}
                      maxLength={500}
                    />
                  </label>
                </>
              )}
              {((!asset && op === "add") || op === "assign") && (
                <label>
                  Karyawan
                  <select required name="dest">
                    <option value="">Pilih karyawan</option>
                    {people
                      .filter(
                        (p) => !asset || (p.company === x.company && p.active),
                      )
                      .map((p) => (
                        <option value={p.id}>{label(p)}</option>
                      ))}
                  </select>
                </label>
              )}
              {op === "return" && <p>Dari {label(person(x))}</p>}
              <label>
                Alasan perubahan
                <input required minLength={3} name="reason" maxLength={160} />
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
              <div className="metrics">
                {(asset
                  ? ["AVAILABLE", "ASSIGNED", "MAINTENANCE", "RETIRED"]
                  : ["OPEN", "DONE", "RETIRED"]
                ).map((s) => (
                  <button
                    aria-pressed={filter === s}
                    onClick={() => choose(filter === s ? "" : s)}
                  >
                    {states[s]}
                    <strong>{rows.filter((r) => r.state === s).length}</strong>
                  </button>
                ))}
              </div>
              <div className="master-tools">
                <input
                  type="search"
                  value={query}
                  onInput={(e) => {
                    search(e.currentTarget.value);
                    go(0);
                  }}
                  placeholder={"Cari " + noun + " atau karyawan"}
                />
                <b>
                  {visible.length} hasil · {states[filter] || "Semua aktif"}
                </b>
                {filter && (
                  <button onClick={() => choose("")}>Hapus filter</button>
                )}
              </div>
              {!visible.length && <p>Belum ada {noun} yang sesuai.</p>}
              {visible.slice(page * 20, page * 20 + 20).map((r) => (
                <div key={r.id} className="master-row">
                  <div>
                    <strong>{r.name}</strong>
                    <small>
                      {asset ? r.code + " · " + cv(r) : label(person(r))} ·{" "}
                      {states[r.state]}
                    </small>
                    <details className="jj-detail">
                      <summary>Lihat detail</summary>
                      <b>
                        {categories[r.category]} · ID {r.id}
                      </b>
                      {asset && (
                        <>
                          <p>{label(person(r))}</p>
                          <p>Nomor seri · {r.serial || "—"}</p>
                          <p>{r.notes || "Tanpa catatan"}</p>
                        </>
                      )}
                      {r.date && (
                        <p>
                          {asset ? "Diserahkan" : "Selesai"} ·{" "}
                          {r.date.slice(0, 10)}
                        </p>
                      )}
                    </details>
                  </div>
                  <div className="team-actions">
                    {allowed[r.state].map((k) => button(k, r))}
                  </div>
                </div>
              ))}
              {page > 0 && (
                <button onClick={() => go(page - 1)}>Sebelumnya</button>
              )}{" "}
              {visible.length > (page + 1) * 20 && (
                <button onClick={() => go(page + 1)}>Berikutnya</button>
              )}
            </>
          ))}
      </fieldset>
    </section>
  );
}
