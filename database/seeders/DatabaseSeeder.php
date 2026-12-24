<?php // Mengisi data awal akun creator, akun user, 15 katalog bergambar, folder koleksi, dan rating awal.

namespace Database\Seeders;

use App\Models\CollectionFolder;
use App\Models\Media;
use App\Models\Rating;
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

        // Akun user pertama siap dipakai menguji folder koleksi, rating, dan penolakan 403 di Creator Studio.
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

        // Akun user kedua agar rata-rata rating katalog terlihat alami dari banyak penilai.
        $dimasUser = User::create([
            'name' => 'Dimas Penonton',
            'username' => 'dimaspenonton',
            'email' => 'dimas@flipplay.test',
            'password' => Hash::make('password123'),
            'role' => 'user',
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
            'cover_path' => 'https://media.kitsu.app/manga/poster_images/38865/large.jpg',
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

        $extraItems = [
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
                'seed_scores' => [5, 5],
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
                'cover_path' => 'https://media.kitsu.app/anime/46231/poster_image/large-cdadff31f42490b9f48a035939a01a92.jpeg',
                'seed_scores' => [5, 4],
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
                'cover_path' => 'https://media.kitsu.app/anime/poster_images/8403/large.jpg',
                'seed_scores' => [5, 4],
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
                'seed_scores' => [5, 4],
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
                'seed_scores' => [5, 5],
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
                'seed_scores' => [5, 5],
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
                'cover_path' => 'https://media.kitsu.app/anime/43248/poster_image/large-a9fe312b804fd8067d13c5ca4bef3ae6.jpeg',
                'seed_scores' => [4, 5],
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
                'cover_path' => 'https://media.kitsu.app/anime/poster_images/10028/large.jpg',
                'seed_scores' => [5, 5],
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
                'seed_scores' => [5, 4],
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
                'seed_scores' => [5, 4],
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
                'seed_scores' => [5, 5],
            ],
        ];

        $createdExtra = [];
        foreach ($extraItems as $item) {
            $scores = $item['seed_scores'];
            unset($item['seed_scores']);
            $media = Media::create($item);
            $createdExtra[] = $media;

            Rating::create([
                'user_id' => $alyaUser->id,
                'media_id' => $media->id,
                'score' => $scores[0],
                'review' => 'Cerita kuat dengan visual yang sangat berkesan.',
            ]);
            Rating::create([
                'user_id' => $dimasUser->id,
                'media_id' => $media->id,
                'score' => $scores[1],
                'review' => 'Salah satu tontonan wajib di FlipPlay.',
            ]);
        }

        // Seed rating untuk 4 judul utama agar seluruh kartu katalog memiliki skor nyata dari database.
        Rating::create(['user_id' => $alyaUser->id, 'media_id' => $frieren->id, 'score' => 5, 'review' => 'Pengembangan karakter tenang namun menyentuh.']);
        Rating::create(['user_id' => $dimasUser->id, 'media_id' => $frieren->id, 'score' => 5, 'review' => 'Musik latar dan alur perjalanannya luar biasa.']);
        Rating::create(['user_id' => $alyaUser->id, 'media_id' => $spyFamily->id, 'score' => 5, 'review' => 'Komedi keluarga yang hangat dan penuh aksi.']);
        Rating::create(['user_id' => $dimasUser->id, 'media_id' => $witchHat->id, 'score' => 5, 'review' => 'Ilustrasi panel manganya sangat detail.']);
        Rating::create(['user_id' => $dimasUser->id, 'media_id' => $dungeonMeshi->id, 'score' => 4, 'review' => 'Konsep memasak di dungeon yang kreatif.']);

        // Koleksi umum dan folder koleksi awal milik Alya User.
        $alyaUser->media()->attach([$frieren->id, $spyFamily->id]);

        $favFolder = CollectionFolder::create([
            'user_id' => $alyaUser->id,
            'name' => 'Favorit Sepanjang Masa',
            'description' => 'Anime dan manga dengan cerita paling berkesan untuk ditonton ulang.',
        ]);
        $favFolder->media()->attach([$frieren->id, $createdExtra[0]->id]);

        $watchLaterFolder = CollectionFolder::create([
            'user_id' => $alyaUser->id,
            'name' => 'Tonton Akhir Pekan',
            'description' => 'Daftar antrean santai untuk akhir pekan.',
        ]);
        $watchLaterFolder->media()->attach([$spyFamily->id, $createdExtra[1]->id]);
    }
}
