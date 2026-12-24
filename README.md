# FlipPlay Cinema Hub (REST API + Frontend Terintegrasi Modul 1 sampai 6)

FlipPlay adalah platform katalog Anime, Manga, dan Movie bergaya sinema streaming yang dibangun bertahap dari Modul 1 sampai Modul 6. Backend menggunakan Laravel + SQLite + autentikasi JWT + otorisasi RBAC (`user` vs `creator`), sedangkan frontend terintegrasi langsung melalui `fetch`, `FormData`, folder koleksi pribadi, sistem rating bintang 1 sampai 5, dan The Vibe Grid (Kitsu API).

## Teknologi yang Digunakan

- **Backend**: PHP 8+, Laravel Framework, SQLite (`database/database.sqlite`), `tymon/jwt-auth`
- **Frontend**: HTML5, CSS3 (Floating Liquid Glass Navbar, tipografi campuran `Syne` + `Instrument Serif` + `Plus Jakarta Sans`), Tailwind CSS CDN, Vanilla JavaScript ES Modules (`fetch` + `FormData`)
- **Pengujian & Tools**: PHPUnit, Postman Collection, DB Browser for SQLite

## Batasan Hak Akses Role (RBAC)

| Peran | Akses yang Diizinkan | Batasan yang Ditolak |
| :--- | :--- | :--- |
| **Tamu (Publik)** | Jelajah Katalog, Spotlight, Detail Media, Lihat Ulasan, The Vibe Grid, Register, Login | Tidak bisa membuat folder/koleksi (`401`), memberi rating (`401`), atau membuka Creator Studio (`401`) |
| **User (`role: user`)** | Semua akses publik + `/api/me` + `/api/logout` + **Koleksi & Folder Pribadi** + **Rating 1 sampai 5 Bintang & Ulasan** | Tidak bisa membuka **Creator Studio** (`403 Forbidden`) atau menambah/ubah/hapus media katalog |
| **Creator (`role: creator`)** | Semua akses publik + `/api/me` + `/api/logout` + **Creator Studio** (CRUD karya sendiri, unggah/ganti poster cover, pantau rating & kolektor) | Tidak bisa mengubah karya creator lain (`403`), serta tidak dapat membuat folder koleksi atau memberi rating sendiri (`403`) agar penilaian penonton tetap objektif |

## Cara Instalasi dan Menjalankan Project

### 1. Menjalankan Backend Laravel (Port 8000)

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan jwt:secret
php artisan storage:link
php artisan migrate:fresh --seed
```

Jalankan server backend (pada Windows sertakan `-d upload_tmp_dir` agar upload file berjalan lancar):

```powershell
php -d upload_tmp_dir="C:\Users\NADIF\AppData\Local\Temp" artisan serve
```

### 2. Menjalankan Frontend (Port 5500 / 3000)

Buka folder `frontend/` menggunakan Live Server (`http://127.0.0.1:5500`) atau perintah:

```powershell
php -S 127.0.0.1:5500 -t frontend
```

Base URL API disimpan terpusat di `frontend/config.js` (contoh variabel environment tersedia di `frontend/.env.example`).

## Akun Demo (Hasil Seeder)

| Nama | Email | Password | Role |
| :--- | :--- | :--- | :--- |
| Nadif Creator | `creator@flipplay.test` | `password123` | `creator` |
| Alya User | `user@flipplay.test` | `password123` | `user` |
| Rizky Creator | `rizky@flipplay.test` | `password123` | `creator` |
| Dimas Penonton | `dimas@flipplay.test` | `password123` | `user` |

## Dokumentasi Endpoint API

Base URL lokal: `http://127.0.0.1:8000/api`

