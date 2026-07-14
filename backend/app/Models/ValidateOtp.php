<?php
// app/Models/ValidateOtp.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ValidateOtp extends Model
{
    protected $table = 'validateotp';
    protected $primaryKey = 'validateotp_id';
    public $timestamps = false;

    const TYPE_EMAIL_VERIFICATION = 1;
    const TYPE_PHONE_VERIFICATION = 2;
    const TYPE_PASSWORD_RESET = 3;

    protected $fillable = [
        'member_id',
        'validateotp_for',
        'validateotp_status',
        'validateotp_sendto',
        'validateotp_key',
        'validateotp_code',
        'validateotp_expiredate',
        'validateotp_note',
        'validateotp_addon',
    ];

    protected $casts = [
        'validateotp_expiredate' => 'datetime',
        'validateotp_addon' => 'datetime',
        'validateotp_status' => 'boolean',
    ];

    public function member()
    {
        return $this->belongsTo(Member::class, 'member_id', 'member_id');
    }

    public function isValid()
    {
        return $this->validateotp_status == 0 && $this->validateotp_expiredate >= now();
    }

    public function getTypeLabelAttribute()
    {
        return match($this->validateotp_for) {
            self::TYPE_EMAIL_VERIFICATION => 'Email Verification',
            self::TYPE_PHONE_VERIFICATION => 'Phone Verification',
            self::TYPE_PASSWORD_RESET => 'Password Reset',
            default => 'Unknown'
        };
    }

    public function markAsVerified()
    {
        $this->update(['validateotp_status' => 1]);
    }
}