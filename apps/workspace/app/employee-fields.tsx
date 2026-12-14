export type Profile = Record<string, string | number | boolean | null>;
export function EmployeeFields({
  profile,
  owner,
}: {
  profile: Profile;
  owner: boolean;
}) {
  const value = (key: string) => String(profile[key] ?? "");
  function field(key: string, label: string, max: number, type = "text") {
    return (
      <label>
        {label}
        <input
          name={key}
          type={type}
          maxLength={max}
          defaultValue={value(key)}
        />
      </label>
    );
  }
  function secure(key: string, label: string, pattern: string, saved: string) {
    return (
      <label>
        {label}
        <input
          name={key}
          inputMode="numeric"
          autoComplete="off"
          pattern={pattern}
          title={label + " tanpa spasi atau tanda baca"}
          placeholder={
            profile[saved] ? "Tersimpan · isi untuk mengganti" : "Angka saja"
          }
        />
      </label>
    );
  }
  return (
    <div
      className="extras"
      onInvalidCapture={(e) => {
        const group = (e.target as HTMLElement).closest("details");
        if (group) group.open = true;
      }}
    >
      <p>Data tambahan bisa dilengkapi nanti.</p>
      <details>
        <summary>Kontak dan alamat</summary>
        <div className="pairs">
          {field("phone", "Nomor HP", 30, "tel")}
          {field("email", "Email", 150, "email")}
          <label>
            Alamat sesuai KTP
            <textarea
              name="address_ktp"
              rows={3}
              maxLength={700}
              defaultValue={value("address_ktp")}
            />
          </label>
          <label>
            Alamat domisili
            <textarea
              name="address_current"
              rows={3}
              maxLength={700}
              defaultValue={value("address_current")}
            />
          </label>
        </div>
      </details>
      <details>
        <summary>Data pribadi{owner && " dan keluarga"}</summary>
        <div className="pairs">
          {field("birth_place", "Tempat lahir", 100)}
          <label>
            Tanggal lahir
            <input
              type="date"
              name="birth_date"
              defaultValue={value("birth_date")}
              max={new Date(Date.now() + 25200000).toISOString().slice(0, 10)}
            />
          </label>
          {owner && (
            <>
              {field("blood_type", "Golongan darah", 5)}
              {field("religion", "Agama", 30)}
              {field("mother_name", "Nama ibu kandung", 150)}
              <label>
                Status pernikahan
                <select
                  name="marital_status"
                  defaultValue={value("marital_status")}
                >
                  <option value="">Belum diisi</option>
                  <option value="SINGLE">Belum menikah</option>
                  <option value="MARRIED">Menikah</option>
                  <option value="DIVORCED">Cerai</option>
                </select>
              </label>
              <label>
                Jumlah anak
                <input
                  type="number"
                  min="0"
                  max="999"
                  name="children_count"
                  defaultValue={value("children_count")}
                />
              </label>
            </>
          )}
        </div>
      </details>
      {owner && (
        <details>
          <summary>Identitas, pajak dan rekening</summary>
          <p>
            Nomor disimpan terenkripsi. Saat mengedit, biarkan kosong untuk
            mempertahankan nomor lama.
          </p>
          <div className="pairs">
            {secure("nik", "NIK (16 digit)", "[0-9]{16}", "nik_saved")}
            {secure("npwp", "NPWP (15–16 digit)", "[0-9]{15,16}", "npwp_saved")}
            {field("bank_name", "Nama bank", 60)}
            {secure(
              "bank_account",
              "Nomor rekening",
              "[0-9]{1,40}",
              "account_saved",
            )}
          </div>
        </details>
      )}
    </div>
  );
}
