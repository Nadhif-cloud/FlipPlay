<?php // Controller Creator Studio untuk CRUD konten media dan unggah gambar cover khusus role creator.

namespace App\Http\Controllers;

use App\Http\Requests\StoreMediaRequest;
use App\Http\Requests\UploadCoverRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Storage;

class CreatorStudioController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $keyword = $request->query('title', $request->query('search'));
        $type = $request->query('type');

        // Hanya tampilkan konten media yang dibuat oleh akun creator yang sedang login.
        $media = Media::query()
            ->where('user_id', auth('api')->id())
            ->withAvg('ratings', 'score')
            ->withCount(['users', 'ratings'])
            ->searchByTitle($keyword)
            ->ofType($type)
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString();

        return MediaResource::collection($media);
    }

    public function store(StoreMediaRequest $request): JsonResponse
    {
        $data = $request->safe()->except('cover');
        $data['user_id'] = auth('api')->id();

        // Jika ada file cover yang dikirim, simpan ke disk public di folder covers.
        if ($request->hasFile('cover')) {
            $data['cover_path'] = $request->file('cover')->store('covers', 'public');
        }

        $media = Media::create($data);

        return (new MediaResource($media->load('owner')->loadAvg('ratings', 'score')->loadCount(['users', 'ratings'])))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Media $media): MediaResource|JsonResponse
    {
        if ($error = $this->ensureOwner($media)) {
            return $error;
        }

        $media->load(['owner', 'users', 'ratings.user'])->loadAvg('ratings', 'score')->loadCount(['users', 'ratings']);

        return new MediaResource($media);
    }

    public function update(StoreMediaRequest $request, Media $media): MediaResource|JsonResponse
    {
        if ($error = $this->ensureOwner($media)) {
            return $error;
        }

        $data = $request->safe()->except('cover');

        // Ganti gambar cover jika ada file baru dan hapus gambar lama agar storage tetap bersih.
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

    public function uploadCover(UploadCoverRequest $request, Media $media): JsonResponse
    {
        if ($error = $this->ensureOwner($media)) {
            return $error;
        }

        // Hapus file cover lama sebelum menyimpan file cover baru ke storage public.
        if ($media->cover_path && ! str_starts_with($media->cover_path, 'http')) {
            Storage::disk('public')->delete($media->cover_path);
        }

        $path = $request->file('cover')->store('covers', 'public');
        $media->update(['cover_path' => $path]);

        return response()->json([
            'message' => 'Gambar cover berhasil diunggah.',
            'cover_path' => $media->cover_path,
            'cover_url' => $media->cover_url,
            'data' => new MediaResource($media->refresh()->load('owner')->loadAvg('ratings', 'score')->loadCount(['users', 'ratings'])),
        ], 200);
    }

    public function destroy(Media $media): JsonResponse
    {
        if ($error = $this->ensureOwner($media)) {
            return $error;
        }

        // Ikut hapus file cover dari storage saat konten media dihapus.
        if ($media->cover_path && ! str_starts_with($media->cover_path, 'http')) {
            Storage::disk('public')->delete($media->cover_path);
        }

        $media->delete();

        return response()->json([
            'message' => 'Konten media berhasil dihapus dari Creator Studio.',
        ], 200);
    }

    // Pastikan creator hanya boleh melihat, mengubah, atau menghapus konten miliknya sendiri.
    private function ensureOwner(Media $media): ?JsonResponse
    {
        if ((int) $media->user_id !== (int) auth('api')->id()) {
            return response()->json([
                'message' => 'Akses ditolak. Anda bukan pemilik konten media ini.',
            ], 403);
        }

        return null;
    }
}
