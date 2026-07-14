<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Schedule extends Model
{
    protected $table = 'schedule';
    protected $primaryKey = 'schedule_id';
    public $timestamps = false;

    protected $fillable = [
        'event_id',
        'schedule_title',
        'schedule_time',
        'schedule_details',
        'add_by',
        'add_date',
        'update_by',
        'update_date',
    ];

    protected $casts = [
        'add_date' => 'datetime',
        'update_date' => 'datetime',
        'schedule_time' => 'array',
    ];

    protected $appends = [
        'start_time',
        'end_time',
        'time_range',
    ];

    public function getStartTimeAttribute(): string
    {
        return $this->schedule_time['start_time'] ?? '';
    }

    public function getEndTimeAttribute(): string
    {
        return $this->schedule_time['end_time'] ?? '';
    }
    
    public function getTimeRangeAttribute(): string
    {
        $start = $this->schedule_time['start_time'] ?? '';
        $end   = $this->schedule_time['end_time']   ?? '';

        if ($start === '' && $end === '') {
            return '';
        }

        return trim("{$start} – {$end}", ' –');
    }

    public function event()
    {
        return $this->belongsTo(Event::class, 'event_id', 'event_id');
    }
}