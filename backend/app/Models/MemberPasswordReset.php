<?php
// app/Models/MemberPasswordReset.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MemberPasswordReset extends Model
{
    protected $table = 'member_password_resets';

    protected $primaryKey = 'email';

    public $incrementing = false;

    protected $keyType = 'string';

    public $timestamps = false;

    protected $fillable = [
        'email',
        'token',
        'created_at',
    ];

    protected $casts = [
        'created_at' => 'datetime',
    ];
}