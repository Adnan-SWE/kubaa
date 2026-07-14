<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CommitteeSession extends Model
{
    use SoftDeletes;

    protected $table = 'committee_sessions';

    protected $fillable = [
        'title',
        'session_name',
        'start_date',
        'end_date',
        'status',
        'status_override',
        'description',
    ];

    protected $casts = [
        'start_date'      => 'date',
        'end_date'        => 'date',
        'status_override' => 'boolean',
        'created_at'      => 'datetime',
        'updated_at'      => 'datetime',
        'deleted_at'      => 'datetime',
    ];

    // ─── Relationships ────────────────────────────────────────────────────

    public function members(): HasMany
    {
        return $this->hasMany(CommitteeMember::class, 'committee_session_id')
                    ->orderBy('display_order')
                    ->orderBy('member_name');
    }

    public function publishedMembers(): HasMany
    {
        return $this->hasMany(CommitteeMember::class, 'committee_session_id')
                    ->where('is_published', true)
                    ->orderBy('display_order')
                    ->orderBy('member_name');
    }

    // ─── Computed status ──────────────────────────────────────────────────

    /**
     * Recalculate and persist the status from start/end dates.
     * No-op when status_override is true (admin has locked it).
     */
    public function syncStatus(): void
    {
        if ($this->status_override) {
            return;
        }

        $today  = Carbon::today();
        $status = match (true) {
            $today->lt($this->start_date) => 'upcoming',
            $today->gt($this->end_date)   => 'expired',
            default                        => 'active',
        };

        if ($this->status !== $status) {
            $this->update(['status' => $status]);
        }
    }

    // ─── Scopes ───────────────────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }
}