<?php
// app/Http/Controllers/API/NotificationController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;

/**
 * Generic notification API — reusable across admin and member contexts,
 * and across notification types (registrations, donations, payments,
 * messages, approvals, newsletters, etc.).
 */
class NotificationController extends Controller
{
    use ApiResponse;

    /**
     * GET /api/admin/notifications
     * Admin notifications: broadcast (recipient_id null) plus any
     * addressed specifically to the logged-in admin user.
     */
    public function adminIndex(Request $request)
    {
        $admin = $request->user();
        $perPage = $request->get('per_page', 20);

        $notifications = Notification::forAdmin()
            ->where(function ($q) use ($admin) {
                $q->whereNull('recipient_id')
                  ->orWhere('recipient_id', $admin->id);
            })
            ->orderBy('created_at', 'desc')
            ->paginate($perPage);

        return $this->paginated(
            $notifications->through(fn ($n) => $n->toApiArray()),
            'Notifications retrieved successfully'
        );
    }

    /**
     * GET /api/member/notifications
     */
    public function memberIndex(Request $request)
    {
        $member = $request->user();
        $perPage = $request->get('per_page', 20);

        $notifications = Notification::forMember($member->member_id)
            ->orderBy('created_at', 'desc')
            ->paginate($perPage);

        return $this->paginated(
            $notifications->through(fn ($n) => $n->toApiArray()),
            'Notifications retrieved successfully'
        );
    }

    /**
     * POST /api/{admin|member}/notifications/{id}/read
     * (shared handler — scoping to the current user happens via the
     * recipient checks below so a member/admin can't mark someone
     * else's notification as read)
     */
    public function markAsRead(Request $request, $id)
    {
        $notification = Notification::find($id);

        if (!$notification || !$this->belongsToCurrentUser($request, $notification)) {
            return $this->error('Notification not found', 404);
        }

        $notification->update(['is_read' => true]);

        return $this->success($notification->toApiArray(), 'Notification marked as read');
    }

    /**
     * POST /api/{admin|member}/notifications/read-all
     */
    public function markAllRead(Request $request)
    {
        $query = $this->scopedQueryForCurrentUser($request);
        $query->update(['is_read' => true]);

        return $this->success(null, 'All notifications marked as read');
    }

    /**
     * GET /api/{admin|member}/notifications/unread-count
     */
    public function unreadCount(Request $request)
    {
        $count = $this->scopedQueryForCurrentUser($request)->unread()->count();

        return $this->success(['unread_count' => $count], 'Unread count retrieved successfully');
    }

    /**
     * Determine whether a notification belongs to the current
     * authenticated user (admin or member), based on the guard/model
     * behind $request->user().
     */
    private function belongsToCurrentUser(Request $request, Notification $notification): bool
    {
        $user = $request->user();

        if ($notification->recipient_type === Notification::RECIPIENT_MEMBER) {
            return isset($user->member_id) && $notification->recipient_id === $user->member_id;
        }

        // Admin notifications: broadcast (null) or addressed to this admin.
        return $notification->recipient_id === null || $notification->recipient_id === $user->id;
    }

    /**
     * Build a query scoped to whichever type of user is currently
     * authenticated (Member vs admin User).
     */
    private function scopedQueryForCurrentUser(Request $request)
    {
        $user = $request->user();

        if (isset($user->member_id)) {
            return Notification::forMember($user->member_id);
        }

        return Notification::forAdmin()
            ->where(function ($q) use ($user) {
                $q->whereNull('recipient_id')
                  ->orWhere('recipient_id', $user->id);
            });
    }
}