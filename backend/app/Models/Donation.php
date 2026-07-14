<?php
// app/Models/Donation.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Donation extends Model
{
    protected $table = 'donation';
    protected $primaryKey = 'donation_id';
    public $timestamps = false;

    const STATUS_PROCESSING = 0;
    const STATUS_COMPLETED = 1;
    const STATUS_FAILED = 2;
    const STATUS_CANCELLED = 3;

    protected $fillable = [
        'donation_status',
        'donation_ssltrid',
        'donation_dname',
        'donation_demail',
        'donation_dphone',
        'donation_ammount',
        'donation_ddate',
        'donation_updateon',
    ];

    protected $casts = [
        'donation_ddate' => 'date:Y-m-d',
        'donation_updateon' => 'datetime',
        'donation_ammount' => 'decimal:2',
    ];

    public function getStatusLabelAttribute()
    {
        return match($this->donation_status) {
            self::STATUS_PROCESSING => 'Processing',
            self::STATUS_COMPLETED => 'Completed',
            self::STATUS_FAILED => 'Failed',
            self::STATUS_CANCELLED => 'Cancelled',
            default => 'Unknown'
        };
    }

    public function getStatusBadgeAttribute()
    {
        return match($this->donation_status) {
            self::STATUS_PROCESSING => 'warning',
            self::STATUS_COMPLETED => 'success',
            self::STATUS_FAILED => 'danger',
            self::STATUS_CANCELLED => 'secondary',
            default => 'dark'
        };
    }

    public function scopeCompleted($query)
    {
        return $query->where('donation_status', self::STATUS_COMPLETED);
    }

    public function scopeProcessing($query)
    {
        return $query->where('donation_status', self::STATUS_PROCESSING);
    }
}