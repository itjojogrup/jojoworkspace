# Rotasi dan pemulihan dokumen JOJO

Latihan lokal 15 Desember 2026 oleh Codex. Jalankan `npm test` di `apps/login-pilot`. [Kode dan uji](https://github.com/itjojogrup/jojoworkspace/commit/723dbf445088b912347f1ae8468ae268d385f30b). Uji memakai objek dan referensi sintetis dalam memori. Belum ada bukti pemulihan layanan cloud.

## Urutan rilis dan latihan terisolasi

1. Siapkan bucket uji dan database terisolasi. Arahkan Worker uji ke gateway dan database uji. Pastikan URL gateway yang tertulis dalam kode sudah disesuaikan sebelum mencoba. Simpan kunci dalam pengelola rahasia, terpisah dari cadangan berkas.
2. Pasang gateway penyimpanan baru dahulu. Pertahankan DOC_SECRET lama. Pasang Worker pembaca dua versi sebelum mengubah penulisan. Periksa CV sintetis lama dan pastikan akun tanpa izin ditolak.
3. Untuk rotasi terencana, pasang nilai lama sebagai DOC_SECRET_PREVIOUS pada gateway lalu ganti DOC_SECRET gateway dengan nilai baru. Ganti DOC_SECRET Worker aplikasi. Setelah semua instance lama berhenti dan jendela tanda tangan 60 detik lewat, hapus DOC_SECRET_PREVIOUS dan uji penolakan tanda tangan lama. Jangan pertahankan kunci yang diduga bocor.
4. Simpan DOC_KEY_V1. Tambahkan DOC_KEY_V2 acak 32 byte dalam 64 digit heksadesimal kecil. Setelah seluruh pembaca siap, set DOC_WRITE_VERSION ke 2. Tanpa pengaturan ini penulisan memakai versi 1. Nama objek versi 2 berawalan `k2-`. Nama tanpa awalan memakai versi 1. Jalur lengkap ikut diautentikasi AES-GCM.
5. Uji unggahan baru, bandingkan isi sintetis lama dan baru. Uji PUT berulang terhadap kunci sama sesuai [API R2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/). Pastikan objek lama utuh dan referensi tidak berpindah saat PUT gagal. Jika hasil commit database tidak diketahui, periksa referensi sebelum membersihkan objek.
6. Pulihkan cadangan ke bucket uji dengan jalur persis sama beserta referensi database pada waktu yang sesuai. Periksa kedua versi, penolakan lintas organisasi dan sesi kedaluwarsa. Catat waktu, jumlah objek, referensi putus dan hasil tanpa data pribadi.

## Membatalkan perubahan

Kembalikan DOC_WRITE_VERSION ke 1 bila kunci lama masih aman. Pertahankan kedua kunci dan pembaca dua versi selama objek atau cadangan membutuhkannya. Jangan kembalikan kode lama yang tidak mengenali awalan baru. Untuk membatalkan pergantian tanda tangan terencana selama masa transisi, alihkan pengirim ke rahasia lama yang masih diterima, verifikasi pembacaan, lalu kembalikan gateway. Jika ada dugaan kebocoran, gunakan rahasia baru dan cabut yang terdampak.
