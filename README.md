# FlipPlay Cinema Hub (REST API + Frontend Terintegrasi Modul 1 sampai 6)

FlipPlay adalah platform katalog Anime, Manga, dan Movie bergaya sinema yang dibangun bertahap dari Modul 1 sampai Modul 6. Backend memakai Laravel dan SQLite dengan autentikasi JWT serta otorisasi berbasis role (`user` dan `creator`). Frontend berdiri terpisah di folder `frontend/` dan berkomunikasi langsung dengan backend melalui `fetch`, `FormData`, dan konfigurasi CORS.

## Tautan Production (Live)

- **Frontend (Vercel)**: https://flipplay-web.vercel.app
- **Backend API (Wasmer)**: https://flipplay.wasmer.app
- **Cek Katalog Publik**: https://flipplay.wasmer.app/api/media

## Perjalanan Pengembangan (Modul 1 sampai Modul 6)

1. **Modul 1 (Fondasi Antarmuka)**: Perancangan katalog anime/manga responsif beserta struktur kartu dan navigasi.
2. **Modul 2 (Integrasi Public API)**: Penambahan fitur **The Vibe Grid** yang mengambil data anime populer secara langsung dari Kitsu API lengkap dengan pencarian, filter genre, pagination, dan modal detail.
3. **Modul 3 (Pemodelan OOP)**: Perancangan entitas `Media` dan `User` beserta enkapsulasi format satuan (`Episode`, `Volume`, `Menit`) dan koleksi media pribadi.
4. **Modul 4 (REST API & Eloquent ORM)**: Migrasi logika OOP ke Laravel + database SQLite (`users`, `media`, `media_user`), CRUD lengkap, Form Request Validation (`422`), API Resource (`whenLoaded`), dan custom action koleksi (`attach`/`detach`).
5. **Modul 5 (Keamanan API & File Upload)**: Penambahan autentikasi JWT (`register`, `login`, `me`, `logout`), middleware `auth:api` dan `role`, fitur **Creator Studio** khusus role `creator`, validasi & unggah gambar cover ke storage publik, serta konfigurasi CORS.
6. **Modul 6 (Integrasi Frontend, Fitur Lanjutan, Dokumentasi & Deploy)**: Penggabungan seluruh alur API ke antarmuka Twilight Liquid-Glass dengan penyimpanan token di `localStorage`, menu & route guard sesuai role, unggah file `FormData`, loading & error state, tambahan fitur **Folder Koleksi** dan **Rating 1 sampai 5 Bintang**, dokumentasi lengkap, serta deployment ke Wasmer dan Vercel.

## Struktur Folder Project

```text
FlipPlay/
├── app/
│   ├── Http/
│   │   ├── Controllers/          # Auth, Media, User, CollectionFolder, Rating, CreatorStudio
│   │   ├── Middleware/           # RoleMiddleware (pembatasan 403 berbasis role)
│   │   ├── Requests/             # Validasi input (Login, Register, Media, Folder, Rating, Cover)
│   │   └── Resources/            # Format JSON konsisten (MediaResource, UserResource, dll.)
│   ├── Models/                   # User, Media, CollectionFolder, Rating
│   └── Providers/                # AppServiceProvider (HTTPS production & auto-init SQLite)
├── config/                       # auth.php, jwt.php, cors.php, cache.php, session.php, database.php
├── database/
│   ├── migrations/               # Skema tabel users, media, media_user, folders, ratings
│   ├── seeders/DatabaseSeeder.php# 4 akun demo, 15 katalog bergambar, folder, dan rating awal
│   └── database.sqlite           # File database SQLite lokal
├── frontend/
│   ├── assets/flipplay-logo.svg  # Logo kustom FlipPlay
│   ├── config.js                 # Base URL API terpusat (otomatis lokal vs production)
│   ├── .env.example              # Contoh konfigurasi Base URL API frontend
│   ├── index.html                # Struktur halaman dan 4 modal interaktif
│   ├── styles.css                # Gaya Twilight Liquid-Glass dan layout responsif
│   ├── app.js                    # Logika fetch API, JWT, RBAC UI, FormData, dan Vibe Grid
│   └── vercel.json               # Konfigurasi hosting statis Vercel
├── postman/                      # Koleksi Postman siap impor untuk pengujian API
├── routes/
│   ├── api.php                   # Daftar public route, protected JWT, role user, role creator
│   └── web.php                   # Status API (/) dan fallback penyajian /storage/{path}
├── storage/app/public/covers/    # Folder penyimpanan file gambar cover unggahan creator
└── tests/Feature/                # Pengujian otomatis PHPUnit (9 test, 95 assertion)
```

