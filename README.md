# FlipPlay Digital Hub (REST API + Frontend Terintegrasi)

FlipPlay adalah platform katalog Anime, Manga, dan Movie dengan koleksi pribadi pengguna dan Creator Studio. Backend dibangun menggunakan Laravel + SQLite + autentikasi JWT, sedangkan frontend dibangun menggunakan HTML, CSS, dan JavaScript modern yang terhubung ke REST API melalui `fetch` dan `FormData`.

## Teknologi yang Digunakan

- **Backend**: PHP 8+, Laravel Framework, SQLite (`database/database.sqlite`), `tymon/jwt-auth`
- **Frontend**: HTML5, CSS3 (Floating Liquid Glass Navbar), Tailwind CSS CDN, Vanilla JavaScript ES Modules (`fetch` + `FormData`)
- **Pengujian & Tools**: PHPUnit, Postman Collection, DB Browser for SQLite

## Struktur Folder Utama

- `app/Http/Controllers/`: `AuthController`, `MediaController`, `UserController`, `CreatorStudioController`
- `app/Http/Middleware/`: `RoleMiddleware` (otorisasi role `user` dan `creator`)
- `app/Http/Requests/`: Validasi input dan unggahan file (`RegisterRequest`, `LoginRequest`, `StoreMediaRequest`, `UploadCoverRequest`, `AddToCollectionRequest`)
- `app/Http/Resources/`: Format respons JSON konsisten (`MediaResource`, `UserResource`)
- `config/`: Pengaturan `auth.php` (guard `api` JWT), `jwt.php`, `cors.php`, dan `filesystems.php`
- `database/`: Migration, Factory, Seeder (`DatabaseSeeder.php`), dan file SQLite
- `frontend/`: Aplikasi client (`index.html`, `styles.css`, `app.js`, `config.js`, `.env.example`, `assets/`)
- `postman/`: Koleksi pengujian API (`FlipPlay_Modul5.postman_collection.json`, `FlipPlay_Modul4.postman_collection.json`, `sample-cover.png`)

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

Backend aktif di `http://127.0.0.1:8000`.

### 2. Menjalankan Frontend (Port 5500 / 3000)

1. Buka folder `frontend/` menggunakan **VS Code Live Server** (`http://127.0.0.1:5500/frontend/`) atau jalankan server statis:
   ```bash
   npx serve frontend -l 3000
   ```
2. Konfigurasi Base URL API tersimpan terpusat di `frontend/config.js` (dan contoh environment variable di `frontend/.env.example`).

## Akun Demo (Hasil Seeder)

| Nama | Email | Password | Role |
| :--- | :--- | :--- | :--- |
| Nadif Creator | `creator@flipplay.test` | `password123` | `creator` |
| Alya User | `user@flipplay.test` | `password123` | `user` |
| Rizky Creator | `rizky@flipplay.test` | `password123` | `creator` |

## Dokumentasi Endpoint API

Base URL lokal: `http://127.0.0.1:8000/api`

| Method | Endpoint | Auth | Role | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/register` | Tidak | Publik | Mendaftarkan akun baru (`user` atau `creator`) |
| `POST` | `/api/login` | Tidak | Publik | Login dengan email dan password, mengembalikan token JWT |
| `GET` | `/api/me` | Ya (Bearer) | `user`, `creator` | Mengambil profil pengguna yang sedang login |
| `POST` | `/api/logout` | Ya (Bearer) | `user`, `creator` | Menonaktifkan token JWT saat ini |
| `GET` | `/api/media` | Tidak | Publik | Menampilkan daftar media (filter `?title=` dan `?type=`) |
| `GET` | `/api/media/{media}` | Tidak | Publik | Menampilkan detail media beserta `cover_url` dan pengoleksi |
| `GET` | `/api/my-collection` | Ya (Bearer) | `user`, `creator` | Menampilkan koleksi pribadi pengguna yang sedang login |
| `POST` | `/api/my-collection` | Ya (Bearer) | `user`, `creator` | Menambahkan media ke koleksi pribadi (`attach`) |
| `DELETE` | `/api/my-collection/{media}` | Ya (Bearer) | `user`, `creator` | Menghapus media dari koleksi pribadi (`detach`) |
| `GET` | `/api/users` | Ya (Bearer) | `user`, `creator` | Menampilkan daftar pengguna |
| `GET` | `/api/users/{user}` | Ya (Bearer) | `user`, `creator` | Menampilkan detail satu pengguna |
| `GET` | `/api/creator/media` | Ya (Bearer) | `creator` | Menampilkan daftar konten milik creator yang sedang login |
| `POST` | `/api/creator/media` | Ya (Bearer) | `creator` | Membuat konten baru dan mengunggah gambar cover (`FormData`) |
| `GET` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Menampilkan detail konten milik creator |
| `PUT` / `PATCH` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Mengubah data konten milik creator (mendukung `_method=PATCH`) |
| `POST` | `/api/creator/media/{media}/cover` | Ya (Bearer) | `creator` | Mengunggah atau mengganti gambar cover (`jpg/jpeg/png/webp`, maks 2 MB) |
| `DELETE` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Menghapus konten dan gambar cover dari storage |
| `POST` | `/api/media` | Ya (Bearer) | `creator` | Menambahkan media ke katalog utama |
| `PUT` / `PATCH` | `/api/media/{media}` | Ya (Bearer) | `creator` | Memperbarui data media di katalog utama |
| `DELETE` | `/api/media/{media}` | Ya (Bearer) | `creator` | Menghapus media dari katalog utama |

## Pengujian API (Postman & PHPUnit)

- **Postman**: Impor file `postman/FlipPlay_Modul5.postman_collection.json` ke Postman dan jalankan berurutan dari Folder 1 hingga Folder 5.
- **PHPUnit**: Jalankan `php artisan test` di root folder project.

## Kesiapan Deploy (Opsional)

- **Backend (Railway)**: Set `APP_ENV=production`, `APP_DEBUG=false`, generate ulang `APP_KEY` dan `JWT_SECRET`, jalankan `php artisan migrate --force` dan `php artisan storage:link`, serta tambahkan domain frontend di `config/cors.php`.
- **Frontend (Vercel)**: Hubungkan folder `frontend/`, ubah `API_BASE_URL` di `frontend/config.js` ke URL backend production.
