<?php

namespace App\Models;

use App\Models\Concerns\HasSlug;
use Illuminate\Database\Eloquent\Model;

/**
 * Layanan perusahaan (tabel `services`).
 * `short_description` untuk kartu; `description` opsional untuk halaman detail.
 */
class Service extends Model
{
    use HasSlug;

    protected $fillable = [
        'title',
        'slug',
        'short_description',
        'description',
        'icon',
    ];
}
