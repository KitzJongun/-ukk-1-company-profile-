<?php

namespace App\Models;

use App\Models\Concerns\HasSlug;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Proyek portofolio (tabel `portfolios`).
 * Memiliki banyak gambar galeri melalui relasi `images()`.
 */
class Portfolio extends Model
{
    use HasSlug;

    protected $fillable = [
        'title',
        'slug',
        'short_description',
        'full_detail',
        'project_date',
        'project_url',
    ];

    protected function casts(): array
    {
        return [
            'project_date' => 'date',
        ];
    }

    /**
     * Gambar galeri milik portofolio ini.
     */
    public function images(): HasMany
    {
        return $this->hasMany(PortfolioImage::class);
    }
}
