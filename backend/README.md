# API Lumi

Jalankan dari akar proyek dengan `python -m uvicorn backend.main:app`. Frontend dan API berbagi origin. Hanya build React dalam frontend/dist disajikan sebagai berkas statis.

| Metode | Rute | Hasil |
|---|---|---|
| GET | /api/health | Status dan jumlah contoh |
| GET | /api/model | Kamus dan vektor untuk inferensi di peramban |
| POST | /api/predict | Klasifikasi satu teks uji, panjang 1–160 karakter |
| GET | /docs | Dokumentasi interaktif |

Contoh badan permintaan POST adalah `{"text":"lumi aku bingung"}`. Responsnya `{"intent":"help"}`. Gunakan teks uji tanpa identitas. Aplikasi tidak membutuhkan POST untuk bermain. API pengujian belum memiliki autentikasi atau pembatasan laju. Gunakan localhost dan batasi akses API sebelum membuka layanan publik.
