<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Http\Resources\CommitteeMemberResource;
use App\Models\CommitteeMember;
use App\Models\CommitteeSession;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Validation\ValidationException;

/**
 * CommitteeMemberController
 *
 * Admin routes (auth:sanctum):
 *   GET    /api/committee-sessions/{sessionId}/members
 *   POST   /api/committee-sessions/{sessionId}/members
 *   GET    /api/committee-members/{id}
 *   POST   /api/committee-members/{id}/update     (multipart image swap)
 *   DELETE /api/committee-members/{id}
 *   PATCH  /api/committee-members/{id}/toggle-publish
 *
 * Public routes:
 *   GET /api/public/committee-sessions/{sessionId}/members
 *   GET /api/public/committee-members/{id}
 */
class CommitteeMemberController extends Controller
{
    /**
     * Maximum number of members allowed per designation within a single
     * session. Comparison is always case-insensitive. Designations not
     * listed here have no count restriction.
     *
     * Key   = normalised designation (lowercase, trimmed)
     * Value = max members allowed with that designation, per session
     */
    private const DESIGNATION_LIMITS = [
        'president'             => 1,
        'vice president'        => 2,
        'general secretary'     => 1,
        'joint secretary'       => 2,
        'treasurer'             => 1,
        // Kept at their previous singleton behavior — not covered by the
        // new spec, so left unchanged rather than silently un-restricted.
        'organizing secretary'  => 1,
        'office secretary'      => 1,
    ];

    // ══════════════════════ ADMIN ══════════════════════════════════════════

