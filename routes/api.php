<?php // Mendaftarkan endpoint publik, protected JWT, fitur khusus user (folder & rating), dan Creator Studio.

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CollectionFolderController;
use App\Http\Controllers\CreatorStudioController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\RatingController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

// Public route: dapat diakses siapa saja tanpa login dan tanpa token JWT.
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::get('/media', [MediaController::class, 'index']);
Route::get('/media/{media}', [MediaController::class, 'show']);
Route::get('/media/{media}/ratings', [RatingController::class, 'index']);

// Protected route umum: wajib login JWT (berlaku untuk role user maupun creator).
Route::middleware('auth:api')->group(function (): void {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::apiResource('users', UserController::class)->only(['index', 'show']);
    Route::get('/users/{user}/collection', [UserController::class, 'collection']);
});

// Fitur khusus role user: koleksi pribadi, folder koleksi kustom, dan pemberian rating bintang.
Route::middleware(['auth:api', 'role:user'])->group(function (): void {
    Route::get('/my-collection', [UserController::class, 'myCollection']);
    Route::post('/my-collection', [UserController::class, 'addToMyCollection']);
    Route::delete('/my-collection/{media}', [UserController::class, 'removeFromMyCollection']);

    // Kelola folder koleksi pribadi milik user.
    Route::get('/folders', [CollectionFolderController::class, 'index']);
    Route::post('/folders', [CollectionFolderController::class, 'store']);
    Route::patch('/folders/{folder}', [CollectionFolderController::class, 'update']);
    Route::delete('/folders/{folder}', [CollectionFolderController::class, 'destroy']);
    Route::post('/folders/{folder}/media', [CollectionFolderController::class, 'addMedia']);
    Route::delete('/folders/{folder}/media/{media}', [CollectionFolderController::class, 'removeMedia']);

    // Memberi atau menghapus rating 1 sampai 5 bintang (creator diblokir agar tidak menilai karya sendiri).
    Route::post('/media/{media}/ratings', [RatingController::class, 'store']);
    Route::delete('/media/{media}/ratings', [RatingController::class, 'destroy']);

    // Endpoint koleksi berbasis ID user lanjutan Modul 4.
    Route::post('/users/{user}/collection', [UserController::class, 'addToCollection']);
    Route::delete('/users/{user}/collection/{media}', [UserController::class, 'removeFromCollection']);
});

// Fitur khusus role creator: Creator Studio CRUD konten, unggah gambar cover, dan tulis katalog.
Route::middleware(['auth:api', 'role:creator'])->group(function (): void {
    Route::prefix('creator')->name('creator.')->group(function (): void {
        Route::apiResource('media', CreatorStudioController::class)->parameters([
            'media' => 'media',
        ]);
        Route::post('/media/{media}/cover', [CreatorStudioController::class, 'uploadCover']);
    });

    Route::post('/media', [MediaController::class, 'store']);
    Route::match(['put', 'patch'], '/media/{media}', [MediaController::class, 'update']);
    Route::delete('/media/{media}', [MediaController::class, 'destroy']);
});
