# Data Master JOJO Group

[Perubahan aplikasi dan uji](https://github.com/itjojogrup/jojoworkspace/commit/14532ce3097605b0ced5afda7f509343db5d3176) · 15 Desember 2026 · Pengembang Codex

## Urutan pengisian

1. Buat brand, lalu satu atau lebih perusahaan/CV. Tambahkan outlet setelah CV tersedia. Pilih zona waktu sesuai lokasi.
2. Buat divisi dan jabatan. Saat memilih penempatan, pilih brand lalu outlet. CV mengikuti pemetaan outlet. Pilih divisi untuk menyaring jabatan.
3. Owner menetapkan alasan keluar sebelum HR memproses karyawan keluar. Kategori dan keputusan rekrut ulang mengikuti kebijakan perusahaan.

## Atribut dan akses

Modul HR harus aktif. Owner dan HR hanya boleh mengelola entitas dalam cakupan organisasinya. Tabel berikut berlaku untuk aplikasi web. Koreksi wajib menyertakan alasan dan versi terkini. Identitas induk tidak dapat dipindahkan lewat edit atribut. Logo diunggah saat pembuatan oleh Owner. Penggantian berkas mengikuti alur dokumen terpisah.

| Kategori | Wajib saat dibuat | Atribut yang dapat dikoreksi | Ketergantungan utama |
|---|---|---|---|
| Brand | Kode dan nama | Kode, nama, deskripsi | CV, outlet, karyawan, akses |
| Perusahaan/CV | Brand aktif dan nama | Nama, alamat, telepon, email. NPWP dan NIB hanya Owner | Outlet, karyawan, surat, payroll |
| Outlet | Brand, CV satu brand, nama, zona aktif | Nama, kota, alamat, zona waktu | Karyawan, lowongan, target, absensi |
| Divisi | Nama | Nama | Jabatan |
| Jabatan | Divisi aktif dan nama | Nama unik per divisi | Karyawan, kebutuhan staf, penilaian |
| Alasan keluar | Nama, kategori dan status rekrut ulang | Ketiganya hanya Owner | Riwayat karyawan keluar. HR dapat memilih alasan aktif |

## Arsip dan pemulihan

Owner membuka **Cek dampak** untuk melihat jumlah referensi per tabel. Arsip diblokir ketika ada transaksi, anak atau riwayat yang merujuk ID tersebut. Pertahankan riwayat. Pemetaan kepemilikan dan CV milik outlet tetap disimpan. Setelah konfirmasi beralasan, ID tetap sama. **Lihat arsip** hanya memuat data yang diarsipkan melalui alur ini dengan induk yang masih aktif. Pemulihan memerlukan alasan. Aksi tercatat di hr_event. Perbarui [daftar dependensi](../apps/login-pilot/master-status.mjs) setiap ada FK baru. Penghitungan mencakup skema Workspace yang diperiksa, tanpa integrasi eksternal.

## Temuan Neon dan tindak lanjut

Pemeriksaan agregat baca-saja pada 15 Desember 2026 menemukan 46 pemetaan outlet, tanpa outlet kehilangan CV, tanpa perbedaan brand atau ketidaksesuaian pasangan outlet dan CV karyawan. Tidak ada jabatan aktif tanpa divisi aktif. HR perlu memeriksa 10 karyawan aktif di outlet nonaktif dan 8 baris dengan tanggal lahir sama atau setelah tanggal masuk. Kedua kelompok dapat beririsan. Tidak ada alasan keluar di tabel saat pemeriksaan. Owner menetapkan daftar sebelum pemakaian. Jangan mengubah penempatan atau tanggal tanpa sumber sah.

## Uji dan urutan rilis

1. Dari apps/login-pilot jalankan npm test. [Uji PostgreSQL lokal](../apps/login-pilot/master.test.mjs) memakai PGlite dengan data sintetis. Cakupan meliputi enam kategori, akses, perubahan kedaluwarsa, relasi tidak cocok, penolakan arsip, pemulihan, validasi FK gabungan dan alasan keluar.
2. Dari apps/workspace jalankan npm test dan tsc --noEmit. Pada Chromium dengan API simulasi, cek CV otomatis, reset CV dan jabatan, edit deskripsi, dampak arsip, serta lebar layar 390 piksel. Semua pemeriksaan lokal ini lulus. Kompilasi Rust dan uji produksi masih terbuka.
3. Gunakan salinan terisolasi skema lengkap dan cadangan yang bisa dipulihkan. Periksa kembali dependensi dan seluruh jalur impor. Jalankan gateway.mjs untuk menghasilkan SQL fungsi dan ikuti [izin gateway](../apps/login-pilot/README.md). Rilis gateway sebelum Worker. Perbarui klien native yang membuat outlet agar mengirim company. Uji bersama Owner dan HR.
4. [Migrasi FK](../database/adapters/master_integrity.sql) dijalankan satu kali setelah semua penulis mendukung pemetaan lengkap. Jadwalkan waktu pemeliharaan karena ada penguncian, pengisian brand pada tabel pemetaan dan validasi seluruh baris. MATCH FULL menolak penempatan parsial termasuk company_id kosong. Uji dahulu pada salinan, hentikan bila pemeriksaan awal gagal. Skrip tidak memindahkan karyawan. Transaksi gagal harus di-rollback. Jika aplikasi perlu dikembalikan setelah commit, pertahankan constraint dan gunakan versi yang mengirim pemetaan lengkap.
5. Uji ulang baca, buat, edit, arsip, pulihkan dan transaksi karyawan pada akun terpisah. Catat hasil dan persetujuan sebelum penggunaan operasional. Migrasi, gateway baru dan Worker belum diterapkan ke produksi dalam pekerjaan ini.
