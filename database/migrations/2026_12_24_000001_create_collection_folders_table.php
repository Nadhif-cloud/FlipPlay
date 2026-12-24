<?php // Migration untuk membuat tabel folder koleksi pribadi milik user beserta pivot medianya.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('collection_folders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('name', 100);
            $table->string('description', 255)->nullable();
            $table->timestamps();

            // Satu user tidak boleh membuat dua folder dengan nama yang sama.
            $table->unique(['user_id', 'name']);
        });

        Schema::create('collection_folder_media', function (Blueprint $table) {
            $table->id();
            $table->foreignId('collection_folder_id')->constrained('collection_folders')->cascadeOnDelete();
            $table->foreignId('media_id')->constrained('media')->cascadeOnDelete();
            $table->timestamps();

            // Cegah media yang sama masuk dua kali ke dalam satu folder.
            $table->unique(['collection_folder_id', 'media_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('collection_folder_media');
        Schema::dropIfExists('collection_folders');
    }
};
