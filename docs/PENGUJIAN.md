# Pemeriksaan panggilan belajar

Gunakan data simulasi dan suara orang dewasa. Catat perangkat, versi OS, peramban, hasil yang diharapkan dan hasil aktual. Hindari rekaman dan identitas pribadi. Ulangi alur utama di web dan PWA terpasang.

| Langkah | Hasil yang diharapkan |
|---|---|
| Buka halaman dan pilih Lumi, Bimo, lalu Miko | Masing-masing menyapa dan menggerakkan mulut. Tidak ada permintaan mikrofon atau kamera |
| Pilih Suara lalu coba lima gaya dan muat ulang | Nada, tempo atau efek berubah. Gaya tersimpan untuk karakter tersebut |
| Tekan Mulai Belajar tanpa persetujuan sebelumnya | Pendamping memilih izin sesi atau main tanpa mikrofon |
| Sebut “Davin” setelah bunyi pendek. Lalu ucapkan “panggil aku Davi” | Sapaan berikutnya menggunakan Davi. Nama hanya berada di sesi ini |
| Katakan “keluar”, lalu mulai sesi baru | Nama sebelumnya tidak muncul. Katakan “lewati” untuk melanjutkan tanpa nama |
| Ucapkan “ngobrol”, “ayo lompat”, “tos”, “apa itu gajah”, lalu “tidak suka” | Karakter bereaksi dan mengingat konteks pertanyaan tentang gajah |
| Ucapkan “suara robot” dan “suara lembut” atau ganti karakter di tengah latihan | Gambar tetap sama, suara berubah |
| Setelah pendamping mengizinkan mikrofon, ucapkan “aku mau belajar sama Miko” sebelum memilih topik | Miko menyapa dengan gaya suaranya sendiri. Gerak mulut mengikuti volume suara bawaan |
| Izinkan mikrofon. Setelah sapaan, katakan “aku mau belajar hewan” | Karakter menyelesaikan sapaan sebelum mendengar. Gambar hewan tampil tanpa mengetuk |
| Katakan “siapa kamu”, “ulangi”, lalu “bantu aku” | Karakter menjawab sesuai identitas, mengulang dan memberi contoh jawaban |
| Tebak lima gambar dan jawab pertanyaan kesukaan lewat suara | Sesi berlanjut tanpa ketuk. Saat selesai mikrofon dan kamera mati. Progres memuat kata yang cocok |
| Sebut “lanjut”, “ganti ke warna” atau “keluar” saat giliran anak | Gambar berganti, topik berubah atau sesi berakhir sesuai ucapan |
| Tolak izin, putus jaringan atau diam dua giliran | Tidak ada permintaan berulang tanpa batas. Gambar dan teks tetap dapat dipakai |
| Pilih main tanpa mikrofon dan gunakan Bantuan, ketik jawaban lalu pilih Belum tahu | Tanggapan dibacakan, tombol Lanjut muncul dan mikrofon tetap mati |
| Buka pengaturan, bisukan atau tekan Keluar ketika mikrofon aktif | Mikrofon berhenti dan hasil lama diabaikan. Keluar menghapus izin sesi |
| Aktifkan kamera lewat Pendamping dan periksa lalu lintas peramban | Pratinjau lokal muncul. Aplikasi tidak mengunggah gambar, video, audio, atau transkrip ke backend |
| Pindah aplikasi saat sesi aktif lalu kembali | Suara, mikrofon dan kamera berhenti sampai Lanjut belajar ditekan |
| Pilih tiga menit untuk sesi baru dan tunggu | Sesi berakhir dengan ajakan istirahat |
| Hapus progres lalu buka ulang aplikasi | Jumlah kata kembali nol |
| Buat kode di web dan pasangkan di APK melalui Pendamping | Model terbaca dari server, waktu sinkronisasi tampil, jumlah perangkat di web bertambah |
| Gunakan kembali kode di EXE, lalu buat kode baru | Percobaan pertama ditolak. Kode baru menghubungkan EXE, kedua perangkat dan web menggabungkan kata |
| Muat ulang aplikasi yang telah terhubung, lalu belajar tanpa internet dan sambungkan lagi | Izin perangkat tetap berlaku. Kata baru muncul di perangkat lain setelah sinkronisasi |
| Cabut semua akses di web dan coba sinkronkan dari APK dan EXE | Kedua aplikasi meminta pemasangan ulang, progres lokal tetap ada |
| Masukkan teks tidak terkait | Teks mentah tidak dibacakan |
| Buka build produksi sampai cache siap, matikan koneksi lalu muat ulang | Karakter, gambar dan suara bawaan masih berfungsi. Gunakan pilihan sentuh |
| Aktifkan preferensi gerakan terbatas | Animasi berhenti dan indikator teks tetap menandai giliran |

Jalankan `npm --prefix frontend test`, `npm --prefix frontend run build`, `python -m unittest tests.test_api` dan `python -m tests.browser` dari akar proyek. Tes browser memakai Chromium Playwright atau lokasi browser dari `CHROME_PATH`. Tes memutar klip lokal lewat Web Audio dan menyimulasikan masukan mikrofon, kamera dan pilihan suara sistem. Setelah build kedua paket di Windows, jalankan `python -m tests.packages`. Tes ini menjalankan server EXE, membandingkan aset APK, dan menyimulasikan pengenalan nama dengan jembatan Android. Uji mikrofon, kamera, dialog izin dan keluaran suara kembali pada perangkat asli.

Periksa pelafalan dan pergantian giliran secara langsung dengan volume dan kebisingan berbeda. Catat kegagalan pengenalan sebagai masalah sistem. Sebelum distribusi, lakukan evaluasi terpisah dengan ahli pendidikan anak dan pemeriksaan privasi layanan suara.
