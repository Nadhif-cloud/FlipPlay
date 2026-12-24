<?php // Controller untuk melihat daftar ulasan (publik) serta memberi dan menghapus rating (khusus role user).

namespace App\Http\Controllers;

use App\Http\Requests\StoreRatingRequest;
use App\Http\Resources\RatingResource;
use App\Models\Media;
use App\Models\Rating;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class RatingController extends Controller
{
    public function index(Media $media): AnonymousResourceCollection
    {
        $ratings = $media->ratings()
            ->with('user')
            ->latest()
            ->get();

        $average = $media->ratings()->avg('score');

        return RatingResource::collection($ratings)->additional([
            'summary' => [
                'media_id' => $media->id,
                'average_rating' => $average !== null ? round((float) $average, 1) : null,
                'ratings_count' => $ratings->count(),
            ],
        ]);
    }

    public function store(StoreRatingRequest $request, Media $media): JsonResponse
    {
        $data = $request->validated();

        // Simpan rating baru atau perbarui rating jika user sudah pernah menilai media ini.
        $rating = Rating::updateOrCreate(
            [
                'user_id' => auth('api')->id(),
                'media_id' => $media->id,
            ],
            [
                'score' => (int) $data['score'],
                'review' => $data['review'] ?? null,
            ]
        );

        $average = $media->ratings()->avg('score');
        $count = $media->ratings()->count();

        return response()->json([
            'message' => 'Rating berhasil disimpan.',
            'data' => new RatingResource($rating->load('user')),
            'summary' => [
                'average_rating' => $average !== null ? round((float) $average, 1) : null,
                'ratings_count' => $count,
            ],
        ], 200);
    }

    public function destroy(Media $media): JsonResponse
    {
        $rating = Rating::where('user_id', auth('api')->id())
            ->where('media_id', $media->id)
            ->first();

        if (! $rating) {
            return response()->json([
                'message' => 'Anda belum memberikan rating pada media ini.',
            ], 404);
        }

        $rating->delete();

        $average = $media->ratings()->avg('score');
        $count = $media->ratings()->count();

        return response()->json([
            'message' => 'Rating berhasil dihapus.',
            'summary' => [
                'average_rating' => $average !== null ? round((float) $average, 1) : null,
                'ratings_count' => $count,
            ],
        ], 200);
    }
}
