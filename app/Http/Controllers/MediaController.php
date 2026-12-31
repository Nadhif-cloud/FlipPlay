<?php // Controller katalog media FlipPlay untuk akses publik (index, show) dan kelola media oleh creator.

namespace App\Http\Controllers;

use App\Http\Requests\StoreMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Storage;

class MediaController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        // Mendukung filter judul (?title= / ?search=), jenis (?type=), dan urutan (?sort=rating|latest).
        $keyword = $request->query('title', $request->query('search'));
        $type = $request->query('type');
        $sort = $request->query('sort');

        $query = Media::query()
            ->with('owner')
            ->withAvg('ratings', 'score')
            ->withCount(['users', 'ratings'])
            ->searchByTitle($keyword)
            ->ofType($type);

        if ($sort === 'rating') {
            $query->orderByDesc('ratings_avg_score')->orderByDesc('ratings_count');
        } elseif ($sort === 'latest') {
            $query->orderByDesc('release_year')->orderByDesc('id');
        } else {
            // Tampilkan media terbaru di urutan paling atas agar konten baru dari Creator Studio langsung terlihat.
            $query->orderByDesc('id');
        }

        $media = $query->paginate(24)->withQueryString();

        return MediaResource::collection($media);
    }

    public function store(StoreMediaRequest $request): JsonResponse
    {
        $data = $request->safe()->except('cover');
        $data['user_id'] = auth('api')->id();

        // Simpan file gambar cover ke storage/app/public/covers jika disertakan.
        if ($request->hasFile('cover')) {
            $data['cover_path'] = $request->file('cover')->store('covers', 'public');
        }

        $media = Media::create($data);

        return (new MediaResource($media->load('owner')->loadAvg('ratings', 'score')->loadCount(['users', 'ratings'])))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Media $media): MediaResource
    {
        $media
            ->load(['owner', 'users', 'ratings' => fn ($q) => $q->with('user')->latest()])
            ->loadAvg('ratings', 'score')
            ->loadCount(['users', 'ratings']);

        return new MediaResource($media);
    }

    public function update(StoreMediaRequest $request, Media $media): MediaResource
    {
        $data = $request->safe()->except('cover');

        if ($request->hasFile('cover')) {
            if ($media->cover_path && ! str_starts_with($media->cover_path, 'http')) {
                Storage::disk('public')->delete($media->cover_path);
            }

            $data['cover_path'] = $request->file('cover')->store('covers', 'public');
        }

        $media->update($data);

        return new MediaResource(
            $media->refresh()->load(['owner', 'users'])->loadAvg('ratings', 'score')->loadCount(['users', 'ratings'])
        );
    }

    public function destroy(Media $media): JsonResponse
    {
        if ($media->cover_path && ! str_starts_with($media->cover_path, 'http')) {
            Storage::disk('public')->delete($media->cover_path);
        }

        $media->delete();

        return response()->json([
            'message' => 'Media berhasil dihapus dari sistem FlipPlay.',
        ], 200);
    }
}
