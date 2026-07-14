<?php
// app/Models/SslUserSessionKey.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SslUserSessionKey extends Model
{
    protected $table = 'sslusersessionkey';
    protected $primaryKey = 'sslusersessionkey_id';
    public $timestamps = false;

    protected $fillable = [
        'sslusersessionkey_key',
        'sslusersessionkey_token',
        'member_id',
        'memberpayment_id',
        'sslusersessionkey_accesskey',
        'sslusersessionkey_updateon',
    ];

    protected $casts = [
        'sslusersessionkey_updateon' => 'datetime',
    ];

    public function member()
    {
        return $this->belongsTo(Member::class, 'member_id', 'member_id');
    }

    public function payment()
    {
        return $this->belongsTo(MemberPayment::class, 'memberpayment_id', 'memberpayment_id');
    }

    public function isValid($token)
    {
        return $this->sslusersessionkey_token == $token;
    }
}