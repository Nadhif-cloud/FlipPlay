<?php // Pengujian otomatis seluruh fitur Modul 4 dan Modul 5 (JWT, Middleware, Role, Creator Studio, File Upload, dan CORS).

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class FlipPlayApiTest extends TestCase
{
    use RefreshDatabase;

    private function createAccount(string $role = 'user', string $email = 'user@flipplay.test'): User
    {
        return User::create([
            'name' => ucfirst($role) . ' Test',
            'username' => str_replace(['@', '.'], '_', $email),
            'email' => $email,
            'password' => Hash::make('password123'),
            'role' => $role,
        ]);
    }

    private function resetJwtGuard(): void
    {
        auth('api')->forgetUser();
        app('tymon.jwt')->unsetToken();
    }

    private function loginAndGetToken(string $email): string
    {
        $response = $this->postJson('/api/login', [
            'email' => $email,
            'password' => 'password123',
        ])->assertStatus(200);

        // Reset cache token di singleton guard agar pengujian banyak user dalam satu proses akurat.
        $this->resetJwtGuard();

        return (string) $response->json('token');
    }

    public function test_jwt_auth_flow_register_login_me_and_logout(): void
    {
        // Uji endpoint register (public route) membuat akun baru dan mengembalikan 201.
        $this->postJson('/api/register', [
            'name' => 'Budi Santoso',
            'username' => 'budisantoso',
            'email' => 'budi@flipplay.test',
            'password' => 'rahasia123',
            'role' => 'user',
        ])
            ->assertStatus(201)
            ->assertJsonPath('user.email', 'budi@flipplay.test')
            ->assertJsonPath('user.role', 'user')
            ->assertJsonMissingPath('user.password');

        // Akses /api/me tanpa token harus ditolak 401 oleh middleware auth:api.
        $this->getJson('/api/me')->assertStatus(401);

        // Login gagal dengan password salah mengembalikan 401.
        $this->postJson('/api/login', [
            'email' => 'budi@flipplay.test',
            'password' => 'salah123',
        ])->assertStatus(401);

        // Login berhasil mengembalikan token JWT.
        $loginResponse = $this->postJson('/api/login', [
            'email' => 'budi@flipplay.test',
            'password' => 'rahasia123',
        ])
            ->assertStatus(200)
            ->assertJsonStructure(['message', 'user', 'token', 'token_type']);

        $token = $loginResponse->json('token');

        // Akses /api/me dengan Bearer Token mengembalikan profil pengguna aktif.
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/me')
            ->assertStatus(200)
            ->assertJsonPath('user.email', 'budi@flipplay.test');

        // Logout menonaktifkan token JWT sehingga tidak bisa dipakai lagi.
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/logout')
            ->assertStatus(200);

        $this->flushHeaders();
        $this->resetJwtGuard();
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/me')
            ->assertStatus(401);
    }

    public function test_public_routes_and_protected_collection_routes(): void
    {
        $creator = $this->createAccount('creator', 'creator@flipplay.test');
        $user = $this->createAccount('user', 'user@flipplay.test');

        $frieren = Media::create([
            'user_id' => $creator->id,
            'title' => "Frieren: Beyond Journey's End",
            'type' => 'Anime',
            'genre' => 'Adventure, Fantasy',
            'creator' => 'Kanehito Yamada',
            'synopsis' => 'Perjalanan penyihir elf.',
            'total_units' => 28,
            'status' => 'Completed',
            'release_year' => 2023,
        ]);

        // Public route tetap bisa diakses tanpa token JWT.
        $this->getJson('/api/media')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');

        $this->getJson('/api/media?title=Frieren')
            ->assertStatus(200)
            ->assertJsonPath('data.0.title', "Frieren: Beyond Journey's End");

        $this->getJson("/api/media/{$frieren->id}")
            ->assertStatus(200)
            ->assertJsonPath('data.title', "Frieren: Beyond Journey's End");

        // Protected route koleksi harus ditolak 401 jika belum login.
        $this->getJson('/api/my-collection')->assertStatus(401);
        $this->postJson('/api/my-collection', ['media_id' => $frieren->id])->assertStatus(401);

        // Setelah login sebagai user, operasi koleksi pribadi berjalan normal.
        $userToken = $this->loginAndGetToken($user->email);

        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->postJson('/api/my-collection', ['media_id' => $frieren->id])
            ->assertStatus(200)
            ->assertJsonPath('data.collection_count', 1);

        // Menambahkan media yang sama dua kali tetap ditolak dengan 409 Conflict.
        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->postJson('/api/my-collection', ['media_id' => $frieren->id])
            ->assertStatus(409);

        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->getJson('/api/my-collection')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');

        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->deleteJson("/api/my-collection/{$frieren->id}")
            ->assertStatus(200)
            ->assertJsonPath('data.collection_count', 0);
    }

    public function test_role_based_access_blocks_regular_user_from_creator_studio(): void
    {
        $user = $this->createAccount('user', 'member@flipplay.test');
        $userToken = $this->loginAndGetToken($user->email);

        // Role user ditolak dengan 403 Forbidden saat mengakses Creator Studio maupun POST media.
        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->getJson('/api/creator/media')
            ->assertStatus(403);

        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->postJson('/api/creator/media', [
                'title' => 'Blue Period',
                'type' => 'Manga',
                'genre' => 'Drama',
                'creator' => 'Tsubasa Yamaguchi',
                'total_units' => 15,
                'status' => 'Ongoing',
            ])
            ->assertStatus(403);
    }

    public function test_creator_studio_crud_ownership_and_file_upload_validation(): void
    {
        Storage::fake('public');

        $creatorA = $this->createAccount('creator', 'creatora@flipplay.test');
        $creatorB = $this->createAccount('creator', 'creatorb@flipplay.test');
        $tokenA = $this->loginAndGetToken($creatorA->email);
        $tokenB = $this->loginAndGetToken($creatorB->email);

        // Validasi file upload gagal (422) jika file bukan gambar.
        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->post('/api/creator/media', [
                'title' => 'Dokumen Bukan Gambar',
                'type' => 'Manga',
                'genre' => 'Action',
                'creator' => 'Tester',
                'total_units' => 10,
                'status' => 'Ongoing',
                'cover' => UploadedFile::fake()->create('bukan-gambar.pdf', 100, 'application/pdf'),
            ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['cover']);

        // Validasi file upload gagal (422) jika ukuran gambar melebihi 2 MB (2048 KB).
        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->post('/api/creator/media', [
                'title' => 'Gambar Terlalu Besar',
                'type' => 'Anime',
                'genre' => 'Fantasy',
                'creator' => 'Tester',
                'total_units' => 12,
                'status' => 'Ongoing',
                'cover' => UploadedFile::fake()->image('besar.jpg')->size(3000),
            ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['cover']);

        // Buat konten di Creator Studio lengkap dengan unggahan gambar cover valid.
        $createResponse = $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->post('/api/creator/media', [
                'title' => 'Blue Period',
                'type' => 'Manga',
                'genre' => 'Drama, Slice of Life',
                'creator' => 'Tsubasa Yamaguchi',
                'synopsis' => 'Siswa SMA menemukan hasrat melukis.',
                'total_units' => 15,
                'status' => 'Ongoing',
                'release_year' => 2017,
                'cover' => UploadedFile::fake()->image('blue-period.jpg', 400, 600),
            ], ['Accept' => 'application/json'])
            ->assertStatus(201)
            ->assertJsonPath('data.title', 'Blue Period')
            ->assertJsonPath('data.user_id', $creatorA->id);

        $mediaId = $createResponse->json('data.id');
        $firstCoverPath = $createResponse->json('data.cover_path');
        $this->assertNotNull($firstCoverPath);
        $this->assertStringContainsString('/storage/covers/', (string) $createResponse->json('data.cover_url'));
        Storage::disk('public')->assertExists($firstCoverPath);

        // Creator B tidak boleh mengubah atau menghapus konten milik Creator A (403 Forbidden).
        $this->resetJwtGuard();
        $this->withHeader('Authorization', "Bearer {$tokenB}")
            ->patchJson("/api/creator/media/{$mediaId}", ['total_units' => 20])
            ->assertStatus(403);

        // Creator A dapat melihat daftar kontennya, memperbarui teks, dan mengganti cover.
        $this->resetJwtGuard();
        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->getJson('/api/creator/media')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');

        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->patchJson("/api/creator/media/{$mediaId}", ['total_units' => 16])
            ->assertStatus(200)
            ->assertJsonPath('data.total_units', 16);

        $uploadResponse = $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->post("/api/creator/media/{$mediaId}/cover", [
                'cover' => UploadedFile::fake()->image('cover-baru.png', 500, 700),
            ], ['Accept' => 'application/json'])
            ->assertStatus(200);

        $newCoverPath = $uploadResponse->json('cover_path');
        Storage::disk('public')->assertMissing($firstCoverPath);
        Storage::disk('public')->assertExists($newCoverPath);

        // Menghapus konten di Creator Studio ikut menghapus gambar cover dari storage.
        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->deleteJson("/api/creator/media/{$mediaId}")
            ->assertStatus(200);

        Storage::disk('public')->assertMissing($newCoverPath);
        $this->assertDatabaseMissing('media', ['id' => $mediaId]);
    }

    public function test_cors_headers_allow_configured_frontend_origin(): void
    {
        $this->withHeader('Origin', 'http://localhost:5173')
            ->getJson('/api/media')
            ->assertStatus(200)
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173')
            ->assertHeader('Access-Control-Allow-Credentials', 'true');
    }

    public function test_user_can_manage_collection_folders_and_ratings_while_creator_is_blocked(): void
    {
        $creator = $this->createAccount('creator', 'studio@flipplay.test');
        $user = $this->createAccount('user', 'penonton@flipplay.test');

        $media = Media::create([
            'user_id' => $creator->id,
            'title' => 'Vinland Saga',
            'type' => 'Anime',
            'genre' => 'Action, Drama',
            'creator' => 'Makoto Yukimura',
            'synopsis' => 'Kisah Thorfinn di era Nordik.',
            'total_units' => 24,
            'status' => 'Completed',
            'release_year' => 2019,
        ]);

        $creatorToken = $this->loginAndGetToken($creator->email);
        $userToken = $this->loginAndGetToken($user->email);

        // Role creator ditolak 403 saat mencoba membuat folder pribadi atau memberi rating sendiri.
        $this->withHeader('Authorization', "Bearer {$creatorToken}")
            ->postJson('/api/folders', ['name' => 'Folder Creator'])
            ->assertStatus(403);

        $this->resetJwtGuard();
        $this->withHeader('Authorization', "Bearer {$creatorToken}")
            ->postJson("/api/media/{$media->id}/ratings", ['score' => 5])
            ->assertStatus(403);

        // Role user dapat membuat folder, memasukkan media, mencegah duplikat (409), dan menghapusnya.
        $this->resetJwtGuard();
        $folderRes = $this->withHeader('Authorization', "Bearer {$userToken}")
            ->postJson('/api/folders', [
                'name' => 'Favorit 2026',
                'description' => 'Tontonan pilihan terbaik.',
            ])
            ->assertStatus(201)
            ->assertJsonPath('data.name', 'Favorit 2026');

        $folderId = $folderRes->json('data.id');

        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->postJson("/api/folders/{$folderId}/media", ['media_id' => $media->id])
            ->assertStatus(200)
            ->assertJsonPath('data.media_count', 1);

        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->postJson("/api/folders/{$folderId}/media", ['media_id' => $media->id])
            ->assertStatus(409);

        // Role user dapat memberi rating valid (1-5) dan menolak skor di luar batas (422).
        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->postJson("/api/media/{$media->id}/ratings", ['score' => 6])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['score']);

        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->postJson("/api/media/{$media->id}/ratings", [
                'score' => 5,
                'review' => 'Cerita yang sangat berkesan.',
            ])
            ->assertStatus(200)
            ->assertJsonPath('summary.average_rating', 5);

        $this->getJson("/api/media/{$media->id}")
            ->assertStatus(200)
            ->assertJsonPath('data.average_rating', 5)
            ->assertJsonPath('data.ratings_count', 1);

        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->deleteJson("/api/media/{$media->id}/ratings")
            ->assertStatus(200);

        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->deleteJson("/api/folders/{$folderId}")
            ->assertStatus(200);
    }

    public function test_user_login_handles_mixed_case_email_and_whitespace_in_sqlite(): void
    {
        // Registrasi akun user dengan huruf kapital campur dan spasi di sekitar email.
        $this->postJson('/api/register', [
            'name' => 'Alya Campur',
            'username' => 'alyacampur',
            'email' => '  Alya.Campur@FlipPlay.Test  ',
            'password' => 'rahasia123',
            'role' => 'user',
        ])
            ->assertStatus(201)
            ->assertJsonPath('user.email', 'alya.campur@flipplay.test');

        // Login memakai kapitalisasi berbeda tetap berhasil dan mengeluarkan token JWT.
        $loginResponse = $this->postJson('/api/login', [
            'email' => ' ALYA.CAMPUR@flipplay.test ',
            'password' => 'rahasia123',
        ])
            ->assertStatus(200)
            ->assertJsonPath('user.role', 'user');

        $token = (string) $loginResponse->json('token');

        $this->resetJwtGuard();
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/folders')
            ->assertStatus(200);
    }

    public function test_root_status_and_public_storage_fallback_route_work_for_production_deploy(): void
    {
        Storage::fake('public');

        $this->getJson('/')
            ->assertStatus(200)
            ->assertJsonPath('status', 'ok');

        Storage::disk('public')->put('covers/demo-cover.png', 'fake-image-bytes');

        $this->get('/storage/covers/demo-cover.png')
            ->assertStatus(200)
            ->assertHeader('Access-Control-Allow-Origin', '*');

        $this->get('/storage/covers/tidak-ada.png')
            ->assertStatus(404);
    }
}
