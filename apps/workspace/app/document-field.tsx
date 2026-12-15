import { useState } from "react";
export default function DocumentField({
  kind,
  source,
  employee,
  enabled,
}: {
  kind: "ktp" | "cv";
  source: unknown;
  employee?: number;
  enabled: boolean;
}) {
  const [mode, setMode] = useState(
    source === "r2" && enabled ? "upload" : "link",
  );
  const label = kind === "ktp" ? "KTP" : "CV";
  const href = "/document?kind=" + kind + "&id=" + employee;
  return (
    <div className="doc-field">
      <h3>{label}</h3>
      {employee && (source === "external" || source === "r2") ? (
        <p>
          <a href={href} target="_blank" rel="noopener noreferrer">
            {source === "r2" ? "Unduh" : "Buka"} {label}
          </a>
          <small>
            {source === "r2" ? "R2 · Terenkripsi" : "Tautan eksternal"}
          </small>
        </p>
      ) : (
        <p>
          {source === "legacy"
            ? "Referensi lama perlu diperiksa."
            : "Belum ada dokumen."}
        </p>
      )}
      <label>
        Sumber {label}
        <select value={mode} onChange={(e) => setMode(e.currentTarget.value)}>
          <option value="link">Tautan eksternal</option>
          <option value="upload" disabled={!enabled}>
            Unggah ke R2{enabled ? "" : " (belum aktif)"}
          </option>
        </select>
      </label>
      {mode === "link" ? (
        <label>
          Tautan {label} {source ? "pengganti" : ""}
          <input
            type="url"
            name={kind + "_url"}
            maxLength={255}
            placeholder="https://…"
            pattern="https://.+"
            autoComplete="off"
          />
          <small>
            Google Drive, OneDrive, SharePoint atau Dropbox. Gunakan akses
            terbatas.
          </small>
        </label>
      ) : (
        <label>
          File {label} {source ? "pengganti" : ""}
          <input
            type="file"
            name={kind}
            accept={kind === "cv" ? "application/pdf" : "image/jpeg,image/png"}
          />
          <small>
            {kind === "cv" ? "PDF" : "JPG atau PNG"} · Maksimal 5 MB
          </small>
        </label>
      )}
    </div>
  );
}
