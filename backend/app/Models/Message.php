<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Message extends Model
{
    protected $table = 'messages';

    protected $fillable = [
        'name',
        'image',
        'faculty',
        'institute',
        'message',
        'is_featured',
    ];

    protected $casts = [
        'is_featured' => 'boolean',
        'created_at'  => 'datetime',
        'updated_at'  => 'datetime',
    ];

    public $timestamps = true;
}