<?php // Middleware otorisasi untuk membatasi akses endpoint berdasarkan role pengguna.

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RoleMiddleware
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = auth('api')->user();

        // Tolak jika pengguna belum login atau token JWT tidak terbaca.
        if (! $user) {
            return response()->json([
                'message' => 'Unauthenticated. Silakan login terlebih dahulu.',
            ], 401);
        }

        // Tolak dengan 403 Forbidden jika role pengguna tidak ada dalam daftar yang diizinkan.
        if (! in_array($user->role, $roles, true)) {
            return response()->json([
                'message' => 'Akses ditolak. Fitur ini hanya untuk role: ' . implode(', ', $roles) . '.',
            ], 403);
        }

        return $next($request);
    }
}
