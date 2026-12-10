<?php // Migration tambahan untuk menambahkan pemilik konten (user_id) dan path cover pada tabel media.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('media', function (Blueprint $table) {
            // Menghubungkan media ke akun creator pembuatnya dan menyimpan lokasi file gambar cover.
            $table->foreignId('user_id')->nullable()->after('id')->constrained('users')->nullOnDelete();
            $table->string('cover_path')->nullable()->after('release_year');
        });
    }

    public function down(): void
    {
        Schema::table('media', function (Blueprint $table) {
            $table->dropConstrainedForeignId('user_id');
            $table->dropColumn('cover_path');
        });
    }
};
