<?php // Model Eloquent untuk folder koleksi pribadi pengguna beserta daftar medianya.

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class CollectionFolder extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'name',
        'description',
    ];

    // Pemilik folder koleksi.
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    // Relasi many-to-many ke media yang dikelompokkan di dalam folder ini.
    public function media(): BelongsToMany
    {
        return $this->belongsToMany(Media::class, 'collection_folder_media')
            ->withTimestamps();
    }
}
