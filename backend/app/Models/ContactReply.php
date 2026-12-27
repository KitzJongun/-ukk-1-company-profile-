<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Balasan admin terhadap satu pesan kontak.
 */
class ContactReply extends Model
{
    protected $fillable = ['contact_id', 'body'];

    public const UPDATED_AT = null;

    public function contact(): BelongsTo
    {
        return $this->belongsTo(Contact::class);
    }
}
