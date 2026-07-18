<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MemberLoginHistory extends Model
{
    public const STATUS_SUCCESS = 'success';
    public const STATUS_FAILED = 'failed';

    protected $table = 'member_login_history';

    protected $fillable = [
        'member_id',
        'login_time',
        'logout_time',
        'ip_address',
        'user_agent',
        'browser',
        'platform',
        'country',
        'status',
        'failure_reason',
    ];

    protected $casts = [
        'login_time' => 'datetime',
        'logout_time' => 'datetime',
    ];

    public function member()
    {
        return $this->belongsTo(Member::class, 'member_id', 'member_id');
    }
}