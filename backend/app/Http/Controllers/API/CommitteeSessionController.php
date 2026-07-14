<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Http\Resources\CommitteeSessionResource;
use App\Models\CommitteeSession;
use Illuminate\Http\Request;

/**
 * CommitteeSessionController
 *
 * Admin routes  — authenticated (auth:sanctum)
 *   GET    /api/committee-sessions             index
 *   POST   /api/committee-sessions             store
 *   GET    /api/committee-sessions/{id}        show
 *   PUT    /api/committee-sessions/{id}        update
 *   DELETE /api/committee-sessions/{id}        destroy
 *   PATCH  /api/committee-sessions/{id}/status overrideStatus
 *
 * Public routes — no auth
 *   GET /api/public/committee-sessions         publicIndex
 *   GET /api/public/committee-sessions/active  publicActive
 *   GET /api/public/committee-sessions/{id}    publicShow
 */
class CommitteeSessionController extends Controller
{
    // ══════════════════════ ADMIN ══════════════════════════════════════════

    /**
     * Paginated list with member count; auto-syncs status for each session.
     */
    public function index(Request $request)
    {
        $query = CommitteeSession::withCount('members');

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('session_name', 'like', "%{$search}%");
            });
        }

        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        $sortField = in_array($request->input('sort_field'), ['title', 'start_date', 'created_at'])
            ? $request->input('sort_field')
            : 'start_date';
        $sortOrder = $request->input('sort_order', 'desc') === 'asc' ? 'asc' : 'desc';

        $sessions = $query->orderBy($sortField, $sortOrder)
                          ->paginate((int) $request->input('per_page', 15))
                          ->appends($request->query());

        // Sync computed status for each loaded session
        $sessions->each(fn ($s) => $s->syncStatus());

        return CommitteeSessionResource::collection($sessions);
    }

    /**
     * Show a single session with its members.
     */
    public function show($id)
    {
        $session = CommitteeSession::with('members')->withCount('members')->findOrFail($id);
        $session->syncStatus();

        return new CommitteeSessionResource($session);
    }

    /**
     * Create a new committee session.
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'title'           => 'required|string|max:255',
            'session_name'    => 'required|string|max:100|unique:committee_sessions,session_name',
            'start_date'      => 'required|date',
            'end_date'        => 'required|date|after_or_equal:start_date',
            'status'          => 'sometimes|in:upcoming,active,expired',
            'status_override' => 'sometimes|boolean',
            'description'     => 'nullable|string',
        ]);

        // If admin doesn't supply a status, compute it from dates
        if (! isset($data['status'])) {
            $data['status'] = $this->computeStatus($data['start_date'], $data['end_date']);
        }

        $session = CommitteeSession::create($data);

        return (new CommitteeSessionResource($session->loadCount('members')))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Update an existing session.
     */
    public function update(Request $request, $id)
    {
        $session = CommitteeSession::findOrFail($id);

        $data = $request->validate([
            'title'           => 'sometimes|string|max:255',
            'session_name'    => "sometimes|string|max:100|unique:committee_sessions,session_name,{$id}",
            'start_date'      => 'sometimes|date',
            'end_date'        => 'sometimes|date|after_or_equal:start_date',
            'status'          => 'sometimes|in:upcoming,active,expired',
            'status_override' => 'sometimes|boolean',
            'description'     => 'nullable|string',
        ]);

        $session->update($data);

        // If dates changed but no explicit status provided, recompute
        if ((isset($data['start_date']) || isset($data['end_date'])) && ! isset($data['status']) && ! $session->status_override) {
            $session->syncStatus();
        }

        return new CommitteeSessionResource($session->fresh()->loadCount('members'));
    }

    /**
     * Delete a session — cascades to its members via DB foreign key.
     */
    public function destroy($id)
    {
        $session = CommitteeSession::findOrFail($id);
        $session->delete();

        return response()->json(['message' => 'Committee session deleted successfully.']);
    }

    /**
     * Manually override the status of a session.
     */
    public function overrideStatus(Request $request, $id)
    {
        $session = CommitteeSession::findOrFail($id);

        $data = $request->validate([
            'status'          => 'required|in:upcoming,active,expired',
            'status_override' => 'sometimes|boolean',
        ]);

        $session->update([
            'status'          => $data['status'],
            'status_override' => $data['status_override'] ?? true,
        ]);

        return new CommitteeSessionResource($session->fresh());
    }

    // ══════════════════════ PUBLIC ═════════════════════════════════════════

    /**
     * List all sessions (no members loaded) — for the session picker.
     */
    public function publicIndex(Request $request)
    {
        $sessions = CommitteeSession::withCount('publishedMembers')
            ->orderBy('start_date', 'desc')
            ->get();

        $sessions->each(fn ($s) => $s->syncStatus());

        return CommitteeSessionResource::collection($sessions);
    }

    /**
     * Return the currently active session with published members.
     * Falls back to the most recent session if none is active.
     */
    public function publicActive()
    {
        $session = CommitteeSession::with('publishedMembers')
            ->active()
            ->first();

        if (! $session) {
            $session = CommitteeSession::with('publishedMembers')
                ->orderBy('start_date', 'desc')
                ->first();
        }

        if (! $session) {
            return response()->json(['data' => null], 200);
        }

        $session->syncStatus();

        return new CommitteeSessionResource($session);
    }

    /**
     * Return a single session with its published members.
     */
    public function publicShow($id)
    {
        $session = CommitteeSession::with('publishedMembers')->findOrFail($id);
        $session->syncStatus();

        return new CommitteeSessionResource($session);
    }

    // ─── Helper ────────────────────────────────────────────────────────────

    private function computeStatus(string $startDate, string $endDate): string
    {
        $today = now()->startOfDay();
        return match (true) {
            $today->lt($startDate) => 'upcoming',
            $today->gt($endDate)   => 'expired',
            default                => 'active',
        };
    }
}