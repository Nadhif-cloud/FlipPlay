<?php // Pintu masuk utama seluruh request HTTP yang menuju server Laravel.

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

// Cek apakah aplikasi sedang dalam mode maintenance.
if (file_exists($maintenance = __DIR__.'/../storage/framework/maintenance.php')) {
    require $maintenance;
}

// Muat autoloader Composer.
require __DIR__.'/../vendor/autoload.php';

// Jalankan aplikasi Laravel dan tangani request yang masuk.
$app = require_once __DIR__.'/../bootstrap/app.php';

$app->handleRequest(Request::capture());
