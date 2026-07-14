<?php
// app/Models/Notification.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Generic, reusable notification.
 *
 * Not tied to member registrations specifically — `type` +
 * `reference_type` / `reference_id` allow this same table/model to be
 * reused for donations, payments, messages, approvals, newsletters,
 * and any future feature that needs an in-app or admin/member
 * notification, without requiring schema changes.
 */
class Notification extends Model
{
    protected $table = 'notifications';

    // Common types (illustrative — not exhaustive; any string is valid).
    public const TYPE_MEMBER_REGISTRATION = 'member_registration';
    public const TYPE_MEMBER_APPROVED = 'member_approved';
    public const TYPE_MEMBER_BLOCKED = 'member_blocked';

    public const RECIPIENT_ADMIN = 'admin';
    public const RECIPIENT_MEMBER = 'member';

    protected $fillable = [
        'type',
        'title',
        'message',
        'reference_type',
        'reference_id',
        'recipient_type',
        'recipient_id',
        'is_read',
        'created_by',
    ];

    protected $casts = [
        'is_read' => 'boolean',
        'reference_id' => 'integer',
        'recipient_id' => 'integer',
        'created_by' => 'integer',
    ];

    /**
     * Scopes
     */
    public function scopeForAdmin($query)
    {
        return $query->where('recipient_type', self::RECIPIENT_ADMIN);
    }

    public function scopeForMember($query, $memberId)
    {
        return $query->where('recipient_type', self::RECIPIENT_MEMBER)
                     ->where('recipient_id', $memberId);
    }

    public function scopeUnread($query)
    {
        return $query->where('is_read', false);
    }

    /**
     * API-friendly array representation.
     */
    public function toApiArray(): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'title' => $this->title,
            'message' => $this->message,
            'is_read' => (bool) $this->is_read,
            'created_at' => $this->created_at?->format('Y-m-d H:i:s'),
            'reference' => $this->reference_type ? [
                'type' => $this->reference_type,
                'id' => $this->reference_id,
            ] : null,
        ];
    }
}