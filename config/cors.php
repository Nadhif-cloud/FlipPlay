<?php // Konfigurasi CORS lokal dan production untuk mengatur origin frontend yang boleh mengakses API FlipPlay.

$frontendOrigins = array_filter(array_map(
    static fn (string $origin): string => rtrim(trim($origin), '/'),
    explode(',', (string) env('CORS_ALLOWED_ORIGINS', ''))
));

$singleFrontend = rtrim(trim((string) env('FRONTEND_URL', '')), '/');
if ($singleFrontend !== '') {
    $frontendOrigins[] = $singleFrontend;
}

$defaultOrigins = [
    'http://localhost:3000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5500',
    'http://localhost:5500',
    'http://localhost:8000',
    'http://127.0.0.1:8000',
];

$originPatterns = array_filter(array_map(
    static fn (string $pattern): string => trim($pattern),
    explode(',', (string) env('CORS_ALLOWED_ORIGIN_PATTERNS', env('APP_ENV') === 'production' ? '#^https://[a-z0-9-]+\.vercel\.app$#i' : ''))
));

return [
    // Daftar jalur API dan aset storage publik yang memakai aturan CORS.
    'paths' => ['api/*', 'storage/*'],

    // Izinkan semua method HTTP (GET, POST, PUT, PATCH, DELETE, OPTIONS).
    'allowed_methods' => ['*'],

    // Gabungan origin lokal dan origin frontend production dari environment variable.
    'allowed_origins' => array_values(array_unique(array_merge($defaultOrigins, $frontendOrigins))),

    // Izinkan pola domain preview/production Vercel saat berjalan di production.
    'allowed_origins_patterns' => array_values($originPatterns),

    // Izinkan semua header termasuk Authorization Bearer Token dan Content-Type.
    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    // Mengizinkan browser mengirim header kredensial bersamaan dengan request API.
    'supports_credentials' => true,
];
