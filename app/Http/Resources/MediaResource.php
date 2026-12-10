<?php // Mengatur format output JSON data media, URL publik gambar cover, creator, dan pengoleksinya.

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MediaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'title' => $this->title,
            'type' => $this->type,
            'genre' => $this->genre,
            'creator' => $this->creator,
            'synopsis' => $this->synopsis,
            'total_units' => $this->total_units,
            'format_detail' => $this->unit_label,
            'status' => $this->status,
            'release_year' => $this->release_year,
            // Path internal di storage dan URL publik yang bisa langsung dibuka di browser.
            'cover_path' => $this->cover_path,
            'cover_url' => $this->cover_url,
            'owner' => new UserResource($this->whenLoaded('owner')),
            'collectors_count' => $this->whenCounted('users'),
            // Daftar pengoleksi hanya muncul jika relasi users sudah dimuat lewat load() atau with().
            'collected_by' => UserResource::collection($this->whenLoaded('users')),
            'added_to_collection_at' => $this->whenPivotLoaded(
                'media_user',
                fn () => $this->pivot->created_at?->toISOString()
            ),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
