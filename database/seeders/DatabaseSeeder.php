<?php // Mengisi data awal akun creator, akun user, media katalog, dan koleksi ke database SQLite.

namespace Database\Seeders;

use App\Models\Media;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Akun creator utama siap dipakai login untuk mendemokan Creator Studio.
        $nadifCreator = User::create([
            'name' => 'Nadif Creator',
            'username' => 'nadifcreator',
            'email' => 'creator@flipplay.test',
            'password' => Hash::make('password123'),
            'role' => 'creator',
        ]);

        // Akun user biasa siap dipakai untuk menguji pembatasan role (403 Forbidden di Creator Studio).
        $alyaUser = User::create([
            'name' => 'Alya User',
            'username' => 'alyauser',
            'email' => 'user@flipplay.test',
            'password' => Hash::make('password123'),
            'role' => 'user',
        ]);

        // Akun creator kedua untuk membuktikan creator tidak bisa mengubah karya creator lain.
        $rizkyCreator = User::create([
            'name' => 'Rizky Creator',
            'username' => 'rizkycreator',
            'email' => 'rizky@flipplay.test',
            'password' => Hash::make('password123'),
            'role' => 'creator',
        ]);

        $frieren = Media::create([
            'user_id' => $nadifCreator->id,
            'title' => "Frieren: Beyond Journey's End",
            'type' => 'Anime',
            'genre' => 'Adventure, Fantasy, Drama',
            'creator' => 'Kanehito Yamada',
            'synopsis' => 'Penyihir elf menelusuri kembali arti kebersamaan setelah petualangan kelompok pahlawannya berakhir.',
            'total_units' => 28,
            'status' => 'Completed',
            'release_year' => 2023,
        ]);

        $spyFamily = Media::create([
            'user_id' => $nadifCreator->id,
            'title' => 'SPY x FAMILY',
            'type' => 'Anime',
            'genre' => 'Action, Comedy',
            'creator' => 'Tatsuya Endo',
            'synopsis' => 'Seorang mata-mata membentuk keluarga samaran untuk menjalankan misi perdamaian rahasia.',
            'total_units' => 37,
            'status' => 'Ongoing',
            'release_year' => 2022,
        ]);

        $witchHat = Media::create([
            'user_id' => $nadifCreator->id,
            'title' => 'Witch Hat Atelier',
            'type' => 'Manga',
            'genre' => 'Fantasy, Adventure',
            'creator' => 'Kamome Shirahama',
            'synopsis' => 'Coco mempelajari rahasia menggambar lingkaran sihir sebagai murid di bengkel penyihir Qifrey.',
            'total_units' => 13,
            'status' => 'Ongoing',
            'release_year' => 2016,
        ]);

        $dungeonMeshi = Media::create([
            'user_id' => $rizkyCreator->id,
            'title' => 'Delicious in Dungeon',
            'type' => 'Manga',
            'genre' => 'Adventure, Comedy, Fantasy',
            'creator' => 'Ryoko Kui',
            'synopsis' => 'Kelompok petualang bertahan hidup di dalam labirin dengan memasak monster yang mereka temui.',
            'total_units' => 14,
            'status' => 'Completed',
            'release_year' => 2014,
        ]);

        $nadifCreator->media()->attach([$frieren->id, $witchHat->id]);
        $alyaUser->media()->attach([$frieren->id, $spyFamily->id]);
        $rizkyCreator->media()->attach([$dungeonMeshi->id]);
    }
}
