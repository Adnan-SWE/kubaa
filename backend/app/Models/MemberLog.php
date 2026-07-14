<?php
// app/Models/MemberLog.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MemberLog extends Model
{
    protected $table = 'memberlog';
    protected $primaryKey = 'memberlog_id';
    public $timestamps = false;

    const ACTION_LOGIN = 1;
    const ACTION_REGISTER = 2;
    const ACTION_PAYMENT = 3;

    protected $fillable = [
        'member_id',
        'memberlog_accesskey',
        'memberlog_date',
        'memberlog_action',
        'memberlog_ip',
        'memberlog_location',
        'memberlog_actionnote',
        'memberlog_updateon',
    ];

    protected $casts = [
        'memberlog_date' => 'date:Y-m-d',
        'memberlog_updateon' => 'datetime',
    ];

    public function member()
    {
        return $this->belongsTo(Member::class, 'member_id', 'member_id');
    }

    public function getActionLabelAttribute()
    {
        return match($this->memberlog_action) {
            self::ACTION_LOGIN => 'Login',
            self::ACTION_REGISTER => 'Registration',
            self::ACTION_PAYMENT => 'Payment',
            default => 'Unknown'
        };
    }
}