    /**
     * List all members of a specific session (paginated, searchable, sortable).
     */
    public function index(Request $request, $sessionId)
    {
        CommitteeSession::findOrFail($sessionId); // 404 if session missing

        $query = CommitteeMember::where('committee_session_id', $sessionId);

        // ── Search ────────────────────────────────────────────────────────
        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('member_name', 'like', "%{$search}%")
                  ->orWhere('designation', 'like', "%{$search}%");
            });
        }

        // ── Filter by published status ────────────────────────────────────
        if ($request->has('is_published')) {
            $query->where('is_published', $request->boolean('is_published'));
        }

        // ── Sort ──────────────────────────────────────────────────────────
        $sortField = in_array($request->input('sort_field'), ['member_name', 'display_order', 'designation', 'created_at'])
            ? $request->input('sort_field')
            : 'display_order';
        $sortOrder = $request->input('sort_order', 'asc') === 'desc' ? 'desc' : 'asc';

        // ── Paginate ──────────────────────────────────────────────────────
        $perPage = min((int) $request->input('per_page', 50), 200);

        $members = $query->orderBy($sortField, $sortOrder)
                         ->paginate($perPage)
                         ->appends($request->query());

        return CommitteeMemberResource::collection($members);
    }

    /**
     * Show a single committee member (admin, includes session relation).
     */
    public function show($id)
    {
        return new CommitteeMemberResource(
            CommitteeMember::with('session')->findOrFail($id)
        );
    }

    /**
     * Add a new member to a session.
     */
    public function store(Request $request, $sessionId)
    {
        CommitteeSession::findOrFail($sessionId);

        $data = $request->validate([
            'member_name'            => 'required|string|max:255',
            'designation'            => 'required|string|max:255',
            'photo'                  => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'email'                  => 'nullable|email|max:255',
            'phone'                  => 'nullable|string|max:30',
            'display_order'          => 'nullable|integer|min:0',
            'bio'                    => 'nullable|string',
            'social_links'           => 'nullable|array',
            'social_links.facebook'  => 'nullable|url',
            'social_links.linkedin'  => 'nullable|url',
            'social_links.twitter'   => 'nullable|url',
            'is_published'           => 'sometimes|boolean',
        ]);

        // ── Designation count-limit guard ──────────────────────────────────
        if ($error = $this->checkDesignationLimit((int) $sessionId, $data['designation'])) {
            throw ValidationException::withMessages(['designation' => [$error]]);
        }

        // ── Duplicate guard (same name + same designation in same session) ─
        $this->guardDuplicate((int) $sessionId, $data['member_name'], $data['designation']);

        // ── Photo upload ──────────────────────────────────────────────────
        if ($request->hasFile('photo')) {
            $data['photo'] = $this->storePhoto($request->file('photo'));
        }

        $data['committee_session_id'] = $sessionId;
        $data['display_order']        = $data['display_order'] ?? 0;
        $data['is_published']         = $data['is_published']  ?? true;

        $member = CommitteeMember::create($data);

        return (new CommitteeMemberResource($member))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Update a member (POST to support multipart/form-data image uploads).
     */
    public function update(Request $request, $id)
    {
        $member = CommitteeMember::findOrFail($id);

        $data = $request->validate([
            'member_name'            => 'sometimes|string|max:255',
            'designation'            => 'sometimes|string|max:255',
            'photo'                  => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'remove_photo'           => 'sometimes|boolean',
            'email'                  => 'nullable|email|max:255',
            'phone'                  => 'nullable|string|max:30',
            'display_order'          => 'nullable|integer|min:0',
            'bio'                    => 'nullable|string',
            'social_links'           => 'nullable|array',
            'social_links.facebook'  => 'nullable|url',
            'social_links.linkedin'  => 'nullable|url',
            'social_links.twitter'   => 'nullable|url',
            'is_published'           => 'sometimes|boolean',
        ]);

        $newName = $data['member_name'] ?? $member->member_name;
        $newDes  = $data['designation'] ?? $member->designation;

        // ── Designation count-limit guard (only when designation is changing) ─
        if (isset($data['designation']) && strtolower(trim($data['designation'])) !== strtolower(trim($member->designation))) {
            if ($error = $this->checkDesignationLimit((int) $member->committee_session_id, $data['designation'], $member->id)) {
                throw ValidationException::withMessages(['designation' => [$error]]);
            }
        }

        // ── Duplicate guard — only when name or designation actually changes ─
        if ($newName !== $member->member_name || $newDes !== $member->designation) {
            $this->guardDuplicate((int) $member->committee_session_id, $newName, $newDes, $member->id);
        }

        // ── Photo handling ────────────────────────────────────────────────
        if ($request->hasFile('photo')) {
            if ($member->photo) {
                $this->deletePhoto($member->photo);
            }
            $data['photo'] = $this->storePhoto($request->file('photo'));
        } elseif ($request->boolean('remove_photo')) {
            if ($member->photo) {
                $this->deletePhoto($member->photo);
            }
            $data['photo'] = null;
        }

        $member->update($data);

        return new CommitteeMemberResource($member->fresh());
    }

    /**
     * Delete a member and remove their stored photo.
     */
    public function destroy($id)
    {
        $member = CommitteeMember::findOrFail($id);

        if ($member->photo) {
            $this->deletePhoto($member->photo);
        }

        $member->delete();

        return response()->json(['message' => 'Member removed successfully.']);
    }

    /**
     * Flip the published state of a member.
     */
    public function togglePublish($id)
    {
        $member = CommitteeMember::findOrFail($id);
        $member->update(['is_published' => !$member->is_published]);

        return new CommitteeMemberResource($member->fresh());
    }

    // ══════════════════════ PUBLIC ═════════════════════════════════════════

    public function publicIndex(Request $request, $sessionId)
    {
        CommitteeSession::findOrFail($sessionId);

        $members = CommitteeMember::where('committee_session_id', $sessionId)
            ->where('is_published', true)
            ->orderBy('display_order')
            ->orderBy('member_name')
            ->get();

        return CommitteeMemberResource::collection($members);
    }

    public function publicShow($id)
    {
        $member = CommitteeMember::with('session')
            ->where('is_published', true)
            ->findOrFail($id);

        return new CommitteeMemberResource($member);
    }

    // ─── Private helpers ────────────────────────────────────────────────────

    /**
     * Check whether adding/updating a member with the given designation would
     * exceed that designation's allowed count within the session (see
     * DESIGNATION_LIMITS). Returns a human-readable error message naming the
     * designation and its limit when the limit is already met, or null when
     * the assignment is allowed.
     *
     * $ignoreId excludes the member being updated from its own count, so
     * editing a member's other fields doesn't trip the limit against itself.
     */
    private function checkDesignationLimit(int $sessionId, string $designation, ?int $ignoreId = null): ?string
    {
        $normalised = strtolower(trim($designation));

        if (!array_key_exists($normalised, self::DESIGNATION_LIMITS)) {
            return null; // No limit configured for this designation
        }

        $limit = self::DESIGNATION_LIMITS[$normalised];

        $count = CommitteeMember::where('committee_session_id', $sessionId)
            ->whereRaw('LOWER(designation) = ?', [$normalised])
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->count();

        if ($count >= $limit) {
            $label  = ucwords($normalised);
            $plural = $limit === 1 ? '' : 's';

            return "Cannot add another {$label}. This session already has the maximum of {$limit} {$label}{$plural} allowed.";
        }

        return null;
    }

    /**
     * Guard against duplicate member entries (same name + designation) within
     * the same session.
     */
    private function guardDuplicate(int $sessionId, string $name, string $designation, ?int $ignoreId = null): void
    {
        $exists = CommitteeMember::where('committee_session_id', $sessionId)
            ->whereRaw('LOWER(member_name) = ?', [strtolower(trim($name))])
            ->whereRaw('LOWER(designation) = ?', [strtolower(trim($designation))])
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'member_name' => ["A member named \"{$name}\" with designation \"{$designation}\" already exists in this session."],
            ]);
        }
    }

    /**
     * Store uploaded photo in public/uploads/committee.
     */
    private function storePhoto($file): string
    {
        $dir = public_path('uploads/committee');

        if (!File::isDirectory($dir)) {
            File::makeDirectory($dir, 0755, true, true);
        }

        $filename = uniqid() . time() . '.' . $file->getClientOriginalExtension();
        $file->move($dir, $filename);

        return $filename;
    }

    /**
     * Delete a photo from the filesystem.
     */
    private function deletePhoto(string $filename): void
    {
        $path = public_path('uploads/committee/' . $filename);
        if (File::exists($path)) {
            File::delete($path);
        }
    }
}