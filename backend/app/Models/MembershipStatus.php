<?php
// app/Models/MembershipStatus.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MembershipStatus extends Model
{
    protected $table = 'membershipstatus';
    protected $primaryKey = 'membershipstatus_id';
    public $timestamps = false;

    const STATUS_INACTIVE = -1;
    const STATUS_EXPIRED = 0;
    const STATUS_ACTIVE = 1;

    protected $fillable = [
        'member_id',
        'membershipstatus_status',
        'membershipstatus_renewaldate',
        'membershipstatus_expiredate',
        'membershipstatus_renewalkey',
        'membershipstatus_updateon',
    ];

    protected $casts = [
        'membershipstatus_renewaldate' => 'date:Y-m-d',
        'membershipstatus_expiredate' => 'date:Y-m-d',
        'membershipstatus_updateon' => 'datetime',
    ];

    public function member()
    {
        return $this->belongsTo(Member::class, 'member_id', 'member_id');
    }

    public function getStatusLabelAttribute()
    {
        return match($this->membershipstatus_status) {
            self::STATUS_INACTIVE => 'Inactive',
            self::STATUS_EXPIRED => 'Expired',
            self::STATUS_ACTIVE => 'Active',
            default => 'Unknown'
        };
    }

    public function getIsActiveAttribute()
    {
        return $this->membershipstatus_status == self::STATUS_ACTIVE;
    }

    public function getIsExpiredAttribute()
    {
        if (!$this->membershipstatus_expiredate) {
            return false;
        }
        return now()->greaterThan($this->membershipstatus_expiredate);
    }
}