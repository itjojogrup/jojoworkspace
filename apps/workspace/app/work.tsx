import { useEffect, useState } from "react";
import { catalog, type Id } from "./settings";
const kinds = {
  hr: { contract: "Tinjauan kontrak", document: "Permintaan surat" },
  finance: {
    period: "Persiapan periode payroll",
    verification: "Verifikasi perubahan gaji",
  },
  attendance: { shift: "Jadwal shift", adjustment: "Koreksi kehadiran" },
  operations: {
    plan: "Rencana kerja",
    report: "Laporan harian",
    correction: "Tindakan perbaikan",
  },
  performance: { evaluation: "Evaluasi staf", followup: "Tindak lanjut" },
  training: { course: "Rencana pelatihan", assessment: "Evaluasi pelatihan" },
  self_service: { leave: "Permohonan cuti", letter: "Permohonan surat" },
};
const lanes = {
  draft: "Draf",
  review: "Ditinjau",
  approved: "Disetujui",
  done: "Selesai",
};
export const areas = Object.keys(kinds) as (keyof typeof kinds)[];
export const areaName = (id: Id) =>
  id === "hr"
    ? "Kontrak & surat"
    : catalog.find((c) => c[0] === id)?.[1];
export function Switches({
  active,
  disabled,
  change,
}: {
  active: Id[];
  disabled: boolean;
  change: (id: Id) => void;
}) {
  return (
    <section>
      <div className="sectionHead">
        <h2>Modul Workspace</h2>
        <span>
          {active.length} / {catalog.length} aktif
        </span>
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
              disabled={disabled}
              aria-label={name}
              aria-checked={active.includes(id)}
              className={active.includes(id) ? "on" : "off"}
              onClick={() => change(id)}
            >
              <i />
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
type Item = {
  id: string;
  kind: string;
  state: string;
  revision: number;
  mine: boolean;
  title: string;
  scope: string;
  note: string;
  due: string;
  target?: string;
  actual?: string;
};
type RequestFields = Record<string, string>;
export default function Work({
  area,
  role,
  token,
  simulate,
}: {
  area: keyof typeof kinds;
  role: string;
  token?: string;
  simulate?: (body: RequestFields) => { items?: Item[] };
}) {
  const types: Record<string, string> = kinds[area];
  const [archive, setArchive] = useState(false);
  const [editing, edit] = useState<Item | null>(null);
  const [items, set] = useState<Item[]>([]),
    [kind, select] = useState(""),
    [page, go] = useState(0),
    [tick, reload] = useState(0),
    [error, report] = useState(""),
    [busy, wait] = useState(true),
    [filter, refine] = useState("");
  const visible = items
    .slice(0, 50)
    .filter((x) => !filter || x.kind === filter);
  const measured = ["report", "evaluation"].includes(kind);
  async function request(fields: RequestFields, signal?: AbortSignal) {
    const body = { ...fields, module: area };
    if (simulate) return simulate(body);
    const r = await fetch("/api/admin", {
      method: "POST",
      cache: "no-store",
      signal,
      headers: {
        authorization: "Bearer " + token,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!r.ok)
      throw Error(
        r.status === 403
          ? "Akses atau versi berubah. Segarkan data."
          : "Permintaan gagal. Periksa data dan koneksi.",
      );
    return r.json();
  }
  useEffect(() => {
    const ac = new AbortController();
    wait(true);
    report("");
    set([]);
    request({ action: "work_list", archive: archive ? "yes" : "no", page: String(page) }, ac.signal)
      .then((r) => {
        if (!ac.signal.aborted) set(r.items);
      })
      .catch((e) => {
        if (!ac.signal.aborted) report(e.message);
      })
      .finally(() => {
        if (!ac.signal.aborted) wait(false);
      });
    return () => ac.abort();
  }, [area, page, tick, token, role, archive]);
  async function submit(fields: RequestFields) {
    if (busy) return;
    wait(true);
    report("");
    try {
      await request(fields);
      edit(null);
      select("");
      go(0);
      refine("");
      reload((n) => n + 1);
    } catch (e) {
      report((e as Error).message);
      wait(false);
    }
  }
  const move = (item: Item, to: string) =>
    submit({
      action: "work_move",
      id: item.id,
      revision: String(item.revision),
      to,
    });
  const admin = role === "owner" || role === "hr";
  return (
    <section className="hr">
      <fieldset disabled={busy}>
        <div className="heading">
          <div>
            <h1>{areaName(area)}</h1>
            <p>
              {area === "finance"
                ? "Persetujuan pekerjaan administrasi. Tidak menghitung atau membayar gaji."
                : "Kelola pengajuan dan tindak lanjut. Persetujuan memerlukan peninjau lain."}
            </p>
          </div>
          {!kind && <button aria-pressed={archive} onClick={()=>{setArchive(!archive);go(0);refine("")}}>{archive ? "Kembali ke papan" : "Arsip saya"}</button>}
          {!kind && !archive && (
            <button
              className="save"
              onClick={() => select(filter || Object.keys(types)[0])}
            >
              + Buat pengajuan
            </button>
          )}
        </div>
        {error && <div role="alert">{error}</div>}
        {kind ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit({
                ...(Object.fromEntries(
                  new FormData(e.currentTarget),
                ) as RequestFields),
                ...(editing
                  ? {
                      action: "work_edit",
                      id: editing.id,
                      revision: String(editing.revision),
                    }
                  : { action: "work_create" }),
                kind,
              });
            }}
          >
            <h2>{editing ? "Edit draf" : "Pengajuan baru"}</h2>
            <label>
              Jenis
              <select
                disabled={!!editing}
                value={kind}
                onChange={(e) => select(e.target.value)}
              >
                {Object.entries(types).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Judul
              <input
                name="title"
                defaultValue={editing?.title ?? ""}
                maxLength={120}
                required
                pattern={".*\\S.*"}
              />
            </label>
            <div className="placement">
              <label>
                Unit atau outlet
                <input
                  name="scope"
                  defaultValue={editing?.scope ?? ""}
                  required
                  maxLength={100}
                  pattern={".*\\S.*"}
                />
              </label>
              <label>
                Tanggal
                <input
                  type="date"
                  name="due"
                  defaultValue={editing?.due ?? ""}
                  required
                />
              </label>
            </div>
            {measured && (
              <div className="placement">
                <label>
                  Target
                  <input
                    name="target"
                    defaultValue={editing?.target ?? ""}
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                  />
                </label>
                <label>
                  Realisasi
                  <input
                    name="actual"
                    defaultValue={editing?.actual ?? ""}
                    type="number"
                    min="0"
                    step="0.01"
                    required
                  />
                </label>
              </div>
            )}
            <label>
              Catatan
              <textarea
                name="note"
                defaultValue={editing?.note ?? ""}
                placeholder="Hindari identitas pribadi dan nominal gaji."
                maxLength={500}
              />
            </label>
            <div className="bar">
              <button className="save">Simpan draf</button>
              <button
                type="button"
                onClick={() => {
                  edit(null);
                  select("");
                }}
              >
                Batal
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="bar">
              {[["", "Semua"], ...Object.entries(types)].map(([k, v]) => (
                <button
                  key={k}
                  className={filter === k ? "selected" : ""}
                  aria-pressed={filter === k}
                  onClick={() => refine(k)}
                >
                  {v}
                </button>
              ))}
            </div>
            {busy ? (
              <p>Memuat…</p>
            ) : (
              <>
                {!archive && <div className="metrics">
                  {Object.entries(lanes).map(([state, label]) => (
                    <div key={state}>
                      {label}
                      <strong>
                        {visible.filter((x) => x.state === state).length}
                      </strong>
                      <small>Halaman {page + 1}</small>
                    </div>
                  ))}
                </div>}
                <h2>{archive ? "Arsip draf saya" : "Papan pengajuan"}</h2>
                {!visible.length && <p>{archive ? "Tidak ada draf di arsip ini." : "Belum ada pengajuan yang cocok."}</p>}
                <div className={archive ? "jj-archive" : "board"}>
                  {Object.entries(lanes).filter(([state]) => !archive || state==="draft").map(([state, label]) => (
                    <div key={state} className="lane">
                      <h3>{label}</h3>
                      {visible
                        .filter((x) => x.state === state)
                        .map((x) => (
                          <div className="candidate" key={x.id}>
                            <small>{types[x.kind]}</small>
                            <b>{x.title}</b>
                            <p>
                              {x.scope} · {x.due}
                            </p>
                            {x.target && (
                              <p>
                                {x.actual} / {x.target} ·{" "}
                                {Math.round(
                                  (Number(x.actual) * 100) / Number(x.target),
                                )}
                                %
                              </p>
                            )}
                            <details className="jj-detail">
                              <summary>Lihat detail</summary>
                              <b>{archive ? "Diarsipkan" : label} · Versi {x.revision}</b>
                              <p>{x.mine ? "Pengajuan saya" : "Pengajuan tim"}</p>
                              <p>Untuk {x.scope} · Tenggat {x.due}</p>
                              <p>{x.note || "Tanpa catatan"}</p>
                              {x.target && <p>Target {x.target} · Realisasi {x.actual}</p>}
                            </details>
                            {archive && x.mine && <button onClick={()=>move(x,"restore")}>Pulihkan draf</button>}
                            {!archive && state === "draft" && x.mine && (
                              <>
                                <button
                                  onClick={() => {
                                    edit(x);
                                    select(x.kind);
                                  }}
                                >
                                  Edit draf
                                </button>{" "}
                                <button onClick={() => {if(window.confirm("Pindahkan draf “"+x.title+"” ke Arsip saya? Draf dapat dipulihkan.")) move(x,"archived")}}>Hapus draf</button>{" "}
                                <button onClick={() => move(x, "review")}>
                                  Ajukan
                                </button>
                              </>
                            )}
                            {state === "review" &&
                              !x.mine &&
                              admin &&
                              (area !== "finance" || role === "owner") && (
                                <>
                                  <button onClick={() => move(x, "approved")}>
                                    Setujui
                                  </button>{" "}
                                  <button onClick={() => move(x, "draft")}>
                                    Kembalikan
                                  </button>
                                </>
                              )}
                            {state === "approved" && admin && (
                              <button onClick={() => move(x, "done")}>
                                Selesaikan
                              </button>
                            )}
                          </div>
                        ))}
                    </div>
                  ))}
                </div>
              </>
            )}
            <div className="bar">
              {page > 0 && (
                <button onClick={() => go(page - 1)}>Sebelumnya</button>
              )}
              {items.length > 50 && (
                <button onClick={() => go(page + 1)}>Berikutnya</button>
              )}
              <button onClick={() => reload((n) => n + 1)}>Segarkan</button>
            </div>
          </>
        )}
      </fieldset>
    </section>
  );
}
