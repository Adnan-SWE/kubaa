<?php
// app/Models/Newsletter.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Newsletter extends Model
{
    protected $table = 'newsletters';

    protected $fillable = [
        'name',
        'file',
        // Email-distribution tracking fields. CRUD payloads never send these
        // directly — they're only ever written by NewsletterController::send().
        'last_sent_at',
        'last_sent_by',
        'total_sent',
        'send_status',
    ];

    protected $appends = [
        'file_url',
    ];

    protected $casts = [
        'last_sent_at' => 'datetime',
    ];

    // ─────────────────────────────────────────────────────────────────────────
    // Computed / appended attributes
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Full public URL for the stored PDF.
     * Files live in public/uploads/newsletters/ (no Storage disk / symlink),
     * so asset() is sufficient — same pattern as Event::getImageUrlAttribute().
     */
    public function getFileUrlAttribute(): ?string
    {
        if (! $this->file) {
            return null;
        }

        return asset('uploads/newsletters/' . $this->file);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Relationships
    // ─────────────────────────────────────────────────────────────────────────

    public function emailLogs()
    {
        return $this->hasMany(NewsletterEmailLog::class);
    }
}