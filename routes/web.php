<?php // Route web untuk status server API serta fallback penyajian file cover dari storage publik tanpa bergantung symlink.

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

Route::get('/', function () {
    return response()->json([
        'app' => config('app.name'),
        'status' => 'ok',
        'message' => 'FlipPlay REST API aktif dan siap diakses.',
        'endpoints' => [
            'catalog' => url('/api/media'),
            'login' => url('/api/login'),
            'register' => url('/api/register'),
            'health' => url('/up'),
        ],
    ]);
});

// Fallback penyajian file unggahan /storage/* agar gambar cover tetap tampil di Wasmer Edge meski tanpa symlink.
Route::get('/storage/{path}', function (string $path) {
    $cleanPath = ltrim(str_replace(['..', '\\'], ['', '/'], $path), '/');
    $disk = Storage::disk('public');

    if ($cleanPath === '' || ! $disk->exists($cleanPath)) {
        abort(404);
    }

    return $disk->response($cleanPath, null, [
        'Cache-Control' => 'public, max-age=86400',
        'Access-Control-Allow-Origin' => '*',
    ]);
})->where('path', '.*');
