<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreActivityRequest;
use App\Http\Requests\UpdateActivityRequest;
use App\Http\Resources\ActivityResource;
use App\Models\Activity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ActivityController extends Controller
{
    /**
     * Display a paginated list of activities.
     * Supports: search, sort_field, sort_order, per_page, homepage filter.
     *
     * When the homepage filter is active (the KUBAA Podcast section on the
     * homepage), results are ordered sort_order ASC, then activities_date
     * DESC, per the podcast ordering requirement. Otherwise the existing
     * sort_field/sort_order query params behave exactly as before.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Activity::query();

        // Search by title
        if ($search = $request->get('search')) {
            $query->where('activities_title', 'like', "%{$search}%");
        }

        // Filter by homepage flag
        $isHomepageQuery = $request->filled('on_homepage');
        if ($isHomepageQuery) {
            $query->where('activities_onhomepage', (bool) $request->get('on_homepage'));
        }

        if ($isHomepageQuery && !$request->filled('sort_field')) {
            // Podcast ordering: sort_order ASC, activities_date DESC
            $query->orderBy('sort_order', 'asc')
                  ->orderBy('activities_date', 'desc');
            $sortField = 'sort_order';
            $sortOrder = 'asc';
        } else {
            // Sorting — whitelist allowed columns
            $allowedSorts = ['activities_title', 'activities_date', 'add_date', 'sort_order'];
            $sortField    = in_array($request->get('sort_field'), $allowedSorts)
                ? $request->get('sort_field')
                : 'activities_date';
            $sortOrder    = $request->get('sort_order') === 'asc' ? 'asc' : 'desc';

            $query->orderBy($sortField, $sortOrder);
        }

        $perPage = (int) $request->get('per_page', 12);
        $activities = $query->paginate($perPage);

        return response()->json([
            'data'         => ActivityResource::collection($activities->items()),
            'current_page' => $activities->currentPage(),
            'last_page'    => $activities->lastPage(),
            'per_page'     => $activities->perPage(),
            'total'        => $activities->total(),
            'sort_field'   => $sortField,
            'sort_order'   => $sortOrder,
        ]);
    }

    /**
     * Store a newly created activity.
     */
    public function store(StoreActivityRequest $request): JsonResponse
    {
        $data = $request->validated();

        if ($request->hasFile('image')) {
            $data['activities_image'] = $this->uploadImage($request->file('image'));
        }

        $data['add_by']    = auth()->id() ?? 0;
        $data['add_date']  = now();
        $data['update_by'] = auth()->id() ?? 0;

        $activity = Activity::create($data);

        return response()->json([
            'message' => 'Activity created successfully.',
            'data'    => new ActivityResource($activity),
        ], 201);
    }

    /**
     * Display a single activity.
     */
    public function show(int $id): JsonResponse
    {
        $activity = Activity::findOrFail($id);

        return response()->json([
            'data' => new ActivityResource($activity),
        ]);
    }

    /**
     * Update an existing activity.
     */
    public function update(UpdateActivityRequest $request, int $id): JsonResponse
    {
        $activity = Activity::findOrFail($id);
        $data     = $request->validated();

        // Handle image replacement
        if ($request->hasFile('image')) {
            $this->deleteImage($activity->activities_image);
            $data['activities_image'] = $this->uploadImage($request->file('image'));
        }

        // Handle explicit image removal
        if ($request->boolean('remove_image')) {
            $this->deleteImage($activity->activities_image);
            $data['activities_image'] = null;
        }

        $data['update_by']   = auth()->id() ?? 0;
        $data['update_date'] = now();

        $activity->update($data);

        return response()->json([
            'message' => 'Activity updated successfully.',
            'data'    => new ActivityResource($activity->fresh()),
        ]);
    }

    /**
     * Remove an activity and its image.
     */
    public function destroy(int $id): JsonResponse
    {
        $activity = Activity::findOrFail($id);

        $this->deleteImage($activity->activities_image);
        $activity->delete();

        return response()->json([
            'message' => 'Activity deleted successfully.',
        ]);
    }

    // ── Private helpers ────────────────────────────────────────────────────────

    private function uploadImage($file): string
    {
        $filename = time() . '_' . uniqid() . '.' . $file->getClientOriginalExtension();
        $file->move(public_path('activities'), $filename);
        return $filename;
    }

    private function deleteImage(?string $filename): void
    {
        if ($filename && file_exists(public_path('activities/' . $filename))) {
            @unlink(public_path('activities/' . $filename));
        }
    }
}