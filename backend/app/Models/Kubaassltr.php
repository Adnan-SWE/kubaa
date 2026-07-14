<?php
// app/Models/Kubaassltr.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Kubaassltr extends Model
{
    protected $table = 'kubaassltr';
    protected $primaryKey = 'kubaassltr_id';
    public $timestamps = false;

    protected $fillable = [
        'memberpayment_id',
        'kubaassltr_bank_tran_id',
        'kubaassltr_risk_level',
        'kubaassltr_risk_title',
        'kubaassltr_status',
        'kubaassltr_val_id',
        'kubaassltr_verify_sign',
        'kubaassltr_verify_sign_sha2',
        'kubaassltr_paidamount',
        'kubaassltr_receivedamount',
        'kubaassltr_paymentvalid',
        'kubaassltr_ipnresponse',
        'kubaassltr_trvalidresponse',
        'kubaassltr_notes',
        'kubaassltr_updateon',
    ];

    protected $casts = [
        'kubaassltr_updateon' => 'datetime',
        'kubaassltr_paidamount' => 'decimal:2',
        'kubaassltr_receivedamount' => 'decimal:2',
        'kubaassltr_paymentvalid' => 'boolean',
    ];

    public function payment()
    {
        return $this->belongsTo(MemberPayment::class, 'memberpayment_id', 'memberpayment_id');
    }

    public function getIpnResponseArrayAttribute()
    {
        return json_decode($this->kubaassltr_ipnresponse, true);
    }

    public function getTrValidResponseArrayAttribute()
    {
        return json_decode($this->kubaassltr_trvalidresponse, true);
    }

    public function getIsValidAttribute()
    {
        return $this->kubaassltr_paymentvalid == 1;
    }

    public function getStatusBadgeAttribute()
    {
        $colors = [
            'VALID' => 'success',
            'FAILED' => 'danger',
            'CANCELLED' => 'warning',
            'PENDING' => 'info',
        ];

        return $colors[$this->kubaassltr_status] ?? 'secondary';
    }
}