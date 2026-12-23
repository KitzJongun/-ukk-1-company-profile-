<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use Illuminate\Http\Request;

/**
 * Pengaturan situs berbentuk key-value (nama situs, tagline, kontak, jam kerja).
 *
 * - Publik: GET /api/settings
 * - Admin: PUT /api/admin/settings dengan payload `{ settings: { key: value } }`
 */
class SettingController extends Controller
{
    /**
     * Ambil seluruh pengaturan sebagai objek key-value.
     */
    public function index()
    {
        return response()->json([
            'data' => SiteSetting::asArray(),
        ]);
    }

    /**
     * Buat atau perbarui pengaturan yang dikirim dari panel admin.
     */
    public function update(Request $request)
    {
        $validated = $request->validate([
            'settings' => 'required|array',
        ]);

        foreach ($validated['settings'] as $key => $value) {
            SiteSetting::updateOrCreate(
                ['key' => (string) $key],
                ['value' => $value === null ? null : (string) $value]
            );
        }

        return response()->json([
            'data' => SiteSetting::asArray(),
        ]);
    }
}
