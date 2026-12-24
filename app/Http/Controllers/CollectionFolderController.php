<?php // Controller khusus role user untuk mengelola folder koleksi pribadi beserta isinya.

namespace App\Http\Controllers;

use App\Http\Requests\AddToCollectionRequest;
use App\Http\Requests\StoreCollectionFolderRequest;
use App\Http\Resources\CollectionFolderResource;
use App\Models\CollectionFolder;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class CollectionFolderController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        // Ambil seluruh folder koleksi milik user yang sedang login beserta daftar medianya.
        $folders = CollectionFolder::query()
            ->where('user_id', auth('api')->id())
            ->with(['media' => fn ($query) => $query->withAvg('ratings', 'score')->withCount('ratings')])
            ->withCount('media')
            ->orderBy('id')
            ->get();

        return CollectionFolderResource::collection($folders);
    }

    public function store(StoreCollectionFolderRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['user_id'] = auth('api')->id();

        $folder = CollectionFolder::create($data);

        return (new CollectionFolderResource($folder->load('media')->loadCount('media')))
            ->response()
            ->setStatusCode(201);
    }

    public function update(StoreCollectionFolderRequest $request, CollectionFolder $folder): CollectionFolderResource|JsonResponse
    {
        if ($error = $this->ensureOwner($folder)) {
            return $error;
        }

        $folder->update($request->validated());

        return new CollectionFolderResource($folder->refresh()->load('media')->loadCount('media'));
    }

    public function destroy(CollectionFolder $folder): JsonResponse
    {
        if ($error = $this->ensureOwner($folder)) {
            return $error;
        }

        $folder->delete();

        return response()->json([
            'message' => 'Folder koleksi berhasil dihapus.',
        ], 200);
    }

    public function addMedia(AddToCollectionRequest $request, CollectionFolder $folder): JsonResponse
    {
        if ($error = $this->ensureOwner($folder)) {
            return $error;
        }

        $mediaId = (int) $request->validated('media_id');

        return DB::transaction(function () use ($folder, $mediaId): JsonResponse {
            $lockedFolder = CollectionFolder::where('id', $folder->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedFolder->media()->where('media_id', $mediaId)->exists()) {
                return response()->json([
                    'message' => 'Media sudah ada di dalam folder ini.',
                ], 409);
            }

            $lockedFolder->media()->attach($mediaId);

            // Sinkronkan juga ke koleksi umum user (media_user) agar data Modul 4 dan 5 tetap konsisten.
            /** @var User $user */
            $user = auth('api')->user();
            if (! $user->media()->where('media_id', $mediaId)->exists()) {
                $user->media()->attach($mediaId);
            }

            return response()->json([
                'message' => 'Media berhasil dimasukkan ke folder koleksi.',
                'data' => new CollectionFolderResource(
                    $lockedFolder->load(['media' => fn ($q) => $q->withAvg('ratings', 'score')->withCount('ratings')])->loadCount('media')
                ),
            ], 200);
        });
    }

    public function removeMedia(CollectionFolder $folder, Media $media): JsonResponse
    {
        if ($error = $this->ensureOwner($folder)) {
            return $error;
        }

        if (! $folder->media()->where('media_id', $media->id)->exists()) {
            return response()->json([
                'message' => 'Media tidak ditemukan di dalam folder ini.',
            ], 404);
        }

        $folder->media()->detach($media->id);

        return response()->json([
            'message' => 'Media berhasil dikeluarkan dari folder koleksi.',
            'data' => new CollectionFolderResource($folder->load('media')->loadCount('media')),
        ], 200);
    }

    // Pastikan user hanya bisa mengubah atau menghapus folder koleksi miliknya sendiri.
    private function ensureOwner(CollectionFolder $folder): ?JsonResponse
    {
        if ((int) $folder->user_id !== (int) auth('api')->id()) {
            return response()->json([
                'message' => 'Akses ditolak. Folder ini bukan milik Anda.',
            ], 403);
        }

        return null;
    }
}
