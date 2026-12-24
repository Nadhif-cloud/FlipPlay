<?php // Konfigurasi disk penyimpanan file (local privat, public untuk unggahan, dan s3).

return [
    'default' => env('FILESYSTEM_DISK', 'local'),

    // Disk public menyimpan file unggahan agar bisa diakses lewat URL /storage.
    'disks' => [
        'local' => [
            'driver' => 'local',
            'root' => storage_path('app/private'),
            // Matikan signed route bawaan /storage agar fallback cover publik di routes/web.php bisa melayani file.
            'serve' => false,
            'throw' => false,
            'report' => false,
        ],

        'public' => [
            'driver' => 'local',
            'root' => storage_path('app/public'),
            'url' => rtrim(env('APP_URL', 'http://localhost'), '/').'/storage',
            'visibility' => 'public',
            'throw' => false,
            'report' => false,
        ],

        's3' => [
            'driver' => 's3',
            'key' => env('AWS_ACCESS_KEY_ID'),
            'secret' => env('AWS_SECRET_ACCESS_KEY'),
            'region' => env('AWS_DEFAULT_REGION'),
            'bucket' => env('AWS_BUCKET'),
            'url' => env('AWS_URL'),
            'endpoint' => env('AWS_ENDPOINT'),
            'use_path_style_endpoint' => env('AWS_USE_PATH_STYLE_ENDPOINT', false),
            'throw' => false,
            'report' => false,
        ],
    ],

    // Tautan symlink yang dibuat oleh perintah php artisan storage:link.
    'links' => [
        public_path('storage') => storage_path('app/public'),
    ],
];
