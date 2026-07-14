<?php
// app/Models/NewsletterEmailLog.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NewsletterEmailLog extends Model
{
    protected $table = 'newsletter_email_logs';

    protected $fillable = [
        'newsletter_id',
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

    public function newsletter()
    {
        return $this->belongsTo(Newsletter::class);
    }

    public function scopeForBatch($query, string $batchId)
    {
        return $query->where('batch_id', $batchId);
    }
}