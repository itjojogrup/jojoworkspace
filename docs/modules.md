# Integrasi JOJO Workspace

Pemilik organisasi memilih modul di Administrasi → Pengaturan modul. Data pengaturan internal
terikat pada organisasi. Aplikasi web menyimpan pilihan modul dan data operasional di Neon.
Mematikan modul tidak menghapus data. Menu Administration tetap tersedia
walaupun semua modul dimatikan.

| Modul | Alur yang tersedia | Batas implementasi |
| --- | --- | --- |
| HR Management | Master data, karyawan, mutasi, keluar, pengajuan kontrak dan surat | Belum menerbitkan dokumen atau mengimpor arsip lama |
| Recruitment | Draf lowongan, seleksi, Kanban, penolakan | Memerlukan pemetaan perekrut dan master penempatan untuk menulis. Publikasi dan alur penawaran belum lengkap. Impor karyawan memerlukan kandidat terverifikasi dengan penawaran diterima |
| Finance & Payroll | Persiapan periode dan verifikasi perubahan | Tidak menghitung pajak, gaji, transfer atau menerbitkan slip |
| Attendance | Pengajuan shift dan koreksi kehadiran | Belum menerima rekaman alat absensi |
| Operations | Planning, laporan target dan realisasi, tindakan perbaikan | Belum mengalokasikan target otomatis per outlet |
| Performance | Evaluasi dengan target dan realisasi, tindak lanjut | Belum menghitung nilai KPI berbobot |
| Training | Rencana dan evaluasi pelatihan | Belum mengelola materi atau sertifikat |
| Employee Self-Service | Pengajuan cuti dan surat oleh akun internal | Belum memotong saldo cuti atau menampilkan slip |

## Menu tambahan di bawah HR · 16 Desember 2026

- Administrasi → Struktur organisasi menampilkan tim dan outlet sesuai [cakupan peran](roadmap-jojo.md#akses-jojo). Hanya Owner yang mengatur area, atasan, tautan akun dan cakupan direktori.
- Operasional → Inventaris aset dan Checklist karyawan hanya muncul untuk Owner selama HR aktif. Data masuk ke `assets` dan `checklist_items`. Riwayat tindakan masuk ke `hr_event`. Arsip menjaga riwayat.
- Menu baru mengikuti sakelar HR. Belum ada sakelar terpisah. Lihat [status pekerjaan dan bukti uji](todo-jojo.md).

## Acuan dan pemisahan data

- [HRjj](https://github.com/Rizkywhaqiqi/HRjj) memberi acuan penempatan, kontrak,
  surat dan verifikasi oleh pengguna lain.
- [HREnter](https://github.com/Rizkywhaqiqi/hrenter) menjadi referensi keuangan.
  Koneksi MySQL lama tidak dipakai untuk menulis ke PostgreSQL.
- [JOJO Talent](https://github.com/Rizkywhaqiqi/jojotalent) memberi konteks
  rekrutmen. Akses kandidat publik harus tetap terpisah dari admin.
- [JOJO People](https://github.com/Rizkywhaqiqi/jojopeople) memisahkan pengajuan
  mandiri dari fungsi pengelolaan karyawan.
- [Operations Control Center](https://www.figma.com/design/j55BShBqjxCwXVoHhbaDbR/Untitled?node-id=2409-1384)
  menjadi acuan papan empat tahap. Tahap terakhir menandai tugas selesai.

Pengajuan administratif tersimpan di jojo_workspace_dev.work_item dan jejak
perubahan di jojo_workspace_dev.work_event. Persetujuan tugas tidak mengubah
tabel transaksi khusus tiap modul. Hindari nominal gaji atau data identitas di
kolom bebas. Hanya Owner dan HR dapat membaca papan lintas pengguna dalam
organisasinya. Akun lain melihat pengajuan sendiri sesuai modul perannya. Cakupan direktori tidak membuka papan tim. Peninjau harus berbeda dari penulis. Persetujuan keuangan
hanya untuk Owner. Draf yang dikembalikan bisa diperbaiki dan diajukan ulang.

## Pemeriksaan sebelum penggunaan internal

1. Uji login internal dengan dua akun berbeda di organisasi yang sama.
2. Pastikan penonaktifan HR menutup daftar karyawan dan tetap mengizinkan
   seleksi pada lowongan yang telah dipetakan bila Recruitment aktif.
3. Buat laporan dengan target 100 dan realisasi 75. Periksa capaian 75%.
4. Ajukan, kembalikan, perbaiki dan setujui menggunakan akun yang sesuai.
5. Matikan dan nyalakan Operations. Periksa bahwa riwayat tetap ada.
6. Pastikan akun organisasi lain tidak dapat melihat atau mengubah laporan.
7. Verifikasi izin outlet sebelum memperluas akses operasional ke manajer.
8. Verifikasi pemetaan dan rekonsiliasi sebelum memigrasikan data lama.
