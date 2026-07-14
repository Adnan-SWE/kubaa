<?php
// app/Models/AlbumType.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AlbumType extends Model
{
    protected $table      = 'albumtype';
    protected $primaryKey = 'albumtype_id';
    public    $timestamps = false;

    protected $fillable = [
        'albumtype_title',
    ];

    // ── Relationships ──────────────────────────────────────────────────────

    public function albums(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Album::class, 'albumtype_id', 'albumtype_id');
    }
}