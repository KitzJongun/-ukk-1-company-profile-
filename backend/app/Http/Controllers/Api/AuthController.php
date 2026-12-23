<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Models\Admin;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

/**
 * Autentikasi administrator berbasis Laravel Sanctum.
 *
 * Login menghasilkan personal access token yang dikirim frontend sebagai
 * header `Authorization: Bearer <token>`. Logout mencabut token aktif.
 */
class AuthController extends Controller
{
    /**
     * Verifikasi kredensial admin lalu terbitkan token baru.
     */
    public function login(LoginRequest $request)
    {
        // Pencarian email tidak peka huruf besar/kecil (kompatibel MySQL & SQLite).
        $email = strtolower(trim((string) $request->email));
        $admin = Admin::whereRaw('LOWER(email) = ?', [$email])->first();

        if (! $admin || ! Hash::check($request->password, $admin->password)) {
            return response()->json([
                'message' => 'Email atau password salah.'
            ], 401);
        }

        $token = $admin->createToken('admin-token')->plainTextToken;

        return response()->json([
            'message' => 'Login berhasil',
            'admin' => $admin,
            'token' => $token
        ], 200);
    }

    /**
     * Kembalikan data admin yang sedang terautentikasi.
     */
    public function me(Request $request)
    {
        return response()->json([
            'admin' => $request->user(),
        ]);
    }

    /**
     * Cabut token yang dipakai pada request saat ini.
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logout berhasil'
        ], 200);
    }
}
