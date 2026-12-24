<?php // Mengatur format output JSON data pengguna, role, jumlah koleksi, folder, dan karya creator.

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'username' => $this->username,
            'email' => $this->email,
            'role' => $this->role,
            'collection_count' => $this->whenCounted('media'),
            'folders_count' => $this->whenCounted('collectionFolders'),
            'ratings_count' => $this->whenCounted('ratings'),
            'created_media_count' => $this->whenCounted('createdMedia'),
            'collection' => MediaResource::collection($this->whenLoaded('media')),
            'created_media' => MediaResource::collection($this->whenLoaded('createdMedia')),
            'collected_at' => $this->whenPivotLoaded(
                'media_user',
                fn () => $this->pivot->created_at?->toISOString()
            ),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
