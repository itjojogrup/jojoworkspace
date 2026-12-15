# JOJO Workspace · Tahapan implementasi
Pembaruan 15 Desember 2026. Fokus rilis pertama adalah aplikasi Cloudflare dan dua skema Neon yang sudah dipakai JOJO Group. Tanda centang berarti tersedia dengan cakupan yang disebutkan. Uji pemakaian oleh HR dicatat terpisah.

[Checklist pelaksanaan dan kriteria selesai](todo-jojo.md)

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

**Kondisi Neon pada 15 Desember 2026.** Workspace memiliki lima peran sistem dan satu akun internal aktif (Owner). Tabel `permissions`, `role_permissions` dan `workspace_role_grants` masih kosong. Pemeriksaan akses yang ada berjalan melalui kode dan fungsi database. Ada 44 jabatan aktif di `positions`. Jabatan digunakan untuk struktur kerja dan tidak otomatis memberikan hak aplikasi.

**Target yang perlu disetujui Owner dan HR.** Pertahankan lima peran yang ada. Evaluasi enam tambahan berikut melalui [tugas 2.10–2.19](todo-jojo.md#rbac-jojo). Kolom akses adalah rancangan untuk diuji.

| Peran | Status di Workspace | Usulan cakupan dan batas |
|---|---|---|
| Owner | Ada · `owner` | Organisasi sendiri, pengaturan modul dan persetujuan sesuai mandat. Dilarang menyetujui transaksi sendiri. |
| HR | Ada · `hr` | Data SDM sesuai penugasan. Izin terpisah untuk dokumen privat, gaji dan ekspor. |
| Manager Operasional | Ada · `operations_manager` | Target, laporan, kehadiran dan pelatihan di unit penugasan. |
| Manager Area | Ada · `area_manager` | Outlet di area penugasan, termasuk rekap dan peninjauan laporan. |
| Supervisor Outlet | Ada · `outlet_supervisor` | Tim, jadwal dan laporan outlet yang ditugaskan. |
| IT Administrator | Usulan | Administrasi teknis dan akun. Tanpa akses otomatis ke KTP, gaji atau pemberian izin kepada diri sendiri. |
| Finance | Usulan | Payroll dan data minimum yang diperlukan sesuai CV. Pisahkan penyusun dari penyetuju. |
| Recruiter | Usulan integrasi | Lowongan dan kandidat yang ditugaskan. Tanpa hak HR otomatis. |
| Trainer | Usulan | Program, peserta dan hasil evaluasi yang ditugaskan. |
| Employee | Usulan | Profil, pengajuan, absensi, pelatihan dan slip milik sendiri sesuai kebijakan. |
| Auditor | Usulan | Baca saja dalam cakupan dan masa penugasan. Ekspor memerlukan izin tersendiri. |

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
