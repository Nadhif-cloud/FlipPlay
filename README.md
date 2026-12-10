# FlipPlay REST API (Demo Modul 4 & Modul 5 Pemrograman Web)

FlipPlay REST API adalah layanan backend Laravel + SQLite untuk katalog media (`Anime`, `Manga`, `Movie`), koleksi pribadi pengguna, autentikasi berbasis **JWT (`tymon/jwt-auth`)**, otorisasi berbasis role (**RBAC**: `user` dan `creator`), fitur **Creator Studio** (CRUD konten beserta unggah file cover), penyimpanan publik (`storage:link`), serta konfigurasi **CORS**.

## Cara Menjalankan Project

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan jwt:secret
php artisan storage:link
php artisan migrate:fresh --seed
php artisan serve
```

Server berjalan di `http://127.0.0.1:8000`. Database SQLite tersedia di `database/database.sqlite` dan dapat dibuka langsung menggunakan **DB Browser for SQLite**.

## Akun Demo Siap Pakai (Hasil Seeder)

| Nama | Email | Password | Role | Kegunaan Saat Demo |
| :--- | :--- | :--- | :--- | :--- |
| Nadif Creator | `creator@flipplay.test` | `password123` | `creator` | Menguji Creator Studio CRUD dan unggah file cover |
| Alya User | `user@flipplay.test` | `password123` | `user` | Menguji koleksi pribadi dan penolakan `403 Forbidden` di Creator Studio |
| Rizky Creator | `rizky@flipplay.test` | `password123` | `creator` | Menguji pembatasan kepemilikan karya antar creator |

## Pembagian Endpoint API

### 1. Public Route (Tanpa Token JWT)
| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `POST` | `/api/register` | Registrasi akun baru (`role` opsional: `user` atau `creator`) |
| `POST` | `/api/login` | Login dan mendapatkan Bearer Token JWT |
| `GET` | `/api/media` | Daftar seluruh katalog media (mendukung filter `?title=` dan `?type=`) |
| `GET` | `/api/media/{media}` | Detail satu media beserta `cover_url` dan pengoleksinya |

### 2. Protected Route (Wajib Bearer Token JWT: `middleware('auth:api')`)
| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `GET` | `/api/me` | Menampilkan profil pengguna yang sedang login |
| `POST` | `/api/logout` | Menonaktifkan token JWT saat ini |
| `GET` | `/api/my-collection` | Menampilkan koleksi pribadi pengguna yang sedang login |
| `POST` | `/api/my-collection` | Menambahkan media ke koleksi pribadi (`attach`, proteksi duplikat `409`) |
| `DELETE` | `/api/my-collection/{media}` | Menghapus media dari koleksi pribadi (`detach`) |

### 3. Creator Studio & Manajemen Konten (`middleware(['auth:api', 'role:creator'])`)
| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `GET` | `/api/creator/media` | Daftar konten karya creator yang sedang login |
| `POST` | `/api/creator/media` | Membuat konten baru sekaligus unggah gambar `cover` (`multipart/form-data`) |
| `GET` | `/api/creator/media/{media}` | Detail satu konten milik creator |
| `PUT` / `PATCH` | `/api/creator/media/{media}` | Mengubah data konten milik creator |
| `POST` | `/api/creator/media/{media}/cover` | Mengunggah atau mengganti gambar cover (`jpg/jpeg/png/webp`, maks `2 MB`) |
| `DELETE` | `/api/creator/media/{media}` | Menghapus konten beserta file gambar cover-nya dari storage |

## Pengujian via Postman & CORS

1. Impor file `postman/FlipPlay_Modul5.postman_collection.json` ke aplikasi Postman.
2. Jalankan berurutan dari **Folder 1** sampai **Folder 5**. Token hasil login otomatis tersimpan ke variabel koleksi `{{creator_token}}` dan `{{user_token}}`.
3. Untuk pengujian unggah file di Folder 4 (`4.1` dan `4.4`), pilih gambar contoh `postman/sample-cover.png` pada kolom `cover`, lalu buka nilai `cover_url` dari respons JSON di browser untuk memastikan gambar dapat diakses melalui URL publik.
4. Konfigurasi CORS tersimpan di `config/cors.php` untuk mengizinkan akses lintas origin (misalnya frontend di `http://localhost:5173` atau `http://localhost:3000`).
