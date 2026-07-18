<?php
// app/Models/Member.php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;

class Member extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, HasRoles;

    protected $table = 'member';
    protected $primaryKey = 'member_id';
    public $timestamps = false;

    protected $fillable = [
        'member_studentid',
        'member_password',
        'member_forcedpasswordchange',
        'member_activestatus',
        'member_type',
        'member_registrationpaid',
        'member_registrationpaidammount',
        'member_expiredate',
        'member_membershipstatus',
        'member_accesskey',
        'member_name',
        'member_email',
        'member_mobile',
        'member_gender',
        'member_dob',
        'member_degree',
        'member_batch',
        'member_bloodgroup',
        'member_profilepic',
        'member_profilepic_thm',
        'member_approved',
        'member_blocked',
        'member_paymentcomplete',
        'member_lastlogin',
        'member_registrationdate',
        'member_nextexpiredate',
        'member_registrationkey',
        'member_registrationtype',
        'member_statusnote',
    ];

    protected $hidden = [
        'member_password',
        'member_accesskey',
        'member_registrationkey',
        'remember_token',
    ];

    protected $casts = [
        'member_dob' => 'date:Y-m-d',
        'member_expiredate' => 'date:Y-m-d',
        'member_registrationdate' => 'datetime',
        'member_nextexpiredate' => 'date:Y-m-d',
        'member_approved' => 'boolean',
        'member_blocked' => 'boolean',
        'member_activestatus' => 'boolean',
        'member_registrationpaid' => 'boolean',
        'member_paymentcomplete' => 'boolean',
        'member_forcedpasswordchange' => 'boolean',
    ];

    /**
     * Laravel Authentication Methods
     */
    public function getAuthIdentifierName()
    {
        return 'member_id';
    }

    public function getAuthIdentifier()
    {
        return $this->getKey();
    }

    public function getAuthPassword()
    {
        return $this->member_password;
    }

    public function getEmailForPasswordReset()
    {
        return $this->member_email;
    }

    public function getEmailForVerification()
    {
        return $this->member_email;
    }

    /**
     * Relationships
     */
    public function detail()
    {
        return $this->hasOne(MemberDetail::class, 'member_id', 'member_id');
    }

    public function payments()
    {
        return $this->hasMany(MemberPayment::class, 'member_id', 'member_id');
    }

    public function membershipStatus()
    {
        return $this->hasOne(MembershipStatus::class, 'member_id', 'member_id');
    }

    public function logs()
    {
        return $this->hasMany(MemberLog::class, 'member_id', 'member_id');
    }

    public function publications()
    {
        return $this->hasMany(MemberPublication::class, 'member_id', 'member_id');
    }

    public function sslSessions()
    {
        return $this->hasMany(SslUserSessionKey::class, 'member_id', 'member_id');
    }

    public function passRecovs()
    {
        return $this->hasMany(PassRecov::class, 'member_id', 'member_id');
    }

    public function validateOtps()
    {
        return $this->hasMany(ValidateOtp::class, 'member_id', 'member_id');
    }

    public function loginOtps()
    {
        return $this->hasMany(MemberLoginOtp::class, 'member_id', 'member_id');
    }

    public function loginHistory()
    {
        return $this->hasMany(MemberLoginHistory::class, 'member_id', 'member_id');
    }

    // public function devices()
    // {
    //     return $this->hasMany(MemberDevice::class, 'member_id', 'member_id');
    // }

    /**
     * Accessors
     */
    public function getIsActiveAttribute()
    {
        return (bool) ($this->member_activestatus && !$this->member_blocked);
    }

    public function getIsMembershipValidAttribute()
    {
        if ($this->member_type == 100) {
            return true;
        }
        
        if (!$this->member_expiredate) {
            return false;
        }
        
        return now()->lessThanOrEqualTo($this->member_expiredate);
    }

    public function getMembershipTypeLabelAttribute()
    {
        return match($this->member_type) {
            99 => 'Regular Member',
            100 => 'Lifetime Member',
            default => 'Unknown'
        };
    }

    public function getMembershipStatusLabelAttribute()
    {
        return match($this->member_membershipstatus) {
            -1 => 'Pending Payment',
            0 => 'Expired',
            1 => 'Active',
            default => 'Unknown'
        };
    }

    public function getFullProfileAttribute()
    {
        return [
            'id' => $this->member_id,
            'student_id' => $this->member_studentid,
            'name' => $this->member_name,
            'email' => $this->member_email,
            'mobile' => $this->member_mobile,
            'gender' => $this->member_gender,
            'dob' => $this->member_dob?->format('Y-m-d'),
            'degree' => $this->member_degree,
            'batch' => $this->member_batch,
            'blood_group' => $this->member_bloodgroup,
            'profile_pic' => $this->member_profilepic,
            'membership_type' => $this->membership_type_label,
            'membership_status' => $this->membership_status_label,
            'expiry_date' => $this->member_expiredate?->format('Y-m-d'),
            'is_active' => $this->is_active,
            'is_membership_valid' => $this->is_membership_valid,
            'registration_date' => $this->member_registrationdate?->format('Y-m-d H:i:s'),
        ];
    }

    /**
     * Scopes
     */
    public function scopeActive($query)
    {
        return $query->where('member_activestatus', 1)
                     ->where('member_blocked', 0);
    }

    public function scopeApproved($query)
    {
        return $query->where('member_approved', 1);
    }

    public function scopeValidMembership($query)
    {
        return $query->where(function ($q) {
            $q->where('member_type', 100)
              ->orWhere('member_expiredate', '>=', now());
        });
    }

    public function scopeByBatch($query, $batch)
    {
        return $query->where('member_batch', $batch);
    }

    public function scopeByDegree($query, $degree)
    {
        return $query->where('member_degree', $degree);
    }

    /**
     * Helpers
     */
    public function logActivity($action, $ip = null, $note = null)
    {
        return $this->logs()->create([
            'memberlog_action' => $action,
            'memberlog_ip' => $ip ?? request()->ip(),
            'memberlog_location' => request()->userAgent(),
            'memberlog_date' => now()->format('Y-m-d'),
            'memberlog_actionnote' => $note,
            'memberlog_accesskey' => $this->member_accesskey,
        ]);
    }
}