| Method | Endpoint | Auth | Role | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/register` | Tidak | Publik | Mendaftarkan akun baru (`user` atau `creator`) |
| `POST` | `/api/login` | Tidak | Publik | Login dengan email dan password, mengembalikan token JWT |
| `GET` | `/api/me` | Ya (Bearer) | `user`, `creator` | Mengambil profil pengguna yang sedang login |
| `POST` | `/api/logout` | Ya (Bearer) | `user`, `creator` | Menonaktifkan token JWT saat ini |
| `GET` | `/api/media` | Tidak | Publik | Daftar katalog media (filter `?title=`, `?type=`, `?sort=rating\|latest`) |
| `GET` | `/api/media/{media}` | Tidak | Publik | Detail media beserta `cover_url`, rata-rata rating, dan ulasan |
| `GET` | `/api/media/{media}/ratings` | Tidak | Publik | Daftar rating dan ulasan untuk sebuah media |
| `POST` | `/api/media/{media}/ratings` | Ya (Bearer) | `user` | Memberi atau memperbarui rating (1 sampai 5 bintang) dan ulasan |
| `DELETE` | `/api/media/{media}/ratings` | Ya (Bearer) | `user` | Menghapus rating milik user pada media tersebut |
| `GET` | `/api/my-collection` | Ya (Bearer) | `user` | Menampilkan koleksi pribadi pengguna yang sedang login |
| `POST` | `/api/my-collection` | Ya (Bearer) | `user` | Menambahkan media ke koleksi pribadi (`attach`) |
| `DELETE` | `/api/my-collection/{media}` | Ya (Bearer) | `user` | Menghapus media dari koleksi pribadi (`detach`) |
| `GET` | `/api/folders` | Ya (Bearer) | `user` | Menampilkan daftar folder koleksi kustom milik user |
| `POST` | `/api/folders` | Ya (Bearer) | `user` | Membuat folder koleksi baru |
| `PATCH` | `/api/folders/{folder}` | Ya (Bearer) | `user` | Mengubah nama atau deskripsi folder milik sendiri |
| `DELETE` | `/api/folders/{folder}` | Ya (Bearer) | `user` | Menghapus folder milik sendiri |
| `POST` | `/api/folders/{folder}/media` | Ya (Bearer) | `user` | Memasukkan media ke dalam folder koleksi tertentu |
| `DELETE` | `/api/folders/{folder}/media/{media}` | Ya (Bearer) | `user` | Mengeluarkan media dari folder koleksi tertentu |
| `GET` | `/api/creator/media` | Ya (Bearer) | `creator` | Menampilkan daftar konten karya creator yang sedang login |
| `POST` | `/api/creator/media` | Ya (Bearer) | `creator` | Membuat konten baru sekaligus mengunggah gambar cover (`FormData`) |
| `GET` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Menampilkan detail konten milik creator |
| `PUT` / `PATCH` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Mengubah data konten milik creator (mendukung `_method=PATCH`) |
| `POST` | `/api/creator/media/{media}/cover` | Ya (Bearer) | `creator` | Mengunggah atau mengganti poster cover (`jpg/jpeg/png/webp`, maks 2 MB) |
| `DELETE` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Menghapus konten dan gambar cover dari storage |

## Pengujian API (Postman & PHPUnit)

- **Postman**: Impor `postman/FlipPlay_Modul5.postman_collection.json`.
- **PHPUnit**: Jalankan `php artisan test`.

## Panduan Deployment Production (Wasmer + Vercel)

### 1. Deploy Backend Laravel ke Wasmer
1. Buka [wasmer.io](https://wasmer.io), masuk dengan GitHub, lalu klik **Create App** dan impor repositori `Nadhif-cloud/FlipPlay` (branch `main`).
2. Tambahkan Environment Variables berikut di pengaturan aplikasi Wasmer:
   - `APP_ENV=production`
   - `APP_DEBUG=false`
   - `APP_KEY=` (isi dari `php artisan key:generate --show`)
   - `APP_URL=https://<nama-app-anda>.wasmer.app`
   - `JWT_SECRET=` (isi dari `.env` lokal atau generate baru 64 karakter)
   - `DB_CONNECTION=sqlite` (atau gunakan MySQL bawaan Wasmer)
   - `FRONTEND_URL=https://<nama-frontend-anda>.vercel.app`
   - `CORS_ALLOWED_ORIGINS=https://<nama-frontend-anda>.vercel.app`
3. Setelah aktif, database, migrasi, 15 katalog awal, akun demo, folder, dan rating otomatis terbentuk saat akses pertama. Uji dengan membuka `https://<nama-app-anda>.wasmer.app/api/media`.

### 2. Deploy Frontend ke Vercel
1. Sesuaikan `PRODUCTION_API_BASE_URL` di `frontend/config.js` ke `https://<nama-app-anda>.wasmer.app/api` lalu `git push origin main`.
2. Buka [vercel.com](https://vercel.com), klik **Add New Project**, pilih repositori `Nadhif-cloud/FlipPlay`.
3. Atur **Root Directory** ke `frontend` (Framework Preset: **Other**, Build Command kosong), lalu klik **Deploy**.
4. Salin URL publik Vercel (`https://<nama-frontend-anda>.vercel.app`) ke variabel `FRONTEND_URL` dan `CORS_ALLOWED_ORIGINS` di Wasmer agar CORS production mengizinkan origin tersebut.
