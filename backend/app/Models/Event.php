<?php
// app/Models/Event.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Event extends Model
{
    protected $table = 'events';
    protected $primaryKey = 'event_id';
    public $timestamps = false;

    protected $fillable = [
        'event_title',
        'event_date',
        'event_location',
        'event_image',
        'event_detail',
        'event_onhomepage',
        'add_by',
        'add_date',
        'update_by',
        'update_date',
        // Email-distribution tracking fields. CRUD payloads never send these
        // directly — they're only ever written by EventController::send().
        'last_sent_at',
        'last_sent_by',
        'total_sent',
        'send_status',
    ];

    protected $casts = [
        'event_date'       => 'date:Y-m-d',
        'add_date'         => 'datetime',
        'update_date'      => 'datetime',
        'event_onhomepage' => 'boolean',
        'last_sent_at'     => 'datetime',
    ];

    protected $appends = [
        'image_url',
        'status',
    ];

    // ─────────────────────────────────────────────────────────────────────────
    // Relations
    // ─────────────────────────────────────────────────────────────────────────

    public function schedules()
    {
        return $this->hasMany(Schedule::class, 'event_id', 'event_id');
    }

    // Explicit FK on both sides — Event's primary key is `event_id`, not the
    // default `id`, unlike Newsletter's emailLogs() relation.
    public function emailLogs()
    {
        return $this->hasMany(EventEmailLog::class, 'event_id', 'event_id');
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Computed / appended attributes
    // ─────────────────────────────────────────────────────────────────────────

    public function getImageUrlAttribute(): ?string
    {
        if (! $this->event_image) {
            return null;
        }

        // Images now live directly in public/uploads/events (no Storage
        // disk, no symlink) — asset() just prefixes APP_URL.
        return asset('uploads/events/' . $this->event_image);
    }

    /**
     * Returns "upcoming" when the event date is today or in the future,
     * "past" otherwise.  Returns null when event_date is not set.
     */
    public function getStatusAttribute(): ?string
    {
        if (! $this->event_date) {
            return null;
        }

        return $this->event_date->format('Y-m-d') >= now()->format('Y-m-d')
            ? 'upcoming'
            : 'past';
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Query scopes
    // ─────────────────────────────────────────────────────────────────────────

    public function scopeHomepage($query)
    {
        return $query->where('event_onhomepage', 1);
    }

    public function scopeUpcoming($query)
    {
        return $query->where('event_date', '>=', now()->format('Y-m-d'));
    }

    public function scopePast($query)
    {
        return $query->where('event_date', '<', now()->format('Y-m-d'));
    }

    public function scopeOrderByDate($query)
    {
        return $query->orderBy('event_date', 'desc');
    }
}