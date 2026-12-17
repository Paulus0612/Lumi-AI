# Lumi AI • Belajar bicara bersama

Aplikasi web React + Vite berbahasa Indonesia untuk latihan kosakata bersama pendamping. Tidak memerlukan API key. Mulai dengan orang dewasa sebagai penguji.

## Coba di Windows

1. Ekstrak seluruh ZIP ke folder biasa. Pasang Python 3.12 jika belum tersedia.
2. Buka folder Lumi-AI. Klik dua kali **Mulai-Demo.cmd** atau ketik `py -3 demo.py` di PowerShell. Peramban akan membuka http://127.0.0.1:8765/ secara otomatis. Biarkan terminal terbuka. Mode ini menyajikan build React dari frontend/dist dengan pustaka bawaan Python.
3. Klik **Dengar suara Lumi**, centang **Tambahkan obrolan**, pilih **Hewan**. Cocokkan gambar atau ketik nama hewan, lalu pilih **Suka**, **Tidak suka**, atau **Belum tahu**. Lumi memberi contoh kalimat. Lima kartu menyelesaikan satu sesi.
4. Untuk suara, buka **Pendamping**, baca pemberitahuan, aktifkan izin bila setuju, lalu klik **Selesai** dan **Bicara**. Izinkan mikrofon perangkat bila diminta. Tekan sekali untuk setiap giliran. Coba “bantu aku”, “ulangi”, “berhenti”. Tombol Beranda juga menghentikan sesi.
5. Periksa progres di Pendamping. Atur batas 3, 5 atau 10 menit untuk sesi berikutnya. Tekan Ctrl+C di terminal untuk mematikan server.

Jika port dipakai, tutup demo sebelumnya atau ganti 8765 di dua tempat dalam demo.py. Gunakan localhost, bukan membuka index.html langsung. Jika audio tidak tersedia, periksa suara bahasa Indonesia, volume, jaringan dan izin situs. Pilihan gambar tetap berfungsi. Di Linux/macOS jalankan python3 demo.py.

## Web dengan backend FastAPI

Klik **Jalankan.cmd** di Windows. Cara manual dari akar proyek dengan Python 3.12 dalam virtual environment aktif dan akses internet untuk instalasi awal:

```sh
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Buka http://127.0.0.1:8000/ dan http://127.0.0.1:8000/docs. Alternatif Docker:

```sh
docker build -t lumi-local .
docker run --rm -p 127.0.0.1:8000:8000 lumi-local
```

Demo dan FastAPI memakai UI yang sama. FastAPI juga menyediakan pemeriksaan kesehatan dan endpoint klasifikasi pengujian. Jangan membuka server pengembangan ke internet.

## Mengembangkan frontend React

Hasil build sudah tersedia di frontend/dist. Gunakan Node.js 22.12+ atau 24 untuk mengedit dan membangun ulang. Mulai FastAPI dari akar proyek di terminal pertama dengan Jalankan.cmd. Di terminal kedua, dari folder Lumi-AI jalankan perintah berikut.

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Buka alamat yang ditampilkan Vite, biasanya http://localhost:5173/. Vite meneruskan permintaan /api ke http://127.0.0.1:8000. Jika backend mati, permainan tetap menerima pilihan gambar dan perintah dasar. Perintah tambahan dari model membutuhkan /api/model.

Setelah mengubah kode, jalankan dari frontend.

```powershell
npm.cmd test
npm.cmd run build
```

Di Linux dan macOS gunakan npm sebagai pengganti npm.cmd. Build baru otomatis dipakai demo dan FastAPI ketika halaman dimuat ulang. Tutup semua tab lama jika cache sebelumnya masih aktif. Mode offline hanya aktif di build produksi setelah pemuatan pertama berhasil. Suara dapat tetap memerlukan koneksi.

## Struktur dan pengembangan

- frontend berisi tampilan, karakter, animasi sederhana, suara, alur sesi, pencocokan kata dan cache aplikasi web.
- backend menyajikan UI dan model. Detail ada di backend/README.md.
- model-ai berisi contoh sintetis, pelatihan dan model 1-NN. Lihat model-ai/README.md untuk batas evaluasi.
- frontend/src/main.jsx memasang React. App.jsx memuat komponen Home, Parent dan App untuk alur latihan. useVoice.js mengelola pengenalan suara dan sintesis ucapan.
- frontend/public menyimpan ikon dan manifest. offline.mjs membuat service worker sesuai nama file build Vite.
- tests berisi uji API, model, sesi simulasi dan browser. Gunakan Node.js 22 dan Python 3.12.
- docs/PENGUJIAN.md memuat skenario pemeriksaan sebelum uji lapangan.

Untuk mengubah materi, edit frontend/src/brain.mjs. Untuk menambah perintah, edit model-ai/data/train.json. Jalankan dari akar proyek:

```sh
python model-ai/train.py
npm --prefix frontend ci
npm --prefix frontend run build
python -m pip install -r requirements-dev.txt
python -m unittest tests.test_api
node --test tests/brain.test.mjs
python -m playwright install chromium
python -m tests.browser
```

Mulai ulang server setelah melatih ulang model. Setiap kategori perlu sedikitnya lima kata.

## Privasi dan batas penggunaan

Lumi mengenali perintah, memeriksa kosakata, dan memilih kalimat yang ditulis sebelumnya. Tidak ada percakapan generatif bebas atau penilaian pelafalan. Kata yang belum dicocokkan diprioritaskan. Jawaban dengan sentuhan ikut terhitung. Progres mengukur aktivitas dalam permainan saja.

React menggunakan localStorage untuk daftar kata yang cocok. Setiap perangkat, aplikasi dan alamat web mempunyai progres sendiri. Tidak ada akun, sinkronisasi server, PostgreSQL atau dashboard admin. Pendamping bisa menghapus progres lokal. Kotak izin merupakan pengingat untuk pendamping dan tidak memverifikasi usia. Batas sesi dapat dimulai ulang.

Aplikasi tidak menyimpan audio atau transkrip. Penyedia layanan suara browser atau sistem operasi dapat memproses audio melalui internet. Hindari informasi pribadi. Gunakan pilihan gambar bila pemrosesan suara tidak diinginkan. Sebelum penggunaan bersama anak, tinjau penyedia suara, persetujuan orang tua, keamanan dan isi materi. Gunakan dengan pendamping. Lumi tidak mendiagnosis gangguan bicara.