## Alur Lengkap Project (Dari Awal sampai Akhir)

### Tahap 1: Pengunjung Membuka Halaman Utama (Public Route)
1. Saat browser membuka halaman utama, `frontend/app.js` membaca `API_BASE_URL` dari `frontend/config.js` (otomatis `http://127.0.0.1:8000/api` di lokal dan `https://flipplay.wasmer.app/api` di Vercel).
2. Aplikasi memanggil `GET /api/media` tanpa token untuk menampilkan **Spotlight Hero**, rail **Pilihan Rating Tertinggi**, dan grid **Semua Katalog** lengkap dengan pencarian judul, filter jenis (`Anime`, `Manga`, `Movie`), serta urutan (`rating` atau `latest`).
3. Pada kondisi belum login, tombol navigasi **Koleksi & Folder** dan **Creator Studio** disembunyikan. Pengunjung tetap dapat membuka modal detail media untuk membaca sinopsis serta ulasan, dan menjelajahi tab **The Vibe Grid** (Kitsu Public API).

### Tahap 2: Registrasi, Login JWT, dan Penyimpanan Sesi
1. Pengunjung membuka modal **Daftar**, mengisi nama, username, email, password (minimal 6 karakter), dan memilih role (`user` atau `creator`), lalu mengirim `POST /api/register`.
2. Backend menormalisasi email ke huruf kecil tanpa spasi di `RegisterRequest`, mengenkripsi password dengan `Hash::make()`, lalu menyimpan akun ke tabel `users`. Jika input tidak valid, backend mengembalikan `422` dan frontend menampilkan pesan error di bawah setiap kolom.
3. Setelah mendaftar, pengguna masuk melalui tab **Masuk** (`POST /api/login`). Backend mencocokkan email secara case-insensitive (`LOWER(email)`) serta memverifikasi password, lalu mengeluarkan token JWT.
4. Frontend menyimpan token tersebut di `localStorage` (`flipplay_jwt_token`) lewat `saveToken()`. Setiap request berikutnya melalui `apiFetch()` otomatis melampirkan header `Authorization: Bearer <token>`.
5. Saat halaman dimuat ulang, `fetchCurrentUser()` memanggil `GET /api/me` untuk memastikan token masih valid dan langsung menyesuaikan tampilan menu sesuai role pengguna.

### Tahap 3: Alur Pengguna Role `user` (Koleksi, Folder, dan Rating)
1. Setelah login sebagai `user`, menu **Koleksi & Folder** muncul di navbar, sementara **Creator Studio** tetap disembunyikan dan diblokir oleh route guard frontend maupun middleware backend (`403 Forbidden`).
2. Di modal detail media, akun `user` dapat:
   - Memberi atau memperbarui **Rating 1 sampai 5 bintang** beserta ulasan singkat (`POST /api/media/{media}/ratings`) atau menghapus rating miliknya (`DELETE /api/media/{media}/ratings`). Rata-rata rating katalog langsung terhitung ulang dari database.
   - Menyimpan media ke koleksi umum (`POST /api/my-collection`). Jika media yang sama ditambahkan dua kali, API menolak dengan `409 Conflict` dan menampilkan pesan error yang jelas.
   - Memasukkan media ke folder pribadi tertentu (`POST /api/folders/{folder}/media`).
