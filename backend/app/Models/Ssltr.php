<?php
// app/Models/Ssltr.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Ssltr extends Model
{
    protected $table = 'ssltr';
    protected $primaryKey = 'ssltr_id';
    public $timestamps = false;

    protected $fillable = [
        'ssltr_ssltrid',
        'ssltr_valid',
        'ssltr_ammountrcv',
        'ssltr_status',
        'ssltr_note',
        'ssltr_date',
        'ssltr_trdata',
        'ssltr_udateon',
    ];

    protected $casts = [
        'ssltr_date' => 'date:Y-m-d',
        'ssltr_udateon' => 'datetime',
        'ssltr_ammountrcv' => 'decimal:2',
    ];
}