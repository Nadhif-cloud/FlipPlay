<?php // Migration tambahan untuk menambahkan kolom password dan role ke tabel users.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Menyimpan password terenkripsi dan peran pengguna (user atau creator).
            $table->string('password')->nullable()->after('email');
            $table->string('role', 20)->default('user')->after('password');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['password', 'role']);
        });
    }
};