3. Di tab **Koleksi & Folder**, akun `user` dapat membuat folder baru (`POST /api/folders`), berpindah tab antar folder, mengeluarkan media dari koleksi/folder (`DELETE`), dan menghapus folder miliknya.
4. Di tab **The Vibe Grid**, user dapat menekan **Lihat Detail** pada anime Kitsu untuk melihat sinopsis, skor, trailer YouTube, atau klik **Cari di Katalog FlipPlay** untuk mengecek apakah judul tersebut sudah tersedia di database FlipPlay.

### Tahap 4: Alur Pengguna Role `creator` (Creator Studio & Upload File `FormData`)
1. Setelah login sebagai `creator`, menu **Creator Studio** muncul di navbar, sedangkan fitur **Koleksi & Folder** serta form rating dibatasi khusus `user` agar creator tidak menilai karyanya sendiri.
2. Di **Creator Studio**, aplikasi memanggil `GET /api/creator/media` untuk memuat daftar karya milik creator tersebut beserta total karya dan rata-rata rating dari penonton.
3. **Tambah konten + upload poster**: Creator mengisi formulir dan memilih gambar cover (`.jpg`, `.jpeg`, `.png`, `.webp`, maksimal 2 MB). Frontend membangun objek `FormData` dan mengirimnya lewat `POST /api/creator/media` sambil menampilkan loading state (`Mengunggah...`).
4. **Penyimpanan data & file di server**:
   - Data teks media (judul, jenis, genre, kreator, sinopsis, jumlah unit, status, tahun, `user_id`, dan `cover_path`) langsung tersimpan ke tabel `media` di database (`database/database.sqlite` di lokal atau SQLite server Wasmer di production).
   - File gambar cover disimpan ke folder `storage/app/public/covers/` dan diakses lewat URL publik `/storage/covers/<nama-file>` (pada production HTTPS, `Media::coverUrl` otomatis menghasilkan URL `https://...`).
5. **Edit dan hapus konten**:
   - Klik **Edit** mengisi ulang formulir; saat disimpan, frontend menambahkan `_method = PATCH` ke `FormData` (*method spoofing* Laravel) dan mengirim ke `POST /api/creator/media/{media}` agar PHP tetap dapat memproses upload file pada request update.
   - Klik **Hapus** memanggil `DELETE /api/creator/media/{media}`, menghapus baris dari database sekaligus menghapus file cover lama dari storage.
   - Creator tidak dapat mengubah atau menghapus karya creator lain (`ensureOwner()` menolak dengan `403 Forbidden`).
6. Di tab **The Vibe Grid**, khusus akun `creator` tersedia tombol **Salin ke Form Creator Studio** pada modal detail anime Kitsu untuk mengisi otomatis metadata anime ke formulir tambah konten.

### Tahap 5: Logout dan Penghentian Token JWT
1. Saat pengguna menekan **Keluar**, `handleLogout()` memanggil `POST /api/logout` dengan Bearer Token aktif sehingga server memasukkan token ke dalam blacklist JWT.
2. Frontend menghapus `flipplay_jwt_token` dari `localStorage`, mengosongkan state sesi, menyembunyikan seluruh menu terproteksi, dan mengembalikan tampilan ke Beranda.
3. Jika token lama dicoba dipakai kembali ke endpoint terproteksi seperti `/api/me`, `/api/folders`, atau `/api/creator/media`, server menolak dengan `401 Unauthorized`.

### Tahap 6: Penanganan Loading State dan Error
- Setiap proses pengambilan atau pengiriman data menampilkan spinner/teks loading (`Memuat...`, `Memproses...`, `Mengunggah...`) serta menonaktifkan tombol submit untuk mencegah pengiriman ganda.
- Respons error ditangani sesuai kode status: `401` (kredensial salah atau token hangus), `403` (akses role/kepemilikan ditolak), `409` (duplikat koleksi/folder), dan `422` (pesan validasi dipetakan tepat di bawah kolom input terkait).

## Batasan Hak Akses Role (RBAC)

