<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MemberPublication extends Model
{
    protected $table = 'memberpublication';
    protected $primaryKey = 'memberpublication_id';
    public $timestamps = false;

    protected $fillable = [
        'member_id',
        'memberpublication_file',
        'memberpublication_dateadded',
    ];

    protected $casts = [
        'memberpublication_dateadded' => 'date:Y-m-d',
    ];

    public function member()
    {
        return $this->belongsTo(Member::class, 'member_id', 'member_id');
    }

    public function getFileUrlAttribute()
    {
        if ($this->memberpublication_file) {
            return asset('storage/' . $this->memberpublication_file);
        }
        return null;
    }

    public function getFileNameAttribute()
    {
        if ($this->memberpublication_file) {
            return basename($this->memberpublication_file);
        }
        return null;
    }
}