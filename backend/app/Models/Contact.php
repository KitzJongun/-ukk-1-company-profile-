<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Pesan dari formulir kontak/pelaporan publik (tabel `contacts`).
 * Memiliki flag `is_read` untuk status inbox admin.
 */
class Contact extends Model
{
    protected $fillable = [
        'name',
        'email',
        'phone',
        'subject',
        'message',
        'is_read',
    ];

    protected function casts(): array
    {
        return [
            'is_read' => 'boolean',
        ];
    }

    /**
     * Tabel contacts hanya menyimpan created_at (tanpa updated_at).
     */
    public const UPDATED_AT = null;
}
