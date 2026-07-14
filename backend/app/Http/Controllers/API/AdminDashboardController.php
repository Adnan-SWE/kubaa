<?php
// app/Http/Controllers/Api/AdminDashboardController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\Album;
use App\Models\CommitteeMember;
use App\Models\ContactMessage;
use App\Models\Event;
use App\Models\GalleryImage;
use App\Models\Member;
use App\Models\Message;
use App\Models\News;
use App\Models\Video;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class AdminDashboardController extends Controller
{

    public function overview(): JsonResponse
    {
        try {
            return response()->json([
                'success' => true,
                'data' => [
                    'stats'  => $this->buildStats(),
                    'charts' => $this->buildCharts(),
                    'recent' => $this->buildRecent(),
                    'meta'   => [
                        'visitor_tracking_available' => false,
                        'generated_at' => now()->toISOString(),
                    ],
                ],
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'Unable to load dashboard overview.',
            ], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Summary cards
    // ─────────────────────────────────────────────────────────────────────────

    private function buildStats(): array
    {
        // ── Members ──────────────────────────────────────────────────────
        $memberTotals = Member::selectRaw(
            "COUNT(*) as total,
             SUM(CASE WHEN member_activestatus = 1 AND member_blocked = 0 THEN 1 ELSE 0 END) as active,
             SUM(CASE WHEN member_type = 100 THEN 1 ELSE 0 END) as lifetime,
             SUM(CASE WHEN member_approved = 0 THEN 1 ELSE 0 END) as pending_approval,
             SUM(CASE WHEN member_activestatus = 1 AND member_blocked = 0 AND member_approved = 1
                       AND member_email IS NOT NULL AND member_email != '' THEN 1 ELSE 0 END) as newsletter_eligible"
        )->first();

        // ── Events ───────────────────────────────────────────────────────
        $eventTotals = Event::selectRaw(
            "COUNT(*) as total,
             SUM(CASE WHEN event_date >= ? THEN 1 ELSE 0 END) as upcoming",
            [now()->format('Y-m-d')]
        )->first();

        // ── Contact messages ────────────────────────────────────────────
        $contactTotals = ContactMessage::selectRaw(
            "COUNT(*) as total,
             SUM(CASE WHEN is_read = 0 THEN 1 ELSE 0 END) as unread"
        )->first();

        return [
            'members' => [
                'total'            => (int) $memberTotals->total,
                'active'           => (int) $memberTotals->active,
                'lifetime'         => (int) $memberTotals->lifetime,
                'pending_approval' => (int) $memberTotals->pending_approval,
            ],
            'events' => [
                'total'    => (int) $eventTotals->total,
                'upcoming' => (int) $eventTotals->upcoming,
            ],
            'news'       => ['total' => News::count()],
            'activities' => ['total' => Activity::count()],
            'gallery' => [
                'albums' => Album::count(),
                'photos' => GalleryImage::count(),
            ],
            'videos'            => ['total' => Video::count()],
            'messages'          => ['total' => Message::count()],
            'committee_members' => ['total' => CommitteeMember::count()],
            'newsletter_subscribers' => [
                'total' => (int) $memberTotals->newsletter_eligible,
            ],
            'contact_messages' => [
                'total'  => (int) $contactTotals->total,
                'unread' => (int) $contactTotals->unread,
            ],
            // Not tracked yet — see meta.visitor_tracking_available.
            'website_visitors' => ['total' => null],
        ];
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Charts
    // ─────────────────────────────────────────────────────────────────────────

    private function buildCharts(): array
    {
        return [
            'monthly_registrations' => $this->monthlyRegistrations(),
            'members_by_batch'      => $this->membersByBatch(),
            'members_by_type'       => $this->membersByType(),
            // No visitor-tracking table exists — surfaced via meta instead
            // of faking a trend line.
            'visitor_trend' => [],
        ];
    }

    /**
     * Member registrations for each of the last 12 months (oldest → newest),
     * with months that had zero registrations explicitly filled in as 0.
     */
    private function monthlyRegistrations(): array
    {
        $start = now()->subMonths(11)->startOfMonth();

        $rows = Member::selectRaw("DATE_FORMAT(member_registrationdate, '%Y-%m') as ym, COUNT(*) as count")
            ->whereNotNull('member_registrationdate')
            ->where('member_registrationdate', '>=', $start)
            ->groupBy('ym')
            ->pluck('count', 'ym');

        $series = [];
        for ($i = 0; $i < 12; $i++) {
            $month = (clone $start)->addMonths($i);
            $key   = $month->format('Y-m');
            $series[] = [
                'month' => $key,
                'label' => $month->format('M Y'),
                'count' => (int) ($rows[$key] ?? 0),
            ];
        }

        return $series;
    }

    /**
     * Member count per batch, ordered by batch.
     */
    private function membersByBatch(): array
    {
        return Member::select('member_batch')
            ->selectRaw('COUNT(*) as count')
            ->whereNotNull('member_batch')
            ->where('member_batch', '!=', '')
            ->groupBy('member_batch')
            ->orderBy('member_batch')
            ->get()
            ->map(fn ($row) => [
                'batch' => $row->member_batch,
                'count' => (int) $row->count,
            ])
            ->values()
            ->all();
    }

    /**
     * Member count by membership type (Regular / Lifetime / Unknown),
     * matching the type codes used throughout Member/AdminMemberController.
     */
    private function membersByType(): array
    {
        $rows = Member::selectRaw(
            "CASE
                WHEN member_type = 100 THEN 'Lifetime'
                WHEN member_type = 99  THEN 'Regular'
                ELSE 'Unknown'
             END as type,
             COUNT(*) as count"
        )
            ->groupBy('type')
            ->get();

        return $rows->map(fn ($row) => [
            'type'  => $row->type,
            'count' => (int) $row->count,
        ])->values()->all();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Recent-activity widgets
    // ─────────────────────────────────────────────────────────────────────────

    private function buildRecent(): array
    {
        return [
            'members'                => $this->recentMembers(),
            'news'                   => $this->recentNews(),
            'upcoming_events'        => $this->upcomingEvents(),
            'contact_messages'       => $this->recentContactMessages(),
            'newsletter_subscribers' => $this->recentNewsletterEligibleMembers(),
            'activities'             => $this->recentActivities(),
        ];
    }

    private function recentMembers(int $limit = 8): array
    {
        return Member::select([
                'member_id', 'member_name', 'member_studentid', 'member_batch',
                'member_email', 'member_profilepic', 'member_registrationdate',
                'member_approved',
            ])
            ->orderByDesc('member_registrationdate')
            ->limit($limit)
            ->get()
            ->map(fn (Member $m) => [
                'id'         => $m->member_id,
                'name'       => $m->member_name,
                'student_id' => $m->member_studentid,
                'batch'      => $m->member_batch,
                'email'      => $m->member_email,
                'photo'      => $this->profilePhotoUrl($m->member_profilepic),
                'registered_at' => $m->member_registrationdate?->toISOString(),
                'is_approved'   => (bool) $m->member_approved,
            ])
            ->all();
    }

    private function recentNews(int $limit = 6): array
    {
        return News::whereNotNull('published_date')
            ->select(['id', 'title', 'slug', 'image', 'published_date'])
            ->orderByDesc('published_date')
            ->limit($limit)
            ->get()
            ->map(fn (News $n) => [
                'id'              => $n->id,
                'title'           => $n->title,
                'slug'            => $n->slug,
                'image_url'       => $n->image ? asset('uploads/news/' . $n->image) : null,
                'published_date'  => optional($n->published_date)->toISOString(),
            ])
            ->all();
    }

    private function upcomingEvents(int $limit = 6): array
    {
        return Event::select(['event_id', 'event_title', 'event_date', 'event_location', 'event_image'])
            ->upcoming()
            ->orderBy('event_date', 'asc') // soonest first
            ->limit($limit)
            ->get()
            ->map(fn (Event $e) => [
                'id'        => $e->event_id,
                'title'     => $e->event_title,
                'date'      => optional($e->event_date)->format('Y-m-d'),
                'location'  => $e->event_location,
                'image_url' => $e->image_url,
            ])
            ->all();
    }

    private function recentContactMessages(int $limit = 6): array
    {
        return ContactMessage::select(['id', 'name', 'email', 'subject', 'message', 'is_read', 'created_at'])
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get()
            ->map(fn (ContactMessage $c) => [
                'id'         => $c->id,
                'name'       => $c->name,
                'email'      => $c->email,
                'subject'    => $c->subject,
                'excerpt'    => \Illuminate\Support\Str::limit($c->message, 90),
                'is_read'    => (bool) $c->is_read,
                'created_at' => optional($c->created_at)->toISOString(),
            ])
            ->all();
    }

    /**
     * "Recent Newsletter Subscribers" — there is no separate subscription
     * mechanism in this app, so this surfaces the most recently registered
     * members who are eligible to receive newsletters (active, approved,
     * with an email on file), i.e. the same audience NewsletterController
     * would email in a "send to all" blast.
     */
    private function recentNewsletterEligibleMembers(int $limit = 6): array
    {
        return Member::select(['member_id', 'member_name', 'member_email', 'member_registrationdate'])
            ->active()
            ->approved()
            ->whereNotNull('member_email')
            ->where('member_email', '!=', '')
            ->orderByDesc('member_registrationdate')
            ->limit($limit)
            ->get()
            ->map(fn (Member $m) => [
                'id'            => $m->member_id,
                'name'          => $m->member_name,
                'email'         => $m->member_email,
                'registered_at' => $m->member_registrationdate?->toISOString(),
            ])
            ->all();
    }

    private function recentActivities(int $limit = 6): array
    {
        return Activity::select(['activities_id', 'activities_title', 'activities_date', 'activities_image'])
            ->orderByDesc('activities_date')
            ->limit($limit)
            ->get()
            ->map(fn (Activity $a) => [
                'id'        => $a->activities_id,
                'title'     => $a->activities_title,
                'date'      => optional($a->activities_date)->format('Y-m-d'),
                'image_url' => $a->image_url,
            ])
            ->all();
    }

    /**
     * Same convention as MemberController::getProfilePhotoUrl() — verifies
     * the file actually exists on the public disk before returning a URL,
     * so the widget never renders a broken image. Limited to a handful of
     * rows per request, so the extra disk check is negligible.
     */
    private function profilePhotoUrl(?string $filename): ?string
    {
        if (! $filename) {
            return null;
        }

        $path = 'profile/' . $filename;
        if (Storage::disk('public')->exists($path)) {
            return asset('storage/' . $path);
        }

        return null;
    }
}