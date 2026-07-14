<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Http\Resources\TeamResource;
use App\Models\Team;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;

class TeamController extends Controller
{
    /**
     * Designations that may only appear once in the team at any time.
     * Comparison is always case-insensitive.
     */
    private const RESTRICTED_DESIGNATIONS = [
        'president'  => 'A President already exists. Remove or update the existing President before creating another.',
        'general secretary'  => 'A General Secretary already exists. Remove or update the existing Secretary before creating another.',
    ];

    /**
     * Check whether a restricted designation is already taken by another member.
     *
     * @param  string   $designation  The incoming designation value.
     * @param  int|null $ignoreId     ID of the member being updated (excluded from the check).
     * @return string|null            Error message if blocked, null if allowed.
     */
    private function checkUniqueDesignation(string $designation, ?int $ignoreId = null): ?string
    {
        $normalised = strtolower(trim($designation));

        foreach (self::RESTRICTED_DESIGNATIONS as $keyword => $message) {
            // Match when the designation IS exactly the keyword, e.g. "President",
            // or starts with it, e.g. "President" but NOT "Vice President".
            // "Secretary" covers "Secretary" but intentionally excludes
            // "General Secretary", "Joint Secretary" etc — add those to the
            // constant if the business rule ever extends to them.
            if ($normalised === $keyword) {
                $exists = Team::whereRaw('LOWER(designation) = ?', [$keyword])
                    ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                    ->exists();

                if ($exists) {
                    return $message;
                }
            }
        }

        return null;
    }

    /**
     * LIST — paginated, searchable, sortable.
     *
     * Consumed by both the admin dashboard (/api/team) and the public
     * frontend (/api/public/team). No auth token required on public route.
     */
    public function index(Request $request)
    {
        $query = Team::query();

        // ── Search ────────────────────────────────────────────────────
        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('designation', 'like', "%{$search}%");
            });
        }

        // ── Sort ──────────────────────────────────────────────────────
        $sortField = in_array($request->input('sort_field'), ['name', 'order', 'created_at'])
            ? $request->input('sort_field', 'order')
            : 'order';

        $sortOrder = $request->input('sort_order', 'asc') === 'desc' ? 'desc' : 'asc';

        $query->orderBy($sortField, $sortOrder);

        // ── Paginate ──────────────────────────────────────────────────
        $perPage = (int) $request->input('per_page', 15);
        $perPage = max(1, min($perPage, 100));

        $team = $query->paginate($perPage)->appends($request->query());

        return TeamResource::collection($team);
    }

    /**
     * SHOW — fetch a single team member by ID.
     */
    public function show($id)
    {
        $member = Team::findOrFail($id);

        return new TeamResource($member);
    }

    /**
     * CREATE — stores a new team member with optional image upload.
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'name'        => 'required|string|max:255',
            'designation' => 'required|string|max:255',
            'experience'  => 'nullable|string',
            'image'       => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'order'       => 'nullable|integer|min:0',
        ]);

        if ($request->hasFile('image')) {
            $data['image'] = $this->storeImage($request->file('image'));
        }

        // ── Unique-designation guard ───────────────────────────────
        if ($error = $this->checkUniqueDesignation($data['designation'])) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'designation' => [$error],
            ]);
        }

        $data['order'] = $data['order'] ?? 0;

        $member = Team::create($data);

        return (new TeamResource($member))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * UPDATE — replaces fields; handles image swap / removal.
     */
    public function update(Request $request, $id)
    {
        $member = Team::findOrFail($id);

        $data = $request->validate([
            'name'         => 'sometimes|string|max:255',
            'designation'  => 'sometimes|string|max:255',
            'experience'   => 'nullable|string',
            'image'        => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'remove_image' => 'sometimes|boolean',
            'order'        => 'nullable|integer|min:0',
        ]);

        // ── Image handling ─────────────────────────────────────────
        if ($request->hasFile('image')) {
            if ($member->image) {
                $this->deleteImage($member->image);
            }
            $data['image'] = $this->storeImage($request->file('image'));
        } elseif ($request->boolean('remove_image')) {
            if ($member->image) {
                $this->deleteImage($member->image);
            }
            $data['image'] = null;
        }

        // ── Unique-designation guard ───────────────────────────────
        // Only run when the designation is actually being changed.
        $incomingDesignation = $data['designation'] ?? $member->designation;
        if (isset($data['designation']) && $error = $this->checkUniqueDesignation($incomingDesignation, $member->id)) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'designation' => [$error],
            ]);
        }

        $member->update($data);

        return new TeamResource($member->fresh());
    }

    /**
     * DELETE — soft-deletes the record and removes the stored image.
     */
    public function destroy($id)
    {
        $member = Team::findOrFail($id);

        if ($member->image) {
            $this->deleteImage($member->image);
        }

        $member->delete();

        return response()->json(['message' => 'Team member deleted successfully']);
    }

    /**
     * PUBLIC LIST — open endpoint, no auth required.
     */
    public function publicIndex(Request $request)
    {
        $query = Team::query()->orderBy('order', 'asc')->orderBy('name', 'asc');

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('designation', 'like', "%{$search}%");
            });
        }

        $perPage = (int) $request->input('per_page', 100);
        $perPage = max(1, min($perPage, 200));

        $team = $query->paginate($perPage)->appends($request->query());

        return TeamResource::collection($team);
    }

    /**
     * PUBLIC SHOW — open endpoint, no auth re  quired.
     */
    public function publicShow($id)
    {
        $member = Team::findOrFail($id);

        return new TeamResource($member);
    }

    // ────────────────── Private Helpers ──────────────────

    /**
     * Move an uploaded team image into public/uploads/team and return the
     * bare filename to store on the model.
     *
     * No Storage facade / disk / symlink — straight into the public webroot.
     */
    private function storeImage($file): string
    {
        $directory = public_path('uploads/team');

        if (! File::isDirectory($directory)) {
            File::makeDirectory($directory, 0755, true, true);
        }

        $fileName = uniqid() . time() . '.' . $file->getClientOriginalExtension();

        $file->move($directory, $fileName);

        return $fileName;
    }

    /**
     * Delete a stored team image from public/uploads/team.
     */
    private function deleteImage(string $filename): void
    {
        $path = public_path('uploads/team/' . $filename);

        if (File::exists($path)) {
            File::delete($path);
        }
    }
}