| Peran | Akses yang Diizinkan | Batasan yang Ditolak |
| :--- | :--- | :--- |
| **Tamu (Publik)** | Jelajah Katalog, Spotlight, Detail Media, Lihat Ulasan, The Vibe Grid, Register, Login | Tidak bisa membuat folder/koleksi (`401`), memberi rating (`401`), atau membuka Creator Studio (`401`) |
| **User (`role: user`)** | Semua akses publik + `/api/me` + `/api/logout` + **Koleksi & Folder Pribadi** + **Rating 1 sampai 5 Bintang & Ulasan** | Tidak bisa membuka **Creator Studio** (`403 Forbidden`) atau menambah/ubah/hapus media katalog |
| **Creator (`role: creator`)** | Semua akses publik + `/api/me` + `/api/logout` + **Creator Studio** (CRUD karya sendiri, unggah/ganti poster cover, pantau rating & kolektor) | Tidak bisa mengubah karya creator lain (`403`), serta tidak dapat membuat folder koleksi atau memberi rating sendiri (`403`) |

## Teknologi yang Digunakan

- **Backend**: PHP 8.3+, Laravel Framework, SQLite (`database/database.sqlite`), `tymon/jwt-auth`
- **Frontend**: HTML5, CSS3 (Twilight Liquid-Glass, tipografi `Syne` + `Instrument Serif` + `Plus Jakarta Sans` + `JetBrains Mono`), Tailwind CSS CDN, Vanilla JavaScript ES Modules (`fetch` + `FormData`)
- **Pengujian & Deployment**: PHPUnit, Postman Collection, DB Browser for SQLite, Wasmer Edge (Backend), Vercel (Frontend)

## Cara Instalasi dan Menjalankan Lokal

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

### 2. Menjalankan Frontend (Port 5500)

Buka folder `frontend/` menggunakan Live Server (`http://127.0.0.1:5500`) atau perintah:

```powershell
php -S 127.0.0.1:5500 -t frontend
```

Base URL API diatur terpusat di `frontend/config.js` (contoh variabel tersedia di `frontend/.env.example`).

## Akun Demo (Hasil Seeder)

| Nama | Email | Password | Role |
| :--- | :--- | :--- | :--- |
| Nadif Creator | `creator@flipplay.test` | `password123` | `creator` |
| Alya User | `user@flipplay.test` | `password123` | `user` |
| Rizky Creator | `rizky@flipplay.test` | `password123` | `creator` |
| Dimas Penonton | `dimas@flipplay.test` | `password123` | `user` |

## Dokumentasi Endpoint API

Base URL lokal: `http://127.0.0.1:8000/api`  
Base URL production: `https://flipplay.wasmer.app/api`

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
1. Buka [wasmer.io](https://wasmer.io), masuk dengan GitHub, klik **Create App**, lalu impor repositori `Nadhif-cloud/FlipPlay` (branch `main`).
2. Tambahkan Environment Variables berikut di pengaturan aplikasi Wasmer:
   - `APP_ENV=production`
   - `APP_DEBUG=false`
   - `APP_KEY=` (dari `php artisan key:generate --show`)
   - `APP_URL=https://flipplay.wasmer.app`
   - `JWT_SECRET=` (kunci rahasia 64 karakter)
   - `DB_CONNECTION=sqlite`
   - `FRONTEND_URL=https://flipplay-web.vercel.app`
   - `CORS_ALLOWED_ORIGINS=https://flipplay-web.vercel.app`
3. Saat diakses pertama kali, `AppServiceProvider` otomatis membuat file SQLite, menjalankan migrasi, dan mengisi data awal (15 katalog, 4 akun demo, folder, serta rating).

### 2. Deploy Frontend ke Vercel
1. Pastikan `PRODUCTION_API_BASE_URL` di `frontend/config.js` mengarah ke `https://flipplay.wasmer.app/api`.
2. Deploy folder `frontend/` ke Vercel (Root Directory: `frontend`, Framework Preset: `Other`, Build Command kosong).
3. Pastikan URL Vercel (`https://flipplay-web.vercel.app`) terdaftar di `FRONTEND_URL` dan `CORS_ALLOWED_ORIGINS` backend Wasmer agar request lintas domain diizinkan oleh browser.
