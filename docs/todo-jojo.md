# JOJO Workspace · Checklist menuju penggunaan operasional

Disusun 15 Desember 2026 untuk [roadmap JOJO](roadmap-jojo.md). Cakupan utama adalah aplikasi Cloudflare, portal kandidat dan dua skema Neon yang sudah dipakai. Status awal mengacu pada [versi aplikasi yang diperiksa](https://github.com/itjojogrup/jojoworkspace/commit/befe89beb525b06e94f83df8e228a4055005e9b2).

**Mulai dari 1.1, 1.2 dan 1.3.** HR bisa mengerjakan 1.4 dan 1.5 secara paralel. Jangan menebak tanggal atau memindahkan karyawan otomatis. Dashboard ringkas menyusul setelah data dasar konsisten. Dashboard lintas modul ditutup pada tahap 10.

**Cara memakai daftar ini.** Centang hanya cakupan yang tertulis. Untuk setiap butir yang ditutup, tambahkan tanggal, penanggung jawab, tautan perubahan dan bukti uji tanpa data pribadi. Catat hambatan dan siapa yang perlu memutuskan. Peran di bawah adalah usulan penanggung jawab bisnis. Tim pengembang menangani kode, migrasi, pengujian dan rilis bersama mereka.

## Dasar yang sudah tersedia

- [x] B01 · Login, aktivasi dan pemeriksaan sesi tersedia. Uji otomatis pada aplikasi login lulus.
- [x] B02 · Owner dapat mengatur modul. Delapan modul aktif di JOJO Group saat pemeriksaan.
- [x] B03 · Sidebar Owner menampilkan 11 menu, pencarian, grup yang dapat dilipat dan navigasi HP. Uji simulasi pada enam ukuran layar.
- [x] B04 · Data karyawan menyediakan papan, tabel, ringkasan, pencarian dan filter.
- [x] B05 · Enam kategori Data Master tersedia bagi Owner dengan pencarian, koreksi nama dan pencatatan alasan.
- [x] B06 · Outlet baru terhubung ke CV dari brand yang sesuai. Validasi pasangan salah diuji di PostgreSQL simulasi.
- [x] B07 · Pintasan untuk memeriksa outlet nonaktif dan anomali tanggal tersedia.
- [x] B08 · Form KTP dan CV mendukung tautan eksternal serta unggahan terenkripsi. Uji otomatis dokumen lulus.
- [x] B09 · Draf lowongan, papan seleksi, perubahan tahap dan titik masuk impor kandidat tersedia.
- [x] B10 · Alur umum draf, tinjauan, persetujuan dan penyelesaian tersedia melalui `work_item` dan `work_event`.

## 1. Data master dan kualitas data

**HR dan Owner.** Tahap ini mendahului perubahan riwayat dan laporan karyawan.

- [ ] 1.1 · Catat atribut wajib, yang bisa diubah, batas akses dan dependensi untuk brand, perusahaan/CV, outlet, divisi, jabatan dan alasan keluar.
- [ ] 1.2 · Lengkapi edit atribut keenam kategori. Uji data ganda, alasan perubahan, perubahan bersamaan dan penolakan lintas organisasi.
- [ ] 1.3 · Tampilkan dampak sebelum menonaktifkan data. Blokir referensi aktif yang belum dialihkan. Uji arsip, pemulihan dan pembacaan riwayat lama.
- [ ] 1.4 · HR meninjau setiap karyawan aktif di outlet nonaktif. Rekam outlet yang benar atau keputusan lain beserta sumber dan tanggal berlaku.
- [ ] 1.5 · HR memeriksa tanggal lahir terhadap tanggal masuk memakai sumber sah. Catat keputusan dan jalankan ulang pemeriksaan.
- [ ] 1.6 · Kelola area, pemetaan outlet, perusahaan, zona waktu dan pengecualian jam buka.
- [ ] 1.7 · Kelola jam operasi, kebutuhan staf dan konfigurasi shift per outlet.
- [ ] 1.8 · Rekonsiliasi hasil impor dengan data HR. Pisahkan duplikat dan baris belum lengkap serta uji impor ulang tanpa menggandakan data.
- [ ] 1.9 · Uji tambah, edit, nonaktifkan dan pulihkan bersama HR dan Owner. Semua anomali harus punya keputusan atau penanggung jawab tindak lanjut.

## 2. Akses, dashboard awal dan persetujuan

**Owner dan administrator.** Tentukan matriks akses sebelum memperluas penggunaan ke outlet.

- [ ] 2.1 · Kelola undangan, aktivasi, pemulihan akun, penonaktifan dan pencabutan sesi. Hubungkan akun dengan karyawan yang benar.
- [ ] 2.2 · Tetapkan hak Owner, HR, Manajer Operasional, Manajer Area, Supervisor Outlet dan karyawan. Pisahkan hak keuangan, dokumen privat serta ekspor.
- [ ] 2.3 · Terapkan batas organisasi, brand, area dan outlet pada menu, API, pencarian, unduhan dan laporan. Uji permintaan langsung dengan akses terbatas.
- [ ] 2.4 · Tampilkan dashboard awal per peran dengan jumlah karyawan, kasus perlu ditinjau dan tautan ke daftar terfilter. Cocokkan angka dengan sumber.
- [ ] 2.5 · Buat pusat persetujuan dengan antrean, versi alur, delegasi terbatas waktu, pengembalian, penolakan dan alasan. Cegah persetujuan sendiri.
- [ ] 2.6 · Tampilkan audit perubahan dan akses dokumen bagi pihak berhak. Sembunyikan nilai sensitif dari log.
- [ ] 2.7 · Uji semua modul aktif dan nonaktif, termasuk HR mati saat rekrutmen aktif. Data lama tetap utuh dan API mengikuti hak akses.
- [ ] 2.8 · Petakan pengajuan umum ke tabel khusus tiap modul. Uji migrasi ulang, rekonsiliasi jumlah, pemulihan dan pelestarian jejak persetujuan sebelum setiap peralihan.

## 3. Siklus kerja karyawan

**HR.** Gunakan hasil tahap 1 dan 2.

- [ ] 3.1 · Cocokkan kolom profil dengan formulir dan hak baca/tulis. Uji simpan data belum lengkap, verifikasi oleh petugas lain dan tindak lanjut per kolom.
- [ ] 3.2 · Uji tautan Drive lama dan unggahan R2 lintas akun dengan dokumen sintetis. Pastikan Neon hanya menyimpan referensi, unduhan dibatasi dan berkas gagal unggah ditangani.
- [ ] 3.3 · Tampilkan histori penempatan dan mutasi dengan asal, tujuan, jabatan, tanggal efektif, alasan dan aktor. Cegah periode bertumpuk.
- [ ] 3.4 · Kelola tipe, pembuatan, perpanjangan, keputusan dan pengingat kedaluwarsa kontrak melalui tabel kontrak.
- [ ] 3.5 · Kelola template, kop CV, nomor surat unik, persetujuan, penerbitan serta pratinjau PDF tanpa menyimpan hasil pratinjau.
- [ ] 3.6 · Catat teguran dan SP dengan bukti, pembatasan akses, persetujuan dan masa berlaku.
- [ ] 3.7 · Proses keluar, alasan, kelayakan bekerja kembali, penghentian akses dan serah terima. Pastikan riwayat tetap terbaca.

## 4. JOJO Career dan rekrutmen internal

**Perekrut dan HR.** Memerlukan master penempatan dan izin perekrut.

- [ ] 4.1 · Pisahkan sesi portal kandidat dan admin. Uji registrasi, pemulihan, profil, unggah dokumen dan isolasi data antar kandidat.
- [ ] 4.2 · Kelola kebutuhan, kuota, publikasi, penutupan lowongan dan lamaran ganda.
- [ ] 4.3 · Tambahkan jadwal wawancara, penilai, hasil, alasan penolakan, notifikasi dan talent pool.
- [ ] 4.4 · Hubungkan persetujuan penawaran, revisi, penerimaan, penolakan dan kedaluwarsa.
- [ ] 4.5 · Uji tawaran diterima hingga verifikasi dokumen, transfer dan pembuatan karyawan. Pengulangan harus menghasilkan tepat satu karyawan dengan tautan asal yang valid.

## 5. Kehadiran, cuti dan lembur

**HR dan Supervisor Outlet.** Gunakan kebijakan outlet dan penempatan efektif.

- [ ] 5.1 · Buat kalender hari libur, pola kerja, roster, pergantian shift dan pemeriksaan konflik.
- [ ] 5.2 · Catat masuk dan pulang dari perangkat terdaftar. Tangani koneksi terputus, data ganda dan pergantian hari.
- [ ] 5.3 · Putuskan kelayakan absensi wajah bersama pemilik proses. Dokumentasikan privasi, retensi dan metode alternatif sebelum mengaktifkannya.
- [ ] 5.4 · Kelola keterlambatan, ketidakhadiran, koreksi dan bukti persetujuan tanpa menimpa kejadian asli.
- [ ] 5.5 · Kelola jenis izin, hak cuti, saldo, pembatalan dan permohonan bertumpuk. Uji mutasi saldo satu kali.
- [ ] 5.6 · Verifikasi lembur dan kunci rekap periode. Cocokkan shift malam, libur dan koreksi dengan contoh HR.

## 6. Keuangan dan payroll

**Keuangan dan Owner.** Perhitungan menyusul setelah data periode dan hak akses disetujui.

- [ ] 6.1 · Tentukan grade, rentang, komponen, kebijakan kompensasi dan perubahan gaji bertanggal efektif.
- [ ] 6.2 · Pilih sumber manual, impor atau integrasi kehadiran. Cegah komponen dan lembur terhitung dua kali.
- [ ] 6.3 · Implementasikan perhitungan periode, prorata, tunjangan, potongan, BPJS dan pajak sesuai aturan yang diverifikasi tim keuangan.
- [ ] 6.4 · Uji simulasi satu periode terhadap contoh yang disetujui keuangan. Jelaskan seluruh selisih sebelum penguncian.
- [ ] 6.5 · Terapkan persetujuan terpisah, penguncian, koreksi terkontrol dan audit perubahan periode.
- [ ] 6.6 · Terbitkan slip privat dan rekap terbatas. Uji akses ke slip sendiri serta penolakan akses ke slip orang lain.

## 7. Target, laporan harian dan kinerja

**Owner, HR dan manajer operasional.**

- [ ] 7.1 · Tetapkan satuan, definisi metrik dan rencana kerja. Tentukan pembuat target serta jalur persetujuan.
- [ ] 7.2 · Alokasikan target bulanan, mingguan dan harian ke area dan outlet. Cocokkan jumlah dengan target induk.
- [ ] 7.3 · Supervisor mengirim laporan harian. Manajer Area memeriksa bukti, meminta koreksi dan merekap realisasi.
- [ ] 7.4 · Hubungkan KPI, bobot, level, aturan kehadiran dan versi scorecard ke evaluasi staf.
- [ ] 7.5 · Uji target 100, realisasi 75, hasil 75%. Tangani target nol, data kosong dan pembetulan setelah tinjauan.
- [ ] 7.6 · Buat tindak lanjut untuk target tidak tercapai. Catat pembinaan, kebutuhan pelatihan dan keputusan HR sebelum SP.

## 8. Pelatihan dan pembelajaran

**HR dan penanggung jawab pelatihan.**

- [ ] 8.1 · Petakan kompetensi per jabatan, kebutuhan dari evaluasi dan rencana pengembangan.
- [ ] 8.2 · Kelola program, materi, versi, persetujuan rilis, peserta dan jadwal per outlet.
- [ ] 8.3 · Catat kehadiran sesi, soal, nilai, batas kelulusan dan izin ujian ulang.
- [ ] 8.4 · Terbitkan sertifikat hanya untuk peserta lulus. Hubungkan evaluasi pascapelatihan dengan kinerja berikutnya.

## 9. Aset, checklist dan layanan mandiri

**Supervisor, HR dan karyawan.**

- [ ] 9.1 · Kelola inventaris, penanggung jawab, serah terima, perpindahan, kerusakan dan pengembalian saat keluar.
- [ ] 9.2 · Buat checklist outlet per jadwal dengan bukti, tugas terlambat dan riwayat penyelesaian.
- [ ] 9.3 · Sediakan profil pribadi, pengajuan perubahan, cuti, surat, riwayat status dan akses slip sesuai modul aktif.
- [ ] 9.4 · Terbitkan pengumuman dan notifikasi sesuai cakupan pengguna. Uji baca, pengiriman ulang tanpa duplikasi dan tautan tujuan.

## 10. Laporan, penerimaan dan peluncuran

**Owner, pemilik proses dan tim teknis.** Tutup tahap ini setelah modul wajib lulus uji bisnis.

- [ ] 10.1 · Lengkapi dashboard per peran dan widget HR yang dapat disusun ulang. Simpan preferensi dan sembunyikan modul nonaktif.
- [ ] 10.2 · Cocokkan laporan HR, rekrutmen, kehadiran, payroll dan operasional dengan sumber per periode. Uji ekspor dan penyamaran kolom privat.
- [ ] 10.3 · Latih migrasi data lama, bandingkan jumlah dan relasi, selesaikan duplikat dan tetapkan waktu penghentian input ganda.
- [ ] 10.4 · Jalankan skenario lintas modul dari kandidat diterima sampai keluar, serta dari target sampai pelatihan. Uji transaksi bersamaan dan kegagalan parsial.
- [ ] 10.5 · Uji Safari dan Chrome di HP serta desktop, navigasi keyboard, koneksi lambat dan volume saat jam sibuk. Catat ambang penerimaan dan hasil.
- [ ] 10.6 · Tinjau izin, sesi, penyimpanan rahasia, rotasi kunci, akses file lama dan retensi. Tutup seluruh temuan kritis.
- [ ] 10.7 · Uji pemulihan Neon dan dokumen R2 di lingkungan terpisah. Catat waktu pulih, integritas tautan dan cara kembali ke versi sebelumnya.
- [ ] 10.8 · Siapkan pemantauan kesalahan, biaya, kapasitas, kontak insiden dan panduan kerja per peran.
- [ ] 10.9 · Jalankan uji penerimaan pengguna di outlet percontohan. Catat masalah, perbaiki, uji ulang dan minta persetujuan tiap pemilik proses.
- [ ] 10.10 · Rilis bertahap per outlet. Verifikasi login, transaksi utama, laporan dan dukungan setelah rilis sebelum memperluas cakupan.

**Kriteria selesai.** Seluruh butir wajib memiliki bukti lulus, keputusan fitur opsional terdokumentasi, data sudah direkonsiliasi, pemulihan teruji dan penanggung jawab menerima hasil. Jumlah centang tidak mengukur persentase waktu pengerjaan.
