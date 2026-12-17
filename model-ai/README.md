# Model perintah Lumi

Klasifikasi teks bahasa Indonesia dengan 1-nearest neighbor dan kemiripan kosinus. Model mengenali bantuan, pengulangan, berhenti, perkenalan, kesukaan karakter, ajakan mengobrol, menari dan melambaikan tangan. Keluaran answer berarti sisa teks perlu diperiksa oleh pencocok kosakata. Model tidak menghasilkan kalimat bebas.

- data/train.json berisi 75 contoh buatan pengembang. Setelah normalisasi variasi ulang dan ulangi serta deduplikasi, tersisa 74 vektor contoh. Tidak ada rekaman anak.
- train.py membentuk kamus dan menyimpan indeks kata aktif untuk setiap contoh di artifacts/intent.json. Jalankan dari akar dengan `python model-ai/train.py` lalu mulai ulang backend.
- backend/inference.py dan frontend/intent.mjs memakai ambang 0,76 dengan selisih skor antarkelas minimal 0,12. Kata tidak dikenal ikut dalam panjang vektor masukan.
- data/test.json berisi 33 kasus regresi yang juga dipakai saat menyempurnakan aturan. Hasil uji ini tidak mengukur akurasi pada anak atau data baru. Sebelum uji lapangan, siapkan data evaluasi terpisah dan periksa variasi dialek, kebisingan serta penolakan perintah keliru.

Pengenalan suara dilakukan oleh peramban. Model ini hanya memproses teks hasil pengenalan. Perintah eksplisit diprioritaskan sebelum inferensi. Untuk menambah materi gambar dan alias, ubah frontend/src/brain.mjs dan uji ulang kedua implementasi.
