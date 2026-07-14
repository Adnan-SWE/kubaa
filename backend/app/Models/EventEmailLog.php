<?php
// app/Models/EventEmailLog.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EventEmailLog extends Model
{
    protected $table = 'event_email_logs';

    protected $fillable = [
        'event_id',
        'member_id',
        'recipient_name',
        'recipient_email',
        'batch_id',
        'status',
        'error_message',
        'sent_at',
    ];

    protected $casts = [
        'sent_at' => 'datetime',
    ];

    public function event()
    {
        return $this->belongsTo(Event::class, 'event_id', 'event_id');
    }

    public function scopeForBatch($query, string $batchId)
    {
        return $query->where('batch_id', $batchId);
    }
}