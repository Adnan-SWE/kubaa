<?php
// app/Models/MemberPayment.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MemberPayment extends Model
{
    protected $table = 'memberpayment';
    protected $primaryKey = 'memberpayment_id';
    public $timestamps = false;

    // ─── Status Constants (Based on Your Core PHP Database) ──────────────
    
    const STATUS_PENDING = 0;      // Payment initiated
    const STATUS_PROCESSING = 1;   // Being processed by SSL
    const STATUS_COMPLETED = 2;    // ✅ Payment successful (Core PHP uses this)
    const STATUS_FAILED = 3;       // Payment failed
    const STATUS_CANCELLED = 4;    // Cancelled by user

    // ─── Type Constants ────────────────────────────────────────────────────
    
    const TYPE_UPGRADE = 1;        // New member registration
    const TYPE_RENEW = 2;          // Membership renewal

    // ─── Method Constants ──────────────────────────────────────────────────
    
    const METHOD_ONLINE = 1;       // SSL Commerz
    const METHOD_OFFLINE = 2;      // Manual payment

    // ─── Membership Type Constants ─────────────────────────────────────────
    
    const MEMBERSHIP_REGULAR = 99;
    const MEMBERSHIP_LIFETIME = 100;

    protected $fillable = [
        'member_id',
        'memberpayment_type',
        'memberpayment_method',
        'memberpayment_foryear',
        'memberpayment_membershiptype',
        'memberpayment_status',
        'memberpayment_code',
        'memberpayment_billamount',
        'memberpayment_paidamount',
        'memberpayment_amountreceived',
        'memberpayment_date',
        'memberpayment_accesskey',
        'memberpayment_sslkey',
        'memberpayment_sslresponse',
        'memberpayment_systemmsg',
        'memberpayment_adminnote',
    ];

    protected $casts = [
        'memberpayment_date' => 'date:Y-m-d',
        'memberpayment_updateon' => 'datetime',
        'memberpayment_billamount' => 'decimal:2',
        'memberpayment_paidamount' => 'decimal:2',
        'memberpayment_amountreceived' => 'decimal:2',
    ];

    // ─── Relationships ──────────────────────────────────────────────────────

    public function member()
    {
        return $this->belongsTo(Member::class, 'member_id', 'member_id');
    }

    public function sslTransaction()
    {
        return $this->hasOne(Kubaassltr::class, 'memberpayment_id', 'memberpayment_id');
    }

    public function membershipLog()
    {
        return $this->hasOne(MembershipStatusLog::class, 'memberpayment_id', 'memberpayment_id');
    }

    public function sslSession()
    {
        return $this->hasOne(SslUserSessionKey::class, 'memberpayment_id', 'memberpayment_id');
    }

    // ─── Scopes ─────────────────────────────────────────────────────────────

    /**
     * Scope for completed payments (status = 2)
     * This matches your Core PHP query: WHERE memberpayment_status = '2'
     */
    public function scopeCompleted($query)
    {
        return $query->where('memberpayment_status', self::STATUS_COMPLETED);
    }

    public function scopePending($query)
    {
        return $query->where('memberpayment_status', self::STATUS_PENDING);
    }

    public function scopeProcessing($query)
    {
        return $query->where('memberpayment_status', self::STATUS_PROCESSING);
    }

    public function scopeFailed($query)
    {
        return $query->where('memberpayment_status', self::STATUS_FAILED);
    }

    public function scopeCancelled($query)
    {
        return $query->where('memberpayment_status', self::STATUS_CANCELLED);
    }

    public function scopeUpgrade($query)
    {
        return $query->where('memberpayment_type', self::TYPE_UPGRADE);
    }

    public function scopeRenew($query)
    {
        return $query->where('memberpayment_type', self::TYPE_RENEW);
    }

    public function scopeOnline($query)
    {
        return $query->where('memberpayment_method', self::METHOD_ONLINE);
    }

    public function scopeOffline($query)
    {
        return $query->where('memberpayment_method', self::METHOD_OFFLINE);
    }

    public function scopeByYear($query, $year)
    {
        return $query->where('memberpayment_foryear', $year);
    }

    public function scopeByMembershipType($query, $type)
    {
        return $query->where('memberpayment_membershiptype', $type);
    }

    // ─── Accessors ──────────────────────────────────────────────────────────

    /**
     * Get status label based on Core PHP values
     */
    public function getStatusLabelAttribute()
    {
        return match((int)$this->memberpayment_status) {
            self::STATUS_PENDING => 'Pending',
            self::STATUS_PROCESSING => 'Processing',
            self::STATUS_COMPLETED => 'Completed',
            self::STATUS_FAILED => 'Failed',
            self::STATUS_CANCELLED => 'Cancelled',
            default => 'Unknown'
        };
    }

    /**
     * Get status badge color for UI
     */
    public function getStatusBadgeAttribute()
    {
        return match((int)$this->memberpayment_status) {
            self::STATUS_PENDING => 'warning',
            self::STATUS_PROCESSING => 'info',
            self::STATUS_COMPLETED => 'success',
            self::STATUS_FAILED => 'danger',
            self::STATUS_CANCELLED => 'secondary',
            default => 'dark'
        };
    }

    /**
     * Get type label (Upgrade/Renew)
     */
    public function getTypeLabelAttribute()
    {
        return match($this->memberpayment_type) {
            self::TYPE_UPGRADE => 'New Registration',
            self::TYPE_RENEW => 'Renewal',
            default => 'Unknown'
        };
    }

    /**
     * Get method label (Online/Offline)
     */
    public function getMethodLabelAttribute()
    {
        return match($this->memberpayment_method) {
            self::METHOD_ONLINE => 'Online (SSL)',
            self::METHOD_OFFLINE => 'Offline',
            default => 'Not Defined'
        };
    }

    /**
     * Get membership type label
     */
    public function getMembershipTypeLabelAttribute()
    {
        return match($this->memberpayment_membershiptype) {
            self::MEMBERSHIP_REGULAR => 'Regular Member (Yearly)',
            self::MEMBERSHIP_LIFETIME => 'Lifetime Member',
            default => 'Registered Only'
        };
    }

    /**
     * Get payment received description (matches Core PHP)
     */
    public function getReceivedForAttribute()
    {
        $description = '';
        
        if ($this->memberpayment_type == self::TYPE_UPGRADE) {
            $description = 'Registration Fee';
        } elseif ($this->memberpayment_type == self::TYPE_RENEW) {
            $description = 'Renewal Fee';
        }
        
        if ($this->memberpayment_membershiptype == self::MEMBERSHIP_LIFETIME) {
            $description .= ' - Lifetime Membership';
        } elseif ($this->memberpayment_membershiptype == self::MEMBERSHIP_REGULAR) {
            $description .= ' - Yearly Renewal For ' . $this->memberpayment_foryear;
        }
        
        return $description ?: 'Member Registration Fee';
    }

    /**
     * Get payment method display (matches Core PHP)
     */
    public function getPaymentMethodDisplayAttribute()
    {
        if ($this->memberpayment_method == self::METHOD_ONLINE) {
            return 'Online <br> Payment Code: ' . $this->memberpayment_code;
        } elseif ($this->memberpayment_method == self::METHOD_OFFLINE) {
            return 'Offline Payment';
        }
        return 'Not Defined';
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    /**
     * Mark payment as completed (status = 2)
     */
    public function markAsCompleted()
    {
        $this->update([
            'memberpayment_status' => self::STATUS_COMPLETED,
            'memberpayment_paidamount' => $this->memberpayment_billamount,
            'memberpayment_amountreceived' => $this->memberpayment_billamount,
        ]);
    }

    /**
     * Mark payment as processing (status = 1)
     */
    public function markAsProcessing()
    {
        $this->update([
            'memberpayment_status' => self::STATUS_PROCESSING,
        ]);
    }

    /**
     * Mark payment as failed (status = 3)
     */
    public function markAsFailed($reason = null)
    {
        $this->update([
            'memberpayment_status' => self::STATUS_FAILED,
            'memberpayment_systemmsg' => $reason,
        ]);
    }

    /**
     * Mark payment as cancelled (status = 4)
     */
    public function markAsCancelled()
    {
        $this->update([
            'memberpayment_status' => self::STATUS_CANCELLED,
        ]);
    }

    /**
     * Check if payment is completed
     */
    public function isCompleted()
    {
        return $this->memberpayment_status == self::STATUS_COMPLETED;
    }

    /**
     * Check if payment is pending
     */
    public function isPending()
    {
        return $this->memberpayment_status == self::STATUS_PENDING;
    }

    /**
     * Check if payment is processing
     */
    public function isProcessing()
    {
        return $this->memberpayment_status == self::STATUS_PROCESSING;
    }

    /**
     * Check if payment is failed
     */
    public function isFailed()
    {
        return $this->memberpayment_status == self::STATUS_FAILED;
    }

    /**
     * Check if payment is cancelled
     */
    public function isCancelled()
    {
        return $this->memberpayment_status == self::STATUS_CANCELLED;
    }

    /**
     * ✅ Get the age of the payment in minutes
     */
    public function getAgeInMinutesAttribute()
    {
        // Use updateon if available (has time), fallback to date
        $timestamp = $this->memberpayment_updateon ?? $this->memberpayment_date;
        
        if (!$timestamp) {
            return 0;
        }
        
        return now()->diffInMinutes($timestamp);
    }

    /**
     * ✅ Check if payment is expired (older than 30 minutes)
     */
    public function isExpired($timeoutMinutes = 30)
    {
        return $this->age_in_minutes > $timeoutMinutes;
    }

    /**
     * ✅ Get time remaining before expiry
     */
    public function getTimeRemainingAttribute($timeoutMinutes = 30)
    {
        return max(0, $timeoutMinutes - $this->age_in_minutes);
    }
}