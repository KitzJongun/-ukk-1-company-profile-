<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Pengaturan situs key-value (tabel `site_settings`).
 * Contoh key: site_name, tagline, address, email, phone, working_hours.
 */
class SiteSetting extends Model
{
    protected $fillable = ['key', 'value'];

    /**
     * Ubah seluruh baris pengaturan menjadi array asosiatif `key => value`.
     */
    public static function asArray(): array
    {
        return static::query()->pluck('value', 'key')->toArray();
    }
}
