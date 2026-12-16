# JOJO Workspace · Tahapan implementasi
Pembaruan 16 Desember 2026. Fokus rilis pertama adalah aplikasi Cloudflare dan dua skema Neon yang sudah dipakai JOJO Group. Tanda centang berarti tersedia dengan cakupan yang disebutkan. Uji pemakaian oleh HR dicatat terpisah.

[Checklist pelaksanaan dan kriteria selesai](todo-jojo.md)

## Posisi 16 Desember 2026

**Penggunaan terbatas.** Tahap 0 belum lulus. Pengerjaan paralel sudah mencapai tahap 1, 2 dan sebagian tahap 9. Urutan prioritas dan bukti ada di [checklist](todo-jojo.md). Delapan modul aktif menyediakan 18 pilihan menu untuk Owner. Struktur organisasi, inventaris dan checklist karyawan mengikuti sakelar HR.

| Sudah tersedia di Workspace | Masih perlu dituntaskan |
|---|---|
| Struktur organisasi, area, pemetaan outlet, tautan akun dan atasan langsung | Pengisian data oleh Owner dan HR, jam buka, shift, persetujuan berjenjang |
| Direktori tim sesuai cakupan dan pintasan dua filter kualitas data | Pembatasan laporan dan ekspor, uji pengguna lintas outlet |
| Inventaris per CV dan pencatatan penanggung jawab | Bukti serah terima, kerusakan, rekonsiliasi saat keluar |
| Checklist onboarding dan offboarding per orang | Checklist operasional per outlet, penjadwalan, bukti dan tindak lanjut |

## 0. Keamanan, pencadangan dan pemulihan · P0

**Status 15 Desember 2026.** Pemeriksaan kode, konfigurasi dan tes otomatis menemukan kontrol sesi, pembatasan percobaan login, enkripsi input sensitif dan dokumen R2, serta pencatatan sebagian perubahan. Saat pemeriksaan hanya satu akun internal aktif. Alur persetujuan dua orang belum teruji oleh pengguna. Penggunaan tetap terbatas selama verifikasi.

