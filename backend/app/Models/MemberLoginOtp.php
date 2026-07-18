<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MemberLoginOtp extends Model
{
    public const PURPOSE_LOGIN = 'login';
    public const PURPOSE_PASSWORD_RESET = 'password_reset';
    public const PURPOSE_EMAIL_VERIFICATION = 'email_verification';

    protected $table = 'member_login_otps';

    protected $fillable = [
        'member_id',
        'email',
        'otp_code',
        'purpose',
        'reference',
        'expires_at',
        'verified_at',
        'attempts',
        'max_attempts',
        'ip_address',
        'user_agent',
    ];

    // ✅ Never expose the hashed OTP or internal reference through API responses
    protected $hidden = [
        'otp_code',
    ];

    protected $casts = [
        'expires_at' => 'datetime',
        'verified_at' => 'datetime',
        'attempts' => 'integer',
        'max_attempts' => 'integer',
    ];

    public function member()
    {
        return $this->belongsTo(Member::class, 'member_id', 'member_id');
    }

    public function isExpired(): bool
    {
        return now()->greaterThan($this->expires_at);
    }

    public function isVerified(): bool
    {
        return !is_null($this->verified_at);
    }

    public function hasExceededAttempts(): bool
    {
        return $this->attempts >= $this->max_attempts;
    }

    public function scopeActive($query)
    {
        return $query->whereNull('verified_at');
    }

    public function scopeForPurpose($query, string $purpose)
    {
        return $query->where('purpose', $purpose);
    }
}