<?php // Konfigurasi CORS untuk mengatur origin frontend yang diizinkan mengakses API FlipPlay.

return [
    // Daftar jalur API dan aset storage publik yang memakai aturan CORS.
    'paths' => ['api/*', 'storage/*'],

    // Izinkan semua method HTTP (GET, POST, PUT, PATCH, DELETE, OPTIONS).
    'allowed_methods' => ['*'],

    // Daftar origin frontend yang boleh mengakses backend API lintas port.
    'allowed_origins' => [
        'http://localhost:3000',
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://127.0.0.1:5500',
        'http://localhost:5500',
        'http://localhost:8000',
        'http://127.0.0.1:8000',
    ],

    'allowed_origins_patterns' => [],

    // Izinkan semua header termasuk Authorization Bearer Token dan Content-Type.
    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    // Mengizinkan browser mengirim header kredensial bersamaan dengan request API.
    'supports_credentials' => true,
];
