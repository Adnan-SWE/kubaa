<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Video extends Model
{
    use HasFactory;

    protected $table = 'videos';

    protected $primaryKey = 'video_id';

    public $timestamps = true;

    /**
     * Mass-assignable attributes.
     */
    protected $fillable = [
        'thumbnail',
        'link',
        'title',
        'sub_title',
        'tag',
        'date',
        'sort_order',
        'add_by',
        'add_date',
        'update_by',
        'update_date',
    ];

    /**
     * Attribute casting.
     */
    protected $casts = [
        'date'        => 'date:Y-m-d',
        'add_date'    => 'datetime',
        'update_date' => 'datetime',
        'sort_order'  => 'integer',
        'add_by'      => 'integer',
        'update_by'   => 'integer',
    ];

    /**
     * Attributes appended to the model's array/JSON form automatically.
     */
    protected $appends = ['thumbnail_url'];

    /**
     * Full public URL for the thumbnail image, or null if none is set.
     * Files are stored under public/uploads/videos/thumbnails/.
     */
    public function getThumbnailUrlAttribute(): ?string
    {
        if (!$this->thumbnail) {
            return null;
        }

        return asset('uploads/videos/thumbnails/' . $this->thumbnail);
    }
}