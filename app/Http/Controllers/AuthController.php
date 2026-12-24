<?php // Controller autentikasi JWT yang menyediakan 4 endpoint wajib: register, login, me, dan logout.

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $validated = $request->validated();

        // Simpan pengguna baru dengan password yang sudah di-hash agar aman di database.
        $user = User::create([
            'name' => $validated['name'],
            'username' => $validated['username'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'] ?? 'user',
        ]);

        return response()->json([
            'message' => 'Registrasi pengguna berhasil.',
            'user' => new UserResource($user),
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->only('email', 'password');

        // Verifikasi email dan password lalu buat token JWT lewat guard api.
        $token = auth('api')->attempt($credentials);

        if (! $token) {
            return response()->json([
                'message' => 'Email atau password salah.',
            ], 401);
        }

        return response()->json([
            'message' => 'Login berhasil.',
            'user' => new UserResource(auth('api')->user()),
            'token' => $token,
            'token_type' => 'bearer',
        ], 200);
    }

    public function me(): JsonResponse
    {
        // Ambil profil pengguna yang sedang aktif berdasarkan Bearer Token JWT.
        $user = auth('api')->user();
        $user->loadCount(['media', 'collectionFolders', 'ratings', 'createdMedia']);

        return response()->json([
            'user' => new UserResource($user),
        ], 200);
    }

    public function logout(): JsonResponse
    {
        // Nonaktifkan token JWT saat ini sehingga tidak bisa dipakai ulang.
        auth('api')->logout();

        return response()->json([
            'message' => 'Logout berhasil. Token JWT telah dinonaktifkan.',
        ], 200);
    }
}
