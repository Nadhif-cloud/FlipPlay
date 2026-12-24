<?php // Model Eloquent untuk tabel users yang mendukung JWT, role, koleksi, folder, rating, dan karya creator.

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Tymon\JWTAuth\Contracts\JWTSubject;

class User extends Authenticatable implements JWTSubject
{
    /** @use HasFactory<UserFactory> */
    use HasFactory;

    protected $fillable = [
        'name',
        'username',
        'email',
        'password',
        'role',
    ];

    // Sembunyikan hash password agar tidak pernah ikut tampil di respons JSON.
    protected $hidden = [
        'password',
    ];

    // Mengembalikan ID pengguna sebagai identitas utama (subject) di dalam payload token JWT.
    public function getJWTIdentifier(): mixed
    {
        return $this->getKey();
    }

    // Menyisipkan informasi role ke dalam payload token JWT.
    public function getJWTCustomClaims(): array
    {
        return [
            'role' => $this->role,
        ];
    }

    // Relasi many-to-many ke daftar media yang disimpan di koleksi pribadi pengguna.
    public function media(): BelongsToMany
    {
        return $this->belongsToMany(Media::class, 'media_user')
            ->withTimestamps();
    }

    // Relasi one-to-many ke folder koleksi kustom yang dibuat oleh user.
    public function collectionFolders(): HasMany
    {
        return $this->hasMany(CollectionFolder::class);
    }

    // Relasi one-to-many ke rating yang diberikan oleh user.
    public function ratings(): HasMany
    {
        return $this->hasMany(Rating::class);
    }

    // Relasi one-to-many ke karya media yang dibuat oleh creator di Creator Studio.
    public function createdMedia(): HasMany
    {
        return $this->hasMany(Media::class, 'user_id');
    }
}
