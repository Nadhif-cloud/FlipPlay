<?php // Controller pengguna serta custom action tambah dan hapus koleksi media pribadi yang diproteksi JWT.

namespace App\Http\Controllers;

use App\Http\Requests\AddToCollectionRequest;
use App\Http\Requests\StoreUserRequest;
use App\Http\Resources\MediaResource;
use App\Http\Resources\UserResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $users = User::query()
            ->withCount(['media', 'createdMedia'])
            ->orderBy('id')
            ->paginate(10);

        return UserResource::collection($users);
    }

    public function store(StoreUserRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['password'] = Hash::make($data['password']);
        $data['role'] = $data['role'] ?? 'user';

        $user = User::create($data);

        return (new UserResource($user->loadCount('media')))
            ->response()
            ->setStatusCode(201);
    }

    public function show(User $user): UserResource
    {
        $user->load('media')->loadCount(['media', 'createdMedia']);

        return new UserResource($user);
    }

    public function update(StoreUserRequest $request, User $user): UserResource
    {
        $data = $request->validated();

        if (isset($data['password'])) {
            $data['password'] = Hash::make($data['password']);
        }

        $user->update($data);

        return new UserResource($user->refresh()->load('media')->loadCount(['media', 'createdMedia']));
    }

    public function destroy(User $user): JsonResponse
    {
        $user->delete();

        return response()->json([
            'message' => 'Pengguna berhasil dihapus dari sistem FlipPlay.',
        ], 200);
    }

    // Menampilkan koleksi pribadi milik pengguna yang sedang login lewat token JWT.
    public function myCollection(): AnonymousResourceCollection
    {
        /** @var User $user */
        $user = auth('api')->user();

        return $this->collection($user);
    }

    // Menambahkan media ke koleksi milik pengguna yang sedang login lewat token JWT.
    public function addToMyCollection(AddToCollectionRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = auth('api')->user();

        return $this->addToCollection($request, $user);
    }

    // Menghapus media dari koleksi milik pengguna yang sedang login lewat token JWT.
    public function removeFromMyCollection(Media $media): JsonResponse
    {
        /** @var User $user */
        $user = auth('api')->user();

        return $this->removeFromCollection($user, $media);
    }

    public function collection(User $user): AnonymousResourceCollection
    {
        $collection = $user->media()
            ->orderByPivot('created_at', 'desc')
            ->get();

        return MediaResource::collection($collection)->additional([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'role' => $user->role,
            ],
        ]);
    }

    public function addToCollection(AddToCollectionRequest $request, User $user): JsonResponse
    {
        $mediaId = (int) $request->validated('media_id');

        // Kunci baris user dalam transaksi untuk mencegah duplikasi koleksi saat request bersamaan.
        return DB::transaction(function () use ($user, $mediaId): JsonResponse {
            $lockedUser = User::where('id', $user->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedUser->media()->where('media_id', $mediaId)->exists()) {
                return response()->json([
                    'message' => 'Media sudah ada di koleksi pengguna ini.',
                ], 409);
            }

            $lockedUser->media()->attach($mediaId);

            return response()->json([
                'message' => 'Media berhasil ditambahkan ke koleksi pengguna.',
                'data' => new UserResource($lockedUser->load('media')->loadCount('media')),
            ], 200);
        });
    }

    public function removeFromCollection(User $user, Media $media): JsonResponse
    {
        return DB::transaction(function () use ($user, $media): JsonResponse {
            $lockedUser = User::where('id', $user->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (! $lockedUser->media()->where('media_id', $media->id)->exists()) {
                return response()->json([
                    'message' => 'Media tidak ditemukan di dalam koleksi pengguna ini.',
                ], 404);
            }

            $lockedUser->media()->detach($media->id);

            return response()->json([
                'message' => 'Media berhasil dihapus dari koleksi pengguna.',
                'data' => new UserResource($lockedUser->load('media')->loadCount('media')),
            ], 200);
        });
    }
}
