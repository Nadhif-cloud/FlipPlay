<?php // Model Eloquent untuk tabel media beserta relasi creator, pengoleksi, rating, accessor, dan filter judul.

namespace App\Models;

use Database\Factories\MediaFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Media extends Model
{
    /** @use HasFactory<MediaFactory> */
    use HasFactory;

    // Nama tabel ditulis eksplisit agar tidak tertukar dengan bentuk tunggal medium.
    protected $table = 'media';

    protected $fillable = [
        'user_id',
        'title',
        'type',
        'genre',
        'creator',
        'synopsis',
        'total_units',
        'status',
        'release_year',
        'cover_path',
    ];

    protected $casts = [
        'total_units' => 'integer',
        'release_year' => 'integer',
    ];

    // Format angka menjadi Episode (Anime), Volume (Manga), atau Menit (Movie).
    protected function unitLabel(): Attribute
    {
        return Attribute::make(
            get: function (): string {
                $unit = match (strtolower((string) $this->type)) {
                    'manga' => 'Volume',
                    'movie' => 'Menit',
                    default => 'Episode',
                };

                return sprintf('%d %s', $this->total_units, $unit);
            },
        );
    }

    // Ubah path relatif di disk public menjadi URL lengkap, atau kembalikan URL eksternal apa adanya.
    protected function coverUrl(): Attribute
    {
        return Attribute::make(
            get: function (): ?string {
                if (! $this->cover_path) {
                    return null;
                }

                if (str_starts_with($this->cover_path, 'http://') || str_starts_with($this->cover_path, 'https://')) {
                    return $this->cover_path;
                }

                return asset('storage/' . $this->cover_path);
            },
        );
    }

    public function scopeSearchByTitle(Builder $query, ?string $keyword): Builder
    {
        $keyword = trim((string) $keyword);

        if ($keyword === '') {
            return $query;
        }

        return $query->where('title', 'like', '%' . $keyword . '%');
    }

    public function scopeOfType(Builder $query, ?string $type): Builder
    {
        $type = trim((string) $type);

        if ($type === '') {
            return $query;
        }

        return $query->whereRaw('LOWER(type) = ?', [strtolower($type)]);
    }

    // Relasi ke akun creator yang mengunggah konten ini di Creator Studio.
    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    // Relasi many-to-many ke pengguna yang menyimpan media ini di koleksinya.
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'media_user')
            ->withTimestamps();
    }

    // Relasi one-to-many ke daftar rating dan ulasan user pada media ini.
    public function ratings(): HasMany
    {
        return $this->hasMany(Rating::class);
    }

    // Relasi many-to-many ke folder koleksi user yang memuat media ini.
    public function folders(): BelongsToMany
    {
        return $this->belongsToMany(CollectionFolder::class, 'collection_folder_media')
            ->withTimestamps();
    }
}