**Kerjakan lebih dulu** dengan Owner, administrator dan tim teknis. Rincian dan bukti yang diperlukan ada di [tahap 0](todo-jojo.md#tahap-0).

- Lindungi akun penting dengan MFA, uji pencabutan sesi dan siapkan dua akun terpisah untuk menguji persetujuan.
- Verifikasi izin minimum Neon, pembatasan akses per organisasi dan outlet, WAF Cloudflare, batas permintaan dan audit dokumen.
- Uji pemulihan Neon, dokumen R2 dan kunci secara terisolasi. Tetapkan batas kehilangan data dan waktu pemulihan yang diterima bisnis.
- Siapkan pemantauan, respons insiden, pemeriksaan unggahan dan kebijakan privasi. Gunakan OWASP ASVS Level 2 sebagai target pemeriksaan.

**Syarat memperluas akses** adalah bukti lulus kontrol P0 tahap 0 dan pengujian hak akses tahap 2 untuk peran terkait. HR dapat meninjau kualitas data secara paralel dalam batas akses yang ada.

## 1. Data master dan integritas penempatan
- [x] Tampilkan enam kelompok master aktif untuk Owner, dengan pencarian nama dan relasi. Alasan keluar dikelola Owner.
- [x] Ubah nama dengan alasan, cek nama sebelumnya, batas organisasi dan catatan di hr_event.
- [x] Simpan outlet baru bersama CV aktif dari brand yang sama dalam satu transaksi.
- [x] Sediakan pintasan karyawan aktif di outlet nonaktif dan tanggal lahir yang perlu diperiksa.
- [ ] Tambahkan edit atribut, status aktif, arsip, pemulihan dan pemeriksaan dependensi sebelum perubahan status.
- [ ] Lengkapi area, jam operasional, pengecualian, konfigurasi shift dan kebutuhan staf outlet.
- [ ] Uji dengan akun HR dan Owner. Pastikan riwayat tetap dapat dibaca ketika referensi dinonaktifkan.

## Urutan pengerjaan berikutnya

P0 mencakup tahap 0–3 dan verifikasi akhir tahap 11. P1 mencakup tahap 4–7. P2 mencakup tahap 8–10. Prioritas menentukan urutan kerja. Kontrol keamanan yang relevan tetap diuji pada setiap rilis.

| Tahap | Cakupan | Kriteria lulus |
| --- | --- | --- |
| 2 | Pengguna, dashboard awal, hak per tindakan, cakupan brand dan area, persetujuan bertingkat, audit | Uji izin di UI dan API, termasuk akses lintas organisasi, penolakan persetujuan sendiri dan modul nonaktif. |
| 3 | Pusat pemantauan karyawan, profil, verifikasi, penempatan, mutasi, kontrak, surat, SP dan keluar | Jejak mutasi tersedia. Dokumen privat dibatasi, nomor surat unik, perubahan status tidak menghapus riwayat. HR memutuskan setiap anomali memakai sumber yang sah. |
| 4 | Perencanaan kebutuhan staf, rekrutmen, wawancara, penawaran, kandidat cadangan dan onboarding | Kekurangan staf bisa ditindaklanjuti dengan mutasi atau permintaan lowongan. Satu penawaran diterima menghasilkan tepat satu karyawan setelah verifikasi. Pengulangan aman dan akses pelamar terisolasi. |
| 5 | Shift, roster, kehadiran, koreksi, cuti dan lembur | Uji jadwal lintas tengah malam, izin disetujui, saldo cuti dan rekap per periode. |
| 6 | Struktur gaji, perubahan, payroll, persetujuan dan slip | Cocokkan perhitungan dengan contoh yang disetujui keuangan. Periode terkunci dan slip hanya bisa diakses pihak berhak. |
| 7 | Rencana, target, laporan harian, KPI dan tindak lanjut | Target terurai sampai outlet dan realisasi bisa ditelusuri dari rekap ke laporan sumber. |
| 8 | Pelatihan, kompetensi, materi, ujian, sertifikat, karier dan suksesi | Kesenjangan kinerja terhubung ke program dan hasil belajar. |
| 9 | Aset, checklist, layanan manajer dan karyawan, survei dan notifikasi | Penanggung jawab, status dan jejak perubahan dapat diperiksa. Pengguna hanya melihat data sesuai izin. |
| 10 | Dashboard Owner, analitik HR, laporan dan ekspor | Angka cocok dengan sumber. Akses mengikuti peran dan cakupan outlet. |
| 11 | Audit independen, uji beban, pemulihan, penerimaan pengguna dan peluncuran | Temuan kritis ditutup dan diuji ulang. Pemilik proses menyetujui hasil sebelum perluasan ke outlet lain. |

[Checklist tahap 11](todo-jojo.md#tahap-11) mempertahankan nomor 10.3–10.10 agar referensi lama tetap berlaku. Akuntansi umum, pembelian, stok bahan baku dan penjualan merupakan calon lingkup ERP terpisah.

<a id="akses-jojo"></a>

## Tahap 2 · Peran dan hak akses (P0)

**Akses aktual pada 16 Desember 2026.** Dua belas peran tersedia, satu akun Owner aktif. Belum ada penugasan wilayah di produksi. Jabatan karyawan tidak memberi hak aplikasi. Menu disaring di aplikasi dan permintaan diperiksa kembali oleh fungsi Neon `web_call`. Pengaturan hak akses membatasi tindakan dasar melalui `workspace_role_blocks`. Cakupan baru melalui `workspace_role_grants` hanya berlaku pada direktori tim. Katalog izin lintas modul dan pengujian penerimaan masih terbuka.

| Peran | Yang dapat digunakan saat modul aktif | Batas |
|---|---|---|
| Owner | Organisasi, pengguna, pengaturan, penempatan, aset, checklist dan persetujuan | Tidak menyetujui pengajuan sendiri |
| HR | SDM dan direktori organisasi, pengajuan, peninjauan nonkeuangan, rekrutmen sesuai penugasan | Tidak mengatur wilayah atau membuka inventaris dan checklist baru |
| Manager Operasional | Direktori sesuai brand, CV, area atau outlet | Pengajuan operasional milik sendiri |
| Manager Area | Direktori area atau outlet yang ditugaskan | Pengajuan operasional milik sendiri |
| Supervisor Outlet | Direktori outlet yang ditugaskan | Pengajuan operasional milik sendiri |
| Finance | Persiapan dan verifikasi payroll milik sendiri | Tidak membayar gaji |
| Payroll | Persiapan periode dan perubahan gaji milik sendiri | Tidak menghitung atau menerbitkan slip |
| Recruiter | Rekrutmen dengan profil aktif yang ditautkan Owner | Tanpa direktori karyawan |
| Training | Rencana dan evaluasi pelatihan milik sendiri | Tanpa penerbitan sertifikat |
| Auditor | Log organisasi dengan nama pelaku dan catatan disembunyikan | Tanpa ekspor atau hak pengelolaan |
| IT Administrator | Status modul dan layanan mandiri | Tidak otomatis mendapat hak Owner |
| Staff/Karyawan | Cuti dan surat pribadi | Belum ada saldo cuti atau slip |

Semua peran dapat mengajukan permohonan pribadi bila layanan mandiri aktif dan pengajuan tidak dibatasi. Tiga peran operasional dapat mengajukan laporan, kinerja serta absensi sendiri. Tanpa penugasan, direktori manajer dan supervisor kosong. Penonaktifan atau perubahan peran mencabut cakupan lama.

Di `jojo_recruitment_dev.recruiters`, nilai yang diizinkan adalah `ADMIN` dan `RECRUITER`. Ada satu perekrut aktif saat pemeriksaan. Verifikasi pemetaan melalui `hr_recruiter`. Jangan menyamakan ADMIN rekrutmen dengan Owner Workspace.

**Aturan penerimaan.** Setiap permintaan harus cocok dengan organisasi, modul aktif, tindakan dan cakupan dari penugasan yang sama. Tolak bila tidak ada izin yang cocok. Satu akun boleh merangkap HR dan Recruiter. Uji agar izin dari satu peran tidak meluas ke cakupan peran lain dan larangan menyetujui transaksi sendiri tetap berlaku.

<a id="dokumen-jojo"></a>

## Tahap 3 · Penyimpanan hemat dan cetak ulang surat (P0)

**Target desain.** KTP dan CV sudah mendukung tautan eksternal serta unggahan terenkripsi. Penomoran, penyimpanan data final, pencegahan duplikasi dan penghapusan sesuai retensi perlu diuji melalui [checklist dokumen](todo-jojo.md#dokumen-jojo).

| Jenis | Yang disimpan | Saat pengguna membuka atau mengganti |
|---|---|---|
| Foto profil, KTP dan CV | Referensi privat di Neon. Berkas baru terenkripsi di R2 akun Rizky. Tautan Drive lama tetap dibatasi. | Cek izin. Gunakan versi aktif. Unggahan berbeda mendapat kunci baru tanpa menimpa berkas lama. |
| Template, logo dan kop perusahaan | Satu aset per versi dengan identitas tetap. | Pakai kembali versi yang tercatat saat surat diterbitkan. |
| Surat biasa, termasuk surat keterangan dan SP | Nomor, data final, persetujuan dan versi template di Neon. | Buat PDF saat pratinjau, unduh atau cetak. Cetak ulang memakai data penerbitan dan nomor yang sama. |
| Kontrak atau surat bertanda tangan, termasuk hasil pindai | Simpan berkas final asli terenkripsi, referensi dan bukti integritas. | Unduh berkas asli setelah otorisasi. Pertahankan riwayat revisi. |
| Slip gaji dan laporan | Data periode terkunci untuk slip. Catat parameter dan waktu acuan laporan. | Buat PDF atau Excel sesuai permintaan dan izin. Hindari salinan ekspor permanen. |

**Kriteria lulus.** Cetak ulang setelah mutasi dan perubahan kop menghasilkan isi surat yang sama. Pengulangan unggah identik dalam cakupan yang sama tidak menambah objek. Berkas asli tetap bisa dipulihkan. Pantau pemakaian seluruh akun R2 terhadap [kuota Standard](https://developers.cloudflare.com/r2/pricing/) dan anggaran yang disetujui. Biaya aktual bergantung pada penyimpanan serta operasi baca dan tulis.

## Aturan setiap rilis
- Gunakan tabel domain untuk transaksi khusus. Petakan pengajuan lama di work_item sebelum beralih agar riwayat tidak hilang.
- Uji dengan data sintetis, verifikasi versi database, jalankan pemeriksaan izin, lalu cek deployment dan fungsi utama.
- Rekam hasil sebelum menandai selesai. Siapkan pemulihan aplikasi dan skema tanpa menghapus transaksi baru.
