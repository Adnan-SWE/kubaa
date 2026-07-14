<?php
// app/Models/Activity.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Activity extends Model
{
    protected $table = 'activities';
    protected $primaryKey = 'activities_id';
    public $timestamps = false;

    protected $fillable = [
        'activities_title',
        'activities_date',
        'activities_onhomepage',
        'activities_details',
        'activities_image',
        'add_by',
        'add_date',
        'update_by',
        'update_date',
        'youtube_link',
        'sub_title',
        'tag',
        'sort_order',
    ];

    protected $casts = [
        'activities_date' => 'date:Y-m-d',
        'add_date' => 'datetime',
        'update_date' => 'datetime',
        'activities_onhomepage' => 'boolean',
        'sort_order' => 'integer',
    ];

    public function getImageUrlAttribute()
    {
        if ($this->activities_image) {
            return asset('storage/activities/' . $this->activities_image);
        }
        return null;
    }

    public function scopeHomepage($query)
    {
        return $query->where('activities_onhomepage', 1);
    }

    public function scopeUpcoming($query)
    {
        return $query->where('activities_date', '>=', now()->format('Y-m-d'));
    }

    public function scopePast($query)
    {
        return $query->where('activities_date', '<', now()->format('Y-m-d'));
    }

    public function scopeOrderByDate($query)
    {
        return $query->orderBy('activities_date', 'desc');
    }
}