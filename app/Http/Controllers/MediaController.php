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
        // Mendukung filter judul lewat query ?title= maupun ?search=.
        $keyword = $request->query('title', $request->query('search'));
        $type = $request->query('type');

        $media = Media::query()
            ->with('owner')
            ->withCount('users')
            ->searchByTitle($keyword)
            ->ofType($type)
            ->orderBy('id')
            ->paginate(24)
            ->withQueryString();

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

        return (new MediaResource($media->load('owner')->loadCount('users')))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Media $media): MediaResource
    {
        $media->load(['owner', 'users'])->loadCount('users');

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

        return new MediaResource($media->refresh()->load(['owner', 'users'])->loadCount('users'));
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
