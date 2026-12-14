import { useState, useEffect } from "react";
type Employee = {
  code: string | null;
  name: string | null;
  company: string;
  brand: string;
  position: string | null;
  location: string | null;
  active: boolean | null;
};
type Result = { rows: Employee[]; more: boolean; mapped: boolean };
export default function Directory({ token }: { token: string }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("active");
  const [page, setPage] = useState(0);
  const [retry, refresh] = useState(0);
  const [data, show] = useState<Result | null>(null);
  const [error, report] = useState("");
  useEffect(() => {
    const c = new AbortController();
    show(null);
    report("");
    const timer = setTimeout(async () => {
      try {
        const r = await fetch("/api/employees", {
          method: "POST",
          headers: {
            authorization: "Bearer " + token,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            query,
            active: status === "all" ? null : status === "active",
            page,
          }),
          signal: c.signal,
          cache: "no-store",
        });
        if (!r.ok) throw new Error(String(r.status));
        const result = await r.json();
        if (!c.signal.aborted) show(result);
      } catch (e) {
        if (!c.signal.aborted)
          report(
            e instanceof Error && ["401", "403"].includes(e.message)
              ? "Akses berakhir atau modul HR nonaktif. Muat ulang pengaturan."
              : "Direktori belum tersedia. Periksa koneksi dan konfigurasi HR.",
          );
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      c.abort();
    };
  }, [query, status, page, retry, token]);
  return (
    <section className="directory">
      <h2>Direktori karyawan</h2>
      <div className="access">
        <input
          type="search"
          aria-label="Cari karyawan"
          maxLength={75}
          placeholder="Nama, kode, jabatan, lokasi…"
          value={query}
          onChange={(e) => {
            setPage(0);
            setQuery(e.target.value);
          }}
        />
        <select
          aria-label="Status karyawan"
          value={status}
          onChange={(e) => {
            setPage(0);
            setStatus(e.target.value);
          }}
        >
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
          <option value="all">Semua status</option>
        </select>
        <button onClick={() => refresh(retry + 1)}>Segarkan</button>
      </div>
      <div role="status">
        {error ||
          (!data
            ? "Memuat karyawan…"
            : !data.mapped
              ? "Belum ada perusahaan yang terhubung ke organisasi ini."
              : !data.rows.length
                ? "Tidak ada karyawan yang sesuai."
                : "")}
      </div>
      {data && data.rows.length > 0 && (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Karyawan</th>
                <th>Jabatan</th>
                <th>Perusahaan</th>
                <th>Penempatan</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((e, i) => (
                <tr key={i}>
                  <td>
                    <b>{e.name || "—"}</b>
                    <br />
                    {e.code || "—"}
                  </td>
                  <td>{e.position || "—"}</td>
                  <td>{e.company}</td>
                  <td>
                    {e.brand}
                    <br />
                    {e.location || "—"}
                  </td>
                  <td>
                    {e.active === null ? "—" : e.active ? "Aktif" : "Nonaktif"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {(page > 0 || data?.more) && (
        <div className="access">
          <button disabled={!page} onClick={() => setPage(page - 1)}>
            Sebelumnya
          </button>
          Halaman {page + 1}
          <button disabled={!data?.more} onClick={() => setPage(page + 1)}>
            Berikutnya
          </button>
        </div>
      )}
    </section>
  );
}
