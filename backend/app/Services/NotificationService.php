<?php

namespace App\Services;

use App\Models\Notification;

class NotificationService
{
    /**
     * Create a notification.
     */
    public function create(
        string $type,
        string $title,
        string $message,
        string $recipientType,
        ?int $recipientId = null,
        ?string $referenceType = null,
        ?int $referenceId = null,
        ?int $createdBy = null
    ): Notification {
        return Notification::create([
            'type'            => $type,
            'title'           => $title,
            'message'         => $message,
            'recipient_type'  => $recipientType,
            'recipient_id'    => $recipientId,
            'reference_type'  => $referenceType,
            'reference_id'    => $referenceId,
            'created_by'      => $createdBy,
            'is_read'         => false,
        ]);
    }

    /**
     * Notify admins.
     */
    public function notifyAdmin(
        string $type,
        string $title,
        string $message,
        ?string $referenceType = null,
        ?int $referenceId = null,
        ?int $createdBy = null
    ): Notification {
        return $this->create(
            $type,
            $title,
            $message,
            'admin',
            null,
            $referenceType,
            $referenceId,
            $createdBy
        );
    }

    /**
     * Notify a member.
     */
    public function notifyMember(
        int $memberId,
        string $type,
        string $title,
        string $message,
        ?string $referenceType = null,
        ?int $referenceId = null,
        ?int $createdBy = null
    ): Notification {
        return $this->create(
            $type,
            $title,
            $message,
            'member',
            $memberId,
            $referenceType,
            $referenceId,
            $createdBy
        );
    }

    /**
     * Mark notification as read.
     */
    public function markAsRead(Notification $notification): bool
    {
        return $notification->update([
            'is_read' => true,
        ]);
    }

    /**
     * Mark all notifications as read.
     */
    public function markAllAsRead(string $recipientType, ?int $recipientId = null): int
    {
        return Notification::where('recipient_type', $recipientType)
            ->when($recipientId, fn ($q) => $q->where('recipient_id', $recipientId))
            ->where('is_read', false)
            ->update([
                'is_read' => true,
            ]);
    }

    /**
     * Get unread count.
     */
    public function unreadCount(string $recipientType, ?int $recipientId = null): int
    {
        return Notification::where('recipient_type', $recipientType)
            ->when($recipientId, fn ($q) => $q->where('recipient_id', $recipientId))
            ->where('is_read', false)
            ->count();
    }
}