<?php // Mendaftarkan seluruh endpoint publik, protected JWT, dan Creator Studio khusus role creator.

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CreatorStudioController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

// Public route: dapat diakses siapa saja tanpa login dan tanpa token JWT.
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::get('/media', [MediaController::class, 'index']);
Route::get('/media/{media}', [MediaController::class, 'show']);

// Protected route: wajib membawa Bearer Token JWT (boleh diakses role user maupun creator).
Route::middleware('auth:api')->group(function (): void {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Koleksi pribadi otomatis mengikuti identitas pengguna dari token JWT.
    Route::get('/my-collection', [UserController::class, 'myCollection']);
    Route::post('/my-collection', [UserController::class, 'addToMyCollection']);
    Route::delete('/my-collection/{media}', [UserController::class, 'removeFromMyCollection']);

    // Endpoint pengguna dan koleksi lanjutan dari Modul 4 yang kini diproteksi JWT.
    Route::apiResource('users', UserController::class)->only(['index', 'show']);
    Route::get('/users/{user}/collection', [UserController::class, 'collection']);
    Route::post('/users/{user}/collection', [UserController::class, 'addToCollection']);
    Route::delete('/users/{user}/collection/{media}', [UserController::class, 'removeFromCollection']);
});

// Creator Studio & pengelolaan katalog: wajib login JWT dan khusus role creator.
Route::middleware(['auth:api', 'role:creator'])->group(function (): void {
    // Fitur Creator Studio untuk mengelola karya konten beserta unggah gambar cover.
    Route::prefix('creator')->name('creator.')->group(function (): void {
        Route::apiResource('media', CreatorStudioController::class)->parameters([
            'media' => 'media',
        ]);
        Route::post('/media/{media}/cover', [CreatorStudioController::class, 'uploadCover']);
    });

    // Operasi tulis katalog utama juga dibatasi hanya untuk role creator.
    Route::post('/media', [MediaController::class, 'store']);
    Route::match(['put', 'patch'], '/media/{media}', [MediaController::class, 'update']);
    Route::delete('/media/{media}', [MediaController::class, 'destroy']);
});
