<?php
// app/Models/MembershipStatusLog.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MembershipStatusLog extends Model
{
    protected $table = 'membershipstatuslog';
    protected $primaryKey = 'membershipstatuslog_id';
    public $timestamps = false;

    protected $fillable = [
        'member_id',
        'memberpayment_id',
        'membershipstatuslog_type',
        'membershipstatuslog_status',
        'membershipstatuslog_renewaldate',
        'membershipstatuslog_expiredate',
        'membershipstatuslog_updateby',
        'membershipstatuslog_note',
        'membershipstatuslog_renewalkey',
        'membershipstatuslog_updateon',
    ];

    protected $casts = [
        'membershipstatuslog_renewaldate' => 'date:Y-m-d',
        'membershipstatuslog_expiredate' => 'date:Y-m-d',
        'membershipstatuslog_updateon' => 'datetime',
    ];

    public function member()
    {
        return $this->belongsTo(Member::class, 'member_id', 'member_id');
    }

    public function payment()
    {
        return $this->belongsTo(MemberPayment::class, 'memberpayment_id', 'memberpayment_id');
    }
}