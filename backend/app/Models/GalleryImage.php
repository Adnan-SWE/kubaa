<?php
// app/Models/GalleryImage.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GalleryImage extends Model
{
    protected $table      = 'album_images';
    protected $primaryKey = 'image_id';

    protected $fillable = [
        'album_id',
        'image_path',
        'image_title',
        'sort_order',
    ];

    protected $casts = [
        'sort_order' => 'integer',
    ];

    // ── Relationships ──────────────────────────────────────────────────────
    public function album(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(Album::class, 'album_id', 'album_id');
    }

    // ── Accessors ──────────────────────────────────────────────────────────
    /**
     * Full public URL for this gallery image.
     */
    public function getImageUrlAttribute(): ?string
    {
        return $this->image_path
            ? asset('uploads/albums/images/' . $this->image_path)
            : null;
    }
}