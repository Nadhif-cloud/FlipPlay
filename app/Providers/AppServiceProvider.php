<?php // Layanan global aplikasi: paksa HTTPS di production serta inisialisasi otomatis database dan folder cover saat deploy.

namespace App\Providers;

use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Throwable;

class AppServiceProvider extends ServiceProvider
{
    private static bool $bootstrapped = false;

    public function register(): void {}

    public function boot(): void
    {
        // Paksa skema HTTPS pada URL publik (termasuk cover_url) saat berjalan di server production.
        if (config('app.env') === 'production' || str_starts_with((string) config('app.url'), 'https://')) {
            URL::forceScheme('https');
        }

        if (self::$bootstrapped || $this->app->runningInConsole() || $this->app->environment('testing')) {
            return;
        }
        self::$bootstrapped = true;

        $this->ensureRuntimeStorageAndDatabase();
    }

    private function ensureRuntimeStorageAndDatabase(): void
    {
        $coversDir = storage_path('app/public/covers');
        if (! is_dir($coversDir)) {
            @mkdir($coversDir, 0775, true);
        }

        // Siapkan file database SQLite secara otomatis jika belum tersedia di lingkungan deploy.
        if (config('database.default') === 'sqlite') {
            $dbPath = (string) config('database.connections.sqlite.database');
            if ($dbPath !== '' && $dbPath !== ':memory:' && ! file_exists($dbPath)) {
                $dbDir = dirname($dbPath);
                if (! is_dir($dbDir)) {
                    @mkdir($dbDir, 0775, true);
                }
                @touch($dbPath);
            }
        }

        try {
            // Jalankan migrasi dan seeder awal sekali saja jika tabel users belum ada di server baru.
            if (! Schema::hasTable('users')) {
                Artisan::call('migrate', ['--force' => true]);
            }
            if (Schema::hasTable('users') && User::query()->count() === 0) {
                Artisan::call('db:seed', ['--force' => true]);
            }
        } catch (Throwable) {
            // Biarkan request tetap lanjut jika database belum siap pada tahap build awal.
        }
    }
}
