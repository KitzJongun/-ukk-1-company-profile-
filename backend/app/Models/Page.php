<?php

namespace App\Models;

use App\Models\Concerns\HasSlug;
use Illuminate\Database\Eloquent\Model;

/**
 * Halaman statis dinamis (tabel `pages`), mis. halaman About.
 * Slug unik dihasilkan otomatis dari judul melalui trait HasSlug.
 */
class Page extends Model
{
    use HasSlug;

    protected $fillable = [
        'title',
        'slug',
        'content',
        'image',
    ];
}
