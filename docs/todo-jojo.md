# JOJO Workspace · Checklist menuju penggunaan operasional

Diperbarui 16 Desember 2026 untuk [roadmap JOJO](roadmap-jojo.md). Cakupan utama adalah aplikasi Cloudflare, portal kandidat dan dua skema Neon yang sudah dipakai. Status awal mengacu pada [versi aplikasi yang diperiksa](https://github.com/itjojogrup/jojoworkspace/commit/befe89beb525b06e94f83df8e228a4055005e9b2).

**Mulai dari 0.1–0.3 untuk melindungi akun dan 0.6–0.7 untuk memastikan data bisa dipulihkan.** HR dapat menjalankan 1.4 dan 1.5 secara paralel tanpa menebak data atau memindahkan orang secara otomatis. Tuntaskan P0 untuk peran terkait sebelum memperluas akses. Dashboard ringkas menyusul setelah data dasar konsisten.

**Cara memakai daftar ini.** Centang hanya cakupan yang tertulis. Untuk setiap butir yang ditutup, tambahkan tanggal, penanggung jawab, tautan perubahan dan bukti uji tanpa data pribadi. Catat hambatan dan siapa yang perlu memutuskan. Peran di bawah adalah usulan penanggung jawab bisnis. Tim pengembang menangani kode, migrasi, pengujian dan rilis bersama mereka.

## Posisi saat ini · 16 Desember 2026

**Tahap 0 masih terbuka.** Dari 110 butir bernomor 0.1–11.x, 6 sudah dicentang dan 104 masih terbuka, termasuk pekerjaan parsial. Daftar B merangkum kemampuan yang tersedia secara terpisah. Jumlah butir tidak mengukur persentase kesiapan sistem.

| Urutan | Tindakan berikutnya | Penanggung jawab | Bukti selesai |
|---|---|---|---|
| 1 | 0.1, 0.4–0.8 · MFA, hak minimum, pembatasan trafik, pemulihan Neon/R2, log dokumen | IT dan Owner | Hasil uji terisolasi dan prosedur pemulihan |
| 2 | 1.4–1.5 · Tinjau 10 penempatan pada outlet nonaktif dan 8 tanggal lahir yang sama dengan atau setelah tanggal masuk | HR | Keputusan per kasus dengan sumber sah. Kedua kelompok bisa bertumpang tindih |
| 3 | 1.6 dan 2.1 · Isi area dan atasan, tautkan akun yang telah diverifikasi | Owner dan HR | Daftar area resmi, 39 outlet aktif dipetakan atau diberi alasan pengecualian |
| 4 | 2.3, 2.14, 2.19 · Uji dua area, pencabutan dan penolakan akses sebelum memperluas pemakaian | IT dan Owner | Bukti uji tiap peran termasuk unduhan dan laporan |
| 5 | 2.5, 2.8–2.9 · Pusat persetujuan serta migrasi pengajuan umum ke transaksi khusus | Pengembang dan HR | Uji dua pengguna, delegasi, jejak keputusan dan rekonsiliasi |
| 6 | 3–11 · Siklus karyawan, rekrutmen, absensi, payroll, target, KPI, training, layanan mandiri, analitik dan penerimaan | Pemilik modul | Ikuti kriteria setiap tahap di bawah |

### Rilis 16 Desember · bukti teknis

[Implementasi struktur, aset dan checklist](https://github.com/itjojogrup/jojoworkspace/commit/97bd4868ce6699cb7606ce5a16177294a22435d8) · [Rekonsiliasi direktori dan filter](https://github.com/itjojogrup/jojoworkspace/commit/226330ad5ba50c86831a79ab4dd30cdf3715d996) · [Pengujian database](../apps/login-pilot/administration.test.mjs)

- Neon memuat 413 karyawan aktif. Sebanyak 403 sesuai penempatan outlet aktif. Sepuluh lainnya tetap tersimpan dan dapat ditinjau di Data karyawan. Belum ada pemetaan area, atasan, tautan akun atau pemberian cakupan baru pada saat audit.
- Versi fungsi Neon `11e0edd02850ca56db03d78aa9c2f956`. Permintaan tanpa sesi valid ke empat operasi baru menghasilkan nol baris. Cloudflare Worker `ea62f6e2-bdd1-49be-95f4-60b74da66cb8` menerima 100% trafik.
- Pengembang menguji data sintetis dengan PGlite dan Chromium pada lebar 320, 390, 768 dan 1440 piksel. Uji mencakup pembatasan organisasi, perpindahan outlet, pencabutan akses, penolakan atasan melingkar, penyerahan dan pengembalian aset, serta penyelesaian dan pembukaan kembali checklist. Versi baru belum diuji memakai akun bisnis nyata.
- Untuk instalasi baru dengan skema Workspace lengkap, jalankan [team-schema.sql](../apps/login-pilot/team-schema.sql) sebelum menerapkan ulang gateway. Tabel `hr_area` memetakan area ke organisasi. Jangan menjalankan fixture uji pada produksi.

## Dasar yang sudah tersedia

- [x] B01 · Login, aktivasi dan pemeriksaan sesi tersedia. Uji otomatis pada aplikasi login lulus.
- [x] B02 · Owner dapat mengatur modul. Delapan modul aktif di JOJO Group saat pemeriksaan.
- [x] B03 · Sidebar Owner memuat 18 pilihan saat delapan modul aktif. Pencarian, grup yang dapat dilipat dan navigasi HP tersedia. Tiga menu baru diuji pada empat lebar layar.
- [x] B04 · Data karyawan menyediakan papan, tabel, ringkasan, pencarian dan filter.
- [x] B05 · Enam kategori Data Master tersedia bagi Owner dengan pencarian, koreksi nama dan pencatatan alasan.
- [x] B06 · Outlet baru terhubung ke CV dari brand yang sesuai. Validasi pasangan salah diuji di PostgreSQL simulasi.
- [x] B07 · Pintasan untuk memeriksa outlet nonaktif dan anomali tanggal tersedia.
- [x] B08 · Form KTP dan CV mendukung tautan eksternal serta unggahan terenkripsi. Uji otomatis dokumen lulus.
- [x] B09 · Draf lowongan, papan seleksi, perubahan tahap dan titik masuk impor kandidat tersedia.
- [x] B10 · Alur umum draf, tinjauan, persetujuan dan penyelesaian tersedia melalui `work_item` dan `work_event`.
- [x] B11 · Pengguna, Peran, Hak akses dan Log audit. Undangan, edit nama, pembatasan tindakan, pencabutan sesi dan penugasan perekrut tersedia.
- [x] B12 · Kartu detail karyawan, akun, data master, kandidat dan pengajuan. Draf pribadi dapat diarsipkan dan dipulihkan.
- [x] B13 · Owner dapat membuat, mengubah nama, mengarsipkan dan memulihkan area, memetakan outlet, mengatur atasan dan menautkan akun dengan karyawan.
- [x] B14 · Direktori tim menurut brand, CV, area atau outlet sesuai peran. Owner dan HR mendapat pintasan untuk meninjau penempatan dan tanggal lahir.
- [x] B15 · Owner dapat menambah, mengedit, menyerahkan, menerima kembali, mencatat perawatan, mengarsipkan dan memulihkan aset per CV.
- [x] B16 · Owner dapat menambah, mengedit, menandai selesai, membuka kembali, mengarsipkan dan memulihkan checklist onboarding atau offboarding per karyawan.

<a id="tahap-0"></a>

## 0. Keamanan dan pemulihan

**Owner, administrator dan tim teknis.** Status terbuka berarti perlu implementasi atau bukti verifikasi. Gunakan lingkungan terisolasi dan data sintetis untuk pengujian. Jangan mencantumkan kunci, tautan dokumen privat atau identitas karyawan dalam bukti.

- [ ] 0.1 · P0 · Wajibkan MFA untuk Owner, HR, administrator dan keuangan. Utamakan passkey atau kunci keamanan. Uji kehilangan perangkat dan pemulihan akun.
- [x] 0.2 · P0 · Siapkan dua identitas uji terpisah dengan izin minimum. Pastikan pembuat tidak dapat menyetujui transaksi sendiri dan peninjau yang sah dapat memutuskan.
- [x] 0.3 · P0 · Uji kedaluwarsa, logout semua perangkat dan pencabutan sesi setelah akun dinonaktifkan atau perannya berubah. Hubungkan bukti ke 2.1–2.3.

**Bukti 0.2–0.3 · 15 Desember 2026 · Tim pengembang (Codex)**  
[Perubahan](https://github.com/itjojogrup/jojoworkspace/commit/961ead65e57b1cf794b5040f4e29725996a2f9dc) · [Uji akses](../apps/login-pilot/access.test.mjs). Jalankan `npm test` dari `apps/login-pilot`. Lulus lokal di PGlite dengan migrasi 001–006 dan gateway hasil generator.

- 0.2 — Lima akun sintetis. Supervisor mengajukan cuti, HR meninjau. Pembuat tidak bisa menyetujui sendiri. Laporan dapat dikembalikan dan diperbaiki. Hanya Owner organisasi yang sama bisa menyetujui periode keuangan. Riwayat perubahan diperiksa.
- 0.3 — Token kedaluwarsa ditolak. Keluar satu perangkat dan semua perangkat diuji. Perubahan peran dan penonaktifan mencabut sesi lama, termasuk setelah aktivasi ulang. Sesi akun lain tetap berlaku. Pemeriksaan ini mendukung 2.1–2.3. Cakupan outlet dan pengelolaan akun lengkap masih terbuka.
- [ ] Verifikasi rilis oleh administrator. Terapkan ulang fungsi sesuai [panduan gateway](../apps/login-pilot/README.md) sebelum merilis Worker hasil build. Uji pilihan Keluar di dua perangkat dengan akun uji terisolasi. Versi Neon dan Cloudflare sudah dikonfirmasi 16 Desember. Uji pengguna dua perangkat tetap terbuka.

- [ ] 0.4 · P0 · Tinjau hak akun aplikasi Neon, fungsi dengan hak pemilik, akses Cloudflare dan pembatasan penyimpanan R2. Pastikan akses langsung tanpa izin ditolak.
- [ ] 0.5 · P0 · Verifikasi cakupan WAF dan pembatasan permintaan pada alamat yang benar-benar dipakai. Uji login, aktivasi, API dan unduhan secara terkendali. Catat kontrol pengganti bila perlu.
- [ ] 0.6 · P0 · Tetapkan target kehilangan data dan waktu pemulihan bersama Owner. Verifikasi retensi cadangan Neon dan pulihkan ke lingkungan terpisah. Cocokkan jumlah baris, relasi dan waktu pemulihan.
- [ ] 0.7 · P0 · Uji pemulihan berkas R2 beserta referensi Neon dan versi kunci. Pastikan dokumen sintetis dapat dibuka oleh peran yang tepat setelah pemulihan.
- [ ] 0.8 · P0 · Catat akses, unduhan dan penolakan dokumen tanpa merekam isinya. Periksa izin berbagi Drive lama dan pastikan akses dicabut saat pengguna keluar.
- [x] 0.9 · P1 · Latih rotasi kunci enkripsi dan rahasia penandatanganan. Verifikasi dokumen lama dan baru tetap terbaca, serta prosedur pembatalan rotasi tersedia.

  **15 Desember 2026 · Codex · latihan lokal** — [Perubahan dan uji](https://github.com/itjojogrup/jojoworkspace/commit/723dbf445088b912347f1ae8468ae268d385f30b) lulus melalui `npm test` di `apps/login-pilot`. [Langkah pemulihan dan pembatalan](rotasi-dokumen.md). Untuk 0.7 dan 3.11, simulasi pemulihan objek, benturan kunci dan kegagalan unggah kedua lulus. Verifikasi terintegrasi di R2 dan Neon masih terbuka.
- [ ] 0.10 · P1 · Terapkan pemeriksaan malware dan karantina unggahan. Uji bahwa berkas belum lolos pemeriksaan tidak dapat diunduh.
- [ ] 0.11 · P1 · Pantau kegagalan login, perubahan izin, unduhan tidak wajar dan kegagalan layanan. Uji pengiriman peringatan, eskalasi, penanganan dan pemulihan insiden.
- [ ] 0.12 · P1 · Petakan tujuan dan dasar pemrosesan, akses, retensi, koreksi, penghapusan serta penanganan insiden data pribadi bersama penanggung jawab privasi. Tinjau biometrik sebelum aktivasi.
- [ ] 0.13 · P1 · Petakan kontrol [OWASP ASVS Level 2](https://owasp.org/projects/ASVS) ke bukti uji dan penanggung jawab. Gunakan [UU Pelindungan Data Pribadi](https://peraturan.go.id/files/Salinan%2BUU%2BNomor%2B27%2BTahun%2B2022.pdf) sebagai acuan tinjauan privasi.

## 1. Data master dan kualitas data

**HR dan Owner.** Tahap ini mendahului perubahan riwayat dan laporan karyawan.

**15 Desember 2026 · Codex** — [Panduan dan hasil audit](master-data.md) · [Implementasi dan bukti uji](https://github.com/itjojogrup/jojoworkspace/commit/14532ce3097605b0ced5afda7f509343db5d3176). 1.1–1.2 selesai pada aplikasi web dan uji lokal. Untuk 1.3, blokir referensi serta arsip dan pemulihan lulus simulasi. Verifikasi pembacaan seluruh riwayat lama pada salinan skema lengkap masih terbuka. HR meninjau 10 penempatan dan 8 anomali tanggal untuk 1.4–1.5. Owner perlu menetapkan alasan keluar. Rilis, uji native dan penerimaan pengguna belum diverifikasi.

- [x] 1.1 · Catat atribut wajib, yang bisa diubah, batas akses dan dependensi untuk brand, perusahaan/CV, outlet, divisi, jabatan dan alasan keluar.
- [x] 1.2 · Lengkapi edit atribut keenam kategori. Uji data ganda, alasan perubahan, perubahan bersamaan dan penolakan lintas organisasi.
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
- [ ] 2.9 · Atur jalur persetujuan per transaksi dari karyawan, Supervisor Outlet, Manajer Area, Manajer Operasional, HR hingga Owner. Uji batas kewenangan, pengganti sementara dan jalur singkat untuk transaksi rutin.

<a id="rbac-jojo"></a>

### Rincian penerapan hak akses 2.2 dan 2.3

Gunakan [rancangan peran dan cakupan](roadmap-jojo.md#akses-jojo). Owner dan HR memutuskan matriks. Tim teknis mengimplementasikan dan menyertakan bukti uji tanpa data pribadi. Tugas 0.1–0.4 tetap menjadi prasyarat perluasan akses.

- [ ] 2.10 · Tinjau dokumentasi akses aktual 12 peran dan jalur pemeriksaan lama bersama HR. Petakan jabatan ke tanggung jawab bisnis tanpa memberikan izin otomatis.
- [x] 2.11 · Tujuh peran tambahan disetujui pengguna dan dibuat pada 16 Desember. Finance, Payroll, Recruiter, Training, Auditor, IT Administrator dan Staff/Karyawan tercatat di Neon. [Implementasi](https://github.com/itjojogrup/jojoworkspace/commit/6cd885174a7cb20df09b529ad4b6bbe91b5c74b8) dan [batas peran](roadmap-jojo.md#akses-jojo). Penetapan akun nyata tetap di tangan Owner.
- [ ] 2.12 · Susun matriks peran × modul × tindakan × cakupan. Bedakan lihat, buat, ubah, nonaktifkan, setujui, baca data sensitif, unduh, ekspor dan kelola modul.
- [ ] 2.13 · Isi katalog `permissions` dan pemetaan `role_permissions` dari matriks yang disetujui. Uji migrasi dua kali tanpa duplikasi, pertahankan akses Owner dan siapkan pemulihan.
- [ ] 2.14 · Kelola penugasan melalui `workspace_role_grants`. Validasi organisasi, brand, CV, area, outlet atau kepemilikan pribadi. Uji perpindahan outlet dan pencabutan penugasan lama.
- [ ] 2.15 · Hubungkan peran Workspace dengan perekrut yang ditugaskan melalui `hr_recruiter`. Uji ADMIN dan RECRUITER secara terpisah, termasuk perekrut nonaktif dan akun tanpa pemetaan.
- [ ] 2.16 · Terapkan pemeriksaan izin terpusat di backend dan sesuaikan menu. Tolak akses tanpa izin eksplisit. Bandingkan hasil dengan aturan lama sebelum beralih.
- [ ] 2.17 · Uji akun rangkap HR dan Recruiter dengan cakupan berbeda. Pastikan hak dan cakupan tidak tercampur, tidak ada eskalasi mandiri dan pembuat tidak dapat menyetujui transaksi sendiri.
- [ ] 2.18 · Catat pemberi akses, alasan, nilai lama dan baru, serta waktu perubahan. Uji pencabutan pada sesi berjalan, delegasi kedaluwarsa dan peninjauan akses berkala.
- [ ] 2.19 · Jalankan uji izin dan penolakan untuk tiap peran melalui UI dan API. Gunakan dua manajer beda area, dua outlet dan dua organisasi. Verifikasi pencarian, laporan, ekspor, dokumen privat, slip pribadi dan modul nonaktif. Minta persetujuan Owner dan HR sebelum perluasan akses.

## 3. Siklus kerja karyawan

**HR.** Gunakan hasil tahap 1 dan 2.

- [ ] 3.1 · Cocokkan kolom profil dengan formulir dan hak baca/tulis. Uji simpan data belum lengkap, verifikasi oleh petugas lain dan tindak lanjut per kolom.
- [ ] 3.2 · Uji tautan Drive lama dan unggahan R2 lintas akun dengan dokumen sintetis. Pastikan Neon hanya menyimpan referensi, unduhan dibatasi dan berkas gagal unggah ditangani.
- [ ] 3.3 · Tampilkan histori penempatan dan mutasi dengan asal, tujuan, jabatan, tanggal efektif, alasan dan aktor. Cegah periode bertumpuk.
- [ ] 3.4 · Kelola tipe, pembuatan, perpanjangan, keputusan dan pengingat kedaluwarsa kontrak melalui tabel kontrak.
- [ ] 3.5 · Kelola template, kop CV, nomor surat unik, persetujuan, penerbitan serta pratinjau PDF tanpa menyimpan hasil pratinjau.
- [ ] 3.6 · Catat teguran dan SP dengan bukti, pembatasan akses, persetujuan dan masa berlaku.
- [ ] 3.7 · Proses keluar, alasan, kelayakan bekerja kembali, penghentian akses dan serah terima. Pastikan riwayat tetap terbaca.
- [ ] 3.8 · Buat pusat pemantauan kontrak mendekati akhir, masa percobaan, dokumen kurang, verifikasi tertunda dan outlet nonaktif. Sediakan tautan ke riwayat penempatan, jabatan, SP dan perubahan gaji sesuai izin.

<a id="dokumen-jojo"></a>

### Berkas asli dan surat sesuai permintaan

Ikuti [kebijakan dokumen](roadmap-jojo.md#dokumen-jojo). HR menetapkan jenis arsip dan jadwal retensi bersama penanggung jawab privasi. Tim teknis menguji dengan berkas sintetis dan menghubungkan hasil ke 0.7–0.12.

- [ ] 3.9 · Kompres foto yang diizinkan sebelum enkripsi. Periksa orientasi dan keterbacaan. Pertahankan berkas asli jika wajib diarsipkan atau sudah ditandatangani.
- [ ] 3.10 · Deteksi unggahan identik memakai sidik berkas berkunci sebelum enkripsi. Batasi pencocokan per organisasi, pemilik dan jenis dokumen. Uji unggahan serentak tanpa membuka keberadaan berkas pihak lain.
- [ ] 3.11 · Beri objek berbeda kunci unik dan cegah penimpaan. Pindahkan referensi aktif di Neon hanya setelah unggahan berhasil. Uji kegagalan penulisan dan pemulihan versi sebelumnya.
- [ ] 3.12 · Inventarisasi objek yatim dan versi lama. Jalankan simulasi pembersihan. Hapus hanya setelah retensi berakhir, persetujuan tercatat dan pemeriksaan memastikan tidak ada referensi atau kewajiban audit. Jangan menghapus sumber Drive eksternal.
- [ ] 3.13 · Rancang migrasi agar `letters.file_path` boleh kosong untuk surat yang dapat dibuat ulang. Validasi keberadaan data final atau referensi arsip sesuai jenis dan status. Uji surat lama serta pemulihan skema.
- [ ] 3.14 · Saat penerbitan, tetapkan satu nomor per perusahaan dan tahun melalui `letter_sequences`. Kunci data final di `letters.metadata` termasuk tanggal, identitas, jabatan, brand, CV, isi, penandatangan, persetujuan dan versi template, logo serta kop. Uji penerbitan ganda.
- [ ] 3.15 · Buat pratinjau, cetak dan unduh PDF di browser dari data yang diotorisasi server. Draf tidak memakai nomor final. Cetak ulang surat terbit setelah perubahan profil dan template harus mempertahankan isi, nomor, tanggal dan kop tanpa objek PDF baru di R2.
- [ ] 3.16 · Arsipkan berkas final bertanda tangan beserta bukti integritas. Uji bahwa hasil unduhan sama dengan aslinya. Catat pembatalan atau penerbitan pengganti tanpa mengubah dokumen sebelumnya.

## 4. JOJO Career dan rekrutmen internal

**Perekrut dan HR.** Memerlukan master penempatan dan izin perekrut.

- [ ] 4.1 · Pisahkan sesi portal kandidat dan admin. Uji registrasi, pemulihan, profil, unggah dokumen dan isolasi data antar kandidat.
- [ ] 4.2 · Kelola kebutuhan, kuota, publikasi, penutupan lowongan dan lamaran ganda.
- [ ] 4.3 · Tambahkan jadwal wawancara, penilai, hasil, alasan penolakan, notifikasi dan talent pool.
- [ ] 4.4 · Hubungkan persetujuan penawaran, revisi, penerimaan, penolakan dan kedaluwarsa.
- [ ] 4.5 · Uji tawaran diterima hingga verifikasi dokumen, transfer dan pembuatan karyawan. Pengulangan harus menghasilkan tepat satu karyawan dengan tautan asal yang valid.
- [ ] 4.6 · Sebelum membuka lowongan, bandingkan kebutuhan dan jumlah staf aktual per outlet, jabatan dan shift. Tandai kelebihan atau kekurangan, ajukan mutasi atau rekrutmen dan periksa kembali kuota setelah disetujui.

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

- [ ] 6.7 · Buat slip PDF saat diminta dari periode payroll terkunci dan versi template yang sesuai. Uji cetak ulang setelah perubahan gaji dan pastikan tidak ada salinan PDF permanen di R2.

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
- [ ] 8.5 · Buat jalur karier dan syarat promosi berbasis kompetensi serta evaluasi. Uji keputusan promosi sampai perubahan jabatan efektif.
- [ ] 8.6 · Petakan posisi kritis, kandidat penerus, kesiapan dan rencana pengembangan. Batasi informasi suksesi ke pejabat berwenang.

## 9. Aset, checklist dan layanan mandiri

**Supervisor, HR dan karyawan.**

- [ ] 9.1 · Kelola inventaris, penanggung jawab, serah terima, perpindahan, kerusakan dan pengembalian saat keluar.
  - [ ] Lengkapi bukti serah terima, laporan kerusakan dan pemeriksaan otomatis saat karyawan keluar. B15 sudah mencatat penanggung jawab dan status.
- [ ] 9.2 · Buat checklist outlet per jadwal dengan bukti, tugas terlambat dan riwayat penyelesaian.
  - [ ] Uji checklist onboarding dan offboarding bersama HR. B16 mencatat tugas individu. Checklist operasional outlet dan bukti foto masih terbuka.
- [ ] 9.3 · Sediakan profil pribadi, pengajuan perubahan, cuti, surat, riwayat status dan akses slip sesuai modul aktif.
- [ ] 9.4 · Terbitkan pengumuman dan notifikasi sesuai cakupan pengguna. Uji baca, pengiriman ulang tanpa duplikasi dan tautan tujuan.
- [ ] 9.5 · Beri manajer akses mandiri ke tim, jadwal, antrean persetujuan dan kebutuhan staf. Uji batas area dan pencabutan akses setelah mutasi.
- [ ] 9.6 · Sediakan survei keterlibatan karyawan dan tindak lanjut. Tetapkan ambang minimum responden sebelum menampilkan agregat agar jawaban individu terlindungi.

## 10. Dashboard, analitik HR dan laporan

**Owner, pemilik proses dan tim teknis.** Tutup tahap ini setelah modul wajib lulus uji bisnis.

- [ ] 10.1 · Lengkapi dashboard per peran dan widget HR yang dapat disusun ulang. Simpan preferensi dan sembunyikan modul nonaktif.
- [ ] 10.2 · Cocokkan laporan HR, rekrutmen, kehadiran, payroll dan operasional dengan sumber per periode. Uji ekspor dan penyamaran kolom privat.
- [ ] 10.11 · Tampilkan jumlah karyawan, biaya tenaga kerja, tingkat keluar, keterlambatan, produktivitas, capaian target, efektivitas rekrutmen dan pelatihan serta persetujuan tertunda untuk Owner. Dokumentasikan rumus, periode, cakupan brand dan outlet. Cocokkan setiap indikator dengan data sumber.

- [ ] 10.12 · Buat ekspor laporan PDF dan Excel saat diminta. Uji filter periode, pembatasan kolom dan otorisasi server. Pastikan ekspor berulang tidak menambah objek permanen.
- [ ] 10.13 · Pantau GB-bulan, operasi kelas A dan B serta pemakaian bersama di akun R2 Rizky. Tetapkan ambang peringatan sebelum kuota gratis habis dan uji notifikasi ke administrator.

<a id="tahap-11"></a>

## 11. Audit akhir, uji penerimaan dan peluncuran

**Owner, tim teknis, pemeriksa independen dan pemilik proses.** Nomor 10.3–10.10 dipertahankan dari daftar awal. Tuntaskan 11.1–11.3 sebelum keputusan peluncuran pada 10.10.

- [ ] 11.1 · Lakukan pemeriksaan keamanan independen sesuai cakupan yang disetujui. Catat tingkat risiko, perbaikan dan uji ulang. Tutup temuan kritis dan dokumentasikan keputusan atas risiko tersisa.
- [ ] 11.2 · Uji beban absensi serentak, proses payroll dan pembuatan laporan dengan data sintetis. Bandingkan latensi, kegagalan, biaya dan konsistensi transaksi dengan batas yang disepakati.
- [ ] 11.3 · Satukan bukti pemulihan, izin lintas peran, penerimaan pengguna dan hasil audit. Catat keputusan lanjut atau tunda, penanggung jawab dan kondisi pembatalan rilis.
- [ ] 10.3 · Latih migrasi data lama, bandingkan jumlah dan relasi, selesaikan duplikat dan tetapkan waktu penghentian input ganda.
- [ ] 10.4 · Jalankan skenario lintas modul dari kandidat diterima sampai keluar, serta dari target sampai pelatihan. Uji transaksi bersamaan dan kegagalan parsial.
- [ ] 10.5 · Uji Safari dan Chrome di HP serta desktop, navigasi keyboard, koneksi lambat dan volume saat jam sibuk. Catat ambang penerimaan dan hasil.
- [ ] 10.6 · Tinjau izin, sesi, penyimpanan rahasia, rotasi kunci, akses file lama dan retensi. Tutup seluruh temuan kritis.
- [ ] 10.7 · Uji pemulihan Neon dan dokumen R2 di lingkungan terpisah. Catat waktu pulih, integritas tautan dan cara kembali ke versi sebelumnya.
- [ ] 10.8 · Siapkan pemantauan kesalahan, biaya, kapasitas, kontak insiden dan panduan kerja per peran.
- [ ] 10.9 · Jalankan uji penerimaan pengguna di outlet percontohan. Catat masalah, perbaiki, uji ulang dan minta persetujuan tiap pemilik proses.
- [ ] 10.10 · Rilis bertahap per outlet. Verifikasi login, transaksi utama, laporan dan dukungan setelah rilis sebelum memperluas cakupan.

**Kriteria selesai.** Seluruh butir wajib memiliki bukti lulus, keputusan fitur opsional terdokumentasi, data sudah direkonsiliasi, pemulihan teruji dan penanggung jawab menerima hasil. Jumlah centang tidak mengukur persentase waktu pengerjaan.
