<?php // Mengisi data awal akun creator, akun user, katalog anime/manga/movie bergambar, dan koleksi.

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
            'genre' => 'Adventure, Drama, Fantasy',
            'creator' => 'Kanehito Yamada',
            'synopsis' => 'Setelah mengalahkan Raja Iblis, sang penyihir elf Frieren memulai perjalanan baru melintasi waktu untuk memahami arti kehidupan dan ikatan manusia.',
            'total_units' => 28,
            'status' => 'Completed',
            'release_year' => 2023,
            'cover_path' => 'https://cdn.myanimelist.net/images/anime/1015/138006l.jpg',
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
            'cover_path' => 'https://cdn.myanimelist.net/images/anime/1441/122795l.jpg',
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
            'cover_path' => 'https://cdn.myanimelist.net/images/manga/3/202192l.jpg',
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
            'cover_path' => 'https://cdn.myanimelist.net/images/manga/2/164345l.jpg',
        ]);

        $extraCatalog = [
            [
                'user_id' => $nadifCreator->id,
                'title' => 'Jujutsu Kaisen',
                'type' => 'Anime',
                'genre' => 'Action, Supernatural, Fantasy',
                'creator' => 'Gege Akutami',
                'synopsis' => 'Yuuji Itadori menelan jari kutukan Sukuna dan masuk ke dunia sihir Jujutsu yang penuh pertarungan energi berbahaya.',
                'total_units' => 24,
                'status' => 'Completed',
                'release_year' => 2020,
                'cover_path' => 'https://cdn.myanimelist.net/images/anime/1171/109222l.jpg',
            ],
            [
                'user_id' => $nadifCreator->id,
                'title' => 'Solo Leveling',
                'type' => 'Anime',
                'genre' => 'Action, Adventure, Fantasy',
                'creator' => 'Chugong',
                'synopsis' => 'Sung Jin-Woo, pemburu terlemah di dunia, terbangun dengan antarmuka misterius yang memungkinkannya meningkatkan kekuatan tanpa batas.',
                'total_units' => 12,
                'status' => 'Completed',
                'release_year' => 2024,
                'cover_path' => 'https://cdn.myanimelist.net/images/anime/1070/141999l.jpg',
            ],
            [
                'user_id' => $rizkyCreator->id,
                'title' => 'Your Lie in April',
                'type' => 'Anime',
                'genre' => 'Drama, Romance, Music',
                'creator' => 'Naoshi Arakawa',
                'synopsis' => 'Kousei Arima yang kehilangan kemampuan mendengar nada pianonya kembali menemukan warna dunia setelah bertemu violinis ceria Kaori Miyazono.',
                'total_units' => 22,
                'status' => 'Completed',
                'release_year' => 2014,
                'cover_path' => 'https://cdn.myanimelist.net/images/anime/1429/95941l.jpg',
            ],
            [
                'user_id' => $nadifCreator->id,
                'title' => 'Demon Slayer: Kimetsu no Yaiba',
                'type' => 'Anime',
                'genre' => 'Action, Supernatural, Historical',
                'creator' => 'Koyoharu Gotouge',
                'synopsis' => 'Tanjiro Kamado bergabung dengan Korps Pembasmi Iblis untuk mengembalikan adiknya, Nezuko, yang berubah menjadi iblis.',
                'total_units' => 26,
                'status' => 'Completed',
                'release_year' => 2019,
                'cover_path' => 'https://cdn.myanimelist.net/images/anime/1286/99889l.jpg',
            ],
            [
                'user_id' => $rizkyCreator->id,
                'title' => 'Violet Evergarden',
                'type' => 'Anime',
                'genre' => 'Drama, Slice of Life, Fantasy',
                'creator' => 'Kana Akatsuki',
                'synopsis' => 'Seorang mantan prajurit wanita bekerja sebagai boneka penulis surat untuk memahami arti kalimat terakhir sang mayor.',
                'total_units' => 13,
                'status' => 'Completed',
                'release_year' => 2018,
                'cover_path' => 'https://cdn.myanimelist.net/images/anime/1795/95088l.jpg',
            ],
            [
                'user_id' => $rizkyCreator->id,
                'title' => 'Steins;Gate',
                'type' => 'Anime',
                'genre' => 'Sci-Fi, Mystery, Psychological',
                'creator' => '5pb. & Nitroplus',
                'synopsis' => 'Rintarou Okabe secara tidak sengaja menemukan cara mengirim pesan ke masa lalu melalui microwave laboratoriumnya.',
                'total_units' => 24,
                'status' => 'Completed',
                'release_year' => 2011,
                'cover_path' => 'https://cdn.myanimelist.net/images/anime/1935/127974l.jpg',
            ],
            [
                'user_id' => $nadifCreator->id,
                'title' => 'Cyberpunk: Edgerunners',
                'type' => 'Anime',
                'genre' => 'Action, Sci-Fi, Supernatural',
                'creator' => 'Studio Trigger',
                'synopsis' => 'Di kota futuristik Night City yang terobsesi modifikasi tubuh, seorang pemuda jalanan berjuang bertahan hidup sebagai tentara bayaran.',
                'total_units' => 10,
                'status' => 'Completed',
                'release_year' => 2022,
                'cover_path' => 'https://cdn.myanimelist.net/images/anime/1814/127393l.jpg',
            ],
            [
                'user_id' => $rizkyCreator->id,
                'title' => 'A Silent Voice',
                'type' => 'Movie',
                'genre' => 'Drama, Slice of Life',
                'creator' => 'Yoshitoki Oima',
                'synopsis' => 'Shouya Ishida berusaha menebus kesalahannya di masa lalu kepada Shoko Nishimiya, gadis tunarungu yang pernah ia rundung saat sekolah dasar.',
                'total_units' => 130,
                'status' => 'Completed',
                'release_year' => 2016,
                'cover_path' => 'https://cdn.myanimelist.net/images/anime/1122/96481l.jpg',
            ],
            [
                'user_id' => $nadifCreator->id,
                'title' => 'Attack on Titan',
                'type' => 'Anime',
                'genre' => 'Action, Drama, Mystery',
                'creator' => 'Hajime Isayama',
                'synopsis' => 'Umat manusia yang hidup di balik tiga lapis dinding raksasa berjuang melawan ancaman kepunahan akibat monster raksasa.',
                'total_units' => 25,
                'status' => 'Completed',
                'release_year' => 2013,
                'cover_path' => 'https://cdn.myanimelist.net/images/anime/10/47347l.jpg',
            ],
            [
                'user_id' => $rizkyCreator->id,
                'title' => 'Vinland Saga',
                'type' => 'Anime',
                'genre' => 'Action, Adventure, Drama',
                'creator' => 'Makoto Yukimura',
                'synopsis' => 'Thorfinn, anak dari kesatria viking terhebat, bersumpah membalas dendam atas kematian ayahnya di tengah peperangan Nordik.',
                'total_units' => 24,
                'status' => 'Completed',
                'release_year' => 2019,
                'cover_path' => 'https://cdn.myanimelist.net/images/anime/1500/103005l.jpg',
            ],
            [
                'user_id' => $nadifCreator->id,
                'title' => 'Hunter x Hunter (2011)',
                'type' => 'Anime',
                'genre' => 'Action, Adventure, Fantasy',
                'creator' => 'Yoshihiro Togashi',
                'synopsis' => 'Gon Freecss memulai perjalanan ujian Hunter untuk menemukan ayahnya yang merupakan Hunter legendaris.',
                'total_units' => 148,
                'status' => 'Completed',
                'release_year' => 2011,
                'cover_path' => 'https://cdn.myanimelist.net/images/anime/1337/99013l.jpg',
            ],
        ];

        foreach ($extraCatalog as $item) {
            Media::create($item);
        }

        $nadifCreator->media()->attach([$frieren->id, $witchHat->id]);
        $alyaUser->media()->attach([$frieren->id, $spyFamily->id]);
        $rizkyCreator->media()->attach([$dungeonMeshi->id]);
    }
}
