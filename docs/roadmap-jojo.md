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

## Aturan setiap rilis
- Gunakan tabel domain untuk transaksi khusus. Petakan pengajuan lama di work_item sebelum beralih agar riwayat tidak hilang.
- Uji dengan data sintetis, verifikasi versi database, jalankan pemeriksaan izin, lalu cek deployment dan fungsi utama.
- Rekam hasil sebelum menandai selesai. Siapkan pemulihan aplikasi dan skema tanpa menghapus transaksi baru.
