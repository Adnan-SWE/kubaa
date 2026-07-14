<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CommitteeMember extends Model
{
    use SoftDeletes;

    protected $table = 'committee_members';

    protected $fillable = [
        'committee_session_id',
        'member_name',
        'designation',
        'photo',
        'email',
        'phone',
        'display_order',
        'bio',
        'social_links',
        'is_published',
    ];

    protected $casts = [
        'social_links'  => 'array',
        'is_published'  => 'boolean',
        'display_order' => 'integer',
        'created_at'    => 'datetime',
        'updated_at'    => 'datetime',
        'deleted_at'    => 'datetime',
    ];

    // ─── Relationship ─────────────────────────────────────────────────────

    public function session(): BelongsTo
    {
        return $this->belongsTo(CommitteeSession::class, 'committee_session_id');
    }

    // ─── Accessor: full photo URL ─────────────────────────────────────────

    public function getPhotoUrlAttribute(): ?string
    {
        if (! $this->photo) {
            return null;
        }

        // If the stored value is already a full URL, return as-is.
        if (str_starts_with($this->photo, 'http')) {
            return $this->photo;
        }

        return url('uploads/committee/' . $this->photo);
    }
}