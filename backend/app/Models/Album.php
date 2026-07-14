<?php
// app/Models/Album.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Album extends Model
{
    protected $table      = 'album';
    protected $primaryKey = 'album_id';
    public    $timestamps = false;

    protected $fillable = [
        'album_title',
        'albumtype_id',
        'album_date',
        'album_details',
        'album_image',
        'add_by',
        'add_date',
        'update_by',
        'update_date',
    ];

    protected $casts = [
        'album_date'  => 'date:Y-m-d',
        'add_date'    => 'datetime',
        'update_date' => 'datetime',
    ];

    // ── Relationships ──────────────────────────────────────────────────────

    public function type(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(AlbumType::class, 'albumtype_id', 'albumtype_id');
    }

    /**
     * Gallery images ordered by sort_order then creation time.
     */
    public function images(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(GalleryImage::class, 'album_id', 'album_id')
                    ->orderBy('sort_order')
                    ->orderBy('created_at');
    }

    // ── Accessors ──────────────────────────────────────────────────────────

    /**
     * Full URL for the album cover image.
     * Supports the new uploads/albums/covers/ path and the legacy storage/albums/ path.
     */
    public function getCoverUrlAttribute(): ?string
    {
        if (! $this->album_image) {
            return null;
        }

        // New convention (set by AlbumController)
        $newPath = public_path('uploads/albums/covers/' . $this->album_image);
        if (file_exists($newPath)) {
            return asset('uploads/albums/covers/' . $this->album_image);
        }

        // Legacy convention (original storage symlink path)
        return asset('storage/albums/' . $this->album_image);
    }

    /**
     * @deprecated  Use getCoverUrlAttribute() via $album->cover_url
     */
    public function getImageUrlAttribute(): ?string
    {
        return $this->cover_url;
    }
}