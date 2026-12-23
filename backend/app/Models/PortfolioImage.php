<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Satu gambar galeri milik Portfolio (tabel `portfolio_images`).
 * Path relatif terhadap disk `public`.
 */
class PortfolioImage extends Model
{
    protected $fillable = [
        'portfolio_id',
        'image_path',
    ];

    /**
     * Portofolio induk gambar ini.
     */
    public function portfolio(): BelongsTo
    {
        return $this->belongsTo(Portfolio::class);
    }
}
