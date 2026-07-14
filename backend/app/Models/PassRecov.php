<?php
// app/Models/PassRecov.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PassRecov extends Model
{
    protected $table = 'passrecov';
    protected $primaryKey = 'passrecov_id';
    public $timestamps = false;

    protected $fillable = [
        'member_id',
        'passrecov_email',
        'passrecov_code',
        'passrecov_passcode',
        'passrecov_valid',
        'passrecov_time',
    ];

    protected $casts = [
        'passrecov_valid' => 'datetime',
        'passrecov_time' => 'datetime',
    ];

    public function member()
    {
        return $this->belongsTo(Member::class, 'member_id', 'member_id');
    }

    public function isValid()
    {
        return $this->passrecov_valid >= now();
    }

    public function isExpired()
    {
        return $this->passrecov_valid < now();
    }

    public function getMinutesRemainingAttribute()
    {
        if ($this->isExpired()) {
            return 0;
        }
        return now()->diffInMinutes($this->passrecov_valid);
    }
}