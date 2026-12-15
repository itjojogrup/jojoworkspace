# JOJO Workspace · Tahapan implementasi
Pembaruan 15 Desember 2026. Fokus rilis pertama adalah aplikasi Cloudflare dan dua skema Neon yang sudah dipakai JOJO Group. Tanda centang berarti tersedia dengan cakupan yang disebutkan. Uji pemakaian oleh HR dicatat terpisah.

[Checklist pelaksanaan dan kriteria selesai](todo-jojo.md)

## 1. Data master dan integritas penempatan
- [x] Tampilkan enam kelompok master aktif untuk Owner, dengan pencarian nama dan relasi. Alasan keluar dikelola Owner.
- [x] Ubah nama dengan alasan, cek nama sebelumnya, batas organisasi dan catatan di hr_event.
- [x] Simpan outlet baru bersama CV aktif dari brand yang sama dalam satu transaksi.
- [x] Sediakan pintasan karyawan aktif di outlet nonaktif dan tanggal lahir yang perlu diperiksa.
- [ ] Tambahkan edit atribut, status aktif, arsip, pemulihan dan pemeriksaan dependensi sebelum perubahan status.
- [ ] Lengkapi area, jam operasional, pengecualian, konfigurasi shift dan kebutuhan staf outlet.
- [ ] Uji dengan akun HR dan Owner. Pastikan riwayat tetap dapat dibaca ketika referensi dinonaktifkan.

## Urutan pengerjaan berikutnya

| Tahap | Cakupan | Kriteria lulus |
| --- | --- | --- |
| 2 | Pengguna, peran, cakupan brand dan area, persetujuan, audit | Uji izin di UI dan API, termasuk akses lintas organisasi, penolakan persetujuan sendiri dan modul nonaktif. |
| 3 | Profil, verifikasi, penempatan, mutasi, kontrak, surat, SP dan keluar | Jejak mutasi tersedia. Dokumen privat dibatasi, nomor surat unik, perubahan status tidak menghapus riwayat. HR memutuskan setiap anomali memakai sumber yang sah. |
| 4 | Rekrutmen, wawancara, penawaran, kandidat cadangan dan onboarding | Satu penawaran diterima menghasilkan tepat satu karyawan setelah verifikasi. Pengulangan aman dan akses pelamar terisolasi. |
| 5 | Shift, roster, kehadiran, koreksi, cuti dan lembur | Uji jadwal lintas tengah malam, izin disetujui, saldo cuti dan rekap per periode. |
| 6 | Struktur gaji, perubahan, payroll, persetujuan dan slip | Cocokkan perhitungan dengan contoh yang disetujui keuangan. Periode terkunci dan slip hanya bisa diakses pihak berhak. |
| 7 | Rencana, target, laporan harian, KPI dan tindak lanjut | Target terurai sampai outlet dan realisasi bisa ditelusuri dari rekap ke laporan sumber. |
| 8 | Pelatihan, kompetensi, materi, ujian, evaluasi dan sertifikat | Kesenjangan kinerja terhubung ke program dan hasil belajar. |
| 9 | Aset, checklist, layanan mandiri dan notifikasi | Penanggung jawab, status dan jejak perubahan dapat diperiksa. Pengguna hanya melihat data sesuai izin. |
| 10 | Dashboard, laporan, ekspor dan pengujian penerimaan | Angka cocok dengan tabel sumber. Lulus uji perangkat, hak akses, modul aktif/nonaktif, beban, pemulihan dan persetujuan pemilik proses. |

## Aturan setiap rilis
- Gunakan tabel domain untuk transaksi khusus. Petakan pengajuan lama di work_item sebelum beralih agar riwayat tidak hilang.
- Uji dengan data sintetis, verifikasi versi database, jalankan pemeriksaan izin, lalu cek deployment dan fungsi utama.
- Rekam hasil sebelum menandai selesai. Siapkan pemulihan aplikasi dan skema tanpa menghapus transaksi baru.
