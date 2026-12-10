<?php // Konfigurasi JWT untuk secret key, masa aktif token, algoritma, dan blacklist logout.
// Bagian dari package tymon/jwt-auth (c) Sean Tymon.

return [
    // Secret key dari file .env yang dipakai menandatangani token JWT.
    'secret' => env('JWT_SECRET'),

    // Kunci asimetris opsional jika memakai algoritma RSA atau ECDSA.
    'keys' => [
        'public' => env('JWT_PUBLIC_KEY'),
        'private' => env('JWT_PRIVATE_KEY'),
        'passphrase' => env('JWT_PASSPHRASE'),
    ],

    // Masa berlaku token JWT dalam satuan menit (default 60 menit).
    'ttl' => env('JWT_TTL', 60),

    // Batas waktu refresh token dalam satuan menit (default 2 minggu).
    'refresh_ttl' => env('JWT_REFRESH_TTL', 20160),

    // Algoritma hashing untuk signature token JWT.
    'algo' => env('JWT_ALGO', Tymon\JWTAuth\Providers\JWT\Provider::ALGO_HS256),

    // Daftar claim wajib yang harus ada di dalam payload token.
    'required_claims' => [
        'iss',
        'iat',
        'exp',
        'nbf',
        'sub',
        'jti',
    ],

    'persistent_claims' => [],

    'lock_subject' => true,

    'leeway' => env('JWT_LEEWAY', 0),

    // Mengaktifkan blacklist agar token yang sudah logout tidak bisa dipakai lagi.
    'blacklist_enabled' => env('JWT_BLACKLIST_ENABLED', true),

    'blacklist_grace_period' => env('JWT_BLACKLIST_GRACE_PERIOD', 0),

    'decrypt_cookies' => false,

    // Provider internal untuk pembuatan token, autentikasi, dan penyimpanan blacklist.
    'providers' => [
        'jwt' => Tymon\JWTAuth\Providers\JWT\Lcobucci::class,
        'auth' => Tymon\JWTAuth\Providers\Auth\Illuminate::class,
        'storage' => Tymon\JWTAuth\Providers\Storage\Illuminate::class,
    ],
];
