<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Http\Requests\VideoRequest;
use App\Http\Resources\VideoResource;
use App\Models\Video;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\File;

class VideoController extends Controller
{
    /**
     * Relative-to-public-folder path where thumbnails live.
     */
    private const THUMB_DIR = 'uploads/videos/thumbnails';

    /**
     * GET /videos and /public/videos
     *
     * Paginated, searchable (title, tag), sortable (title, date, sort_order),
     * and filterable by tag.
     */
    public function index(Request $request): JsonResponse
    {
        $perPage   = (int) $request->input('per_page', 15);
        $search    = $request->input('search');
        $tag       = $request->input('tag');
        $sortField = $request->input('sort_field', 'sort_order');
        $sortOrder = $request->input('sort_order', 'asc');

        $allowedSortFields = ['title', 'date', 'sort_order', 'created_at'];
        if (!in_array($sortField, $allowedSortFields, true)) {
            $sortField = 'sort_order';
        }
        $sortOrder = in_array(strtolower($sortOrder), ['asc', 'desc'], true)
            ? $sortOrder
            : 'asc';

        $query = Video::query();

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('tag', 'like', "%{$search}%");
            });
        }

        if ($tag) {
            $query->where('tag', $tag);
        }

        $videos = $query
            ->orderBy($sortField, $sortOrder)
            ->paginate($perPage)
            ->withQueryString();

        return VideoResource::collection($videos)
            ->additional([
                'current_page' => $videos->currentPage(),
                'last_page'    => $videos->lastPage(),
                'per_page'     => $videos->perPage(),
                'total'        => $videos->total(),
            ])
            ->response();
    }

    /**
     * POST /videos
     */
    public function store(VideoRequest $request): JsonResponse
    {
        $data = $request->validated();
        unset($data['remove_thumbnail']);

        if ($request->hasFile('thumbnail')) {
            $data['thumbnail'] = $this->storeThumbnail($request->file('thumbnail'));
        }

        $data['add_by']   = $request->user()?->id;
        $data['add_date'] = now();

        $video = Video::create($data);

        return (new VideoResource($video))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * GET /videos/{id} and /public/videos/{id}
     */
    public function show(int $id): JsonResponse
    {
        $video = Video::findOrFail($id);

        return (new VideoResource($video))->response();
    }

    /**
     * POST /videos/{id}/update
     *
     * Uses POST (not PUT) so PHP correctly populates $_FILES for the
     * thumbnail upload — same convention used by the Albums module.
     */
    public function update(VideoRequest $request, int $id): JsonResponse
    {
        $video = Video::findOrFail($id);
        $data  = $request->validated();

        $removeThumbnail = $request->boolean('remove_thumbnail');
        unset($data['remove_thumbnail']);

        if ($request->hasFile('thumbnail')) {
            $this->deleteThumbnailFile($video->thumbnail);
            $data['thumbnail'] = $this->storeThumbnail($request->file('thumbnail'));
        } elseif ($removeThumbnail) {
            $this->deleteThumbnailFile($video->thumbnail);
            $data['thumbnail'] = null;
        }

        $data['update_by']   = $request->user()?->id;
        $data['update_date'] = now();

        $video->update($data);

        return (new VideoResource($video->refresh()))->response();
    }

    /**
     * DELETE /videos/{id}
     */
    public function destroy(int $id): JsonResponse
    {
        $video = Video::findOrFail($id);

        $this->deleteThumbnailFile($video->thumbnail);
        $video->delete();

        return response()->json(['message' => 'Video deleted successfully']);
    }

    /**
     * Move the uploaded thumbnail into public/uploads/videos/thumbnails
     * with a unique filename and return the stored filename only.
     */
    private function storeThumbnail($file): string
    {
        $destination = public_path(self::THUMB_DIR);

        if (!File::isDirectory($destination)) {
            File::makeDirectory($destination, 0755, true);
        }

        $filename = uniqid('video_', true) . '_' . time() . '.' . $file->getClientOriginalExtension();
        $file->move($destination, $filename);

        return $filename;
    }

    /**
     * Remove a thumbnail file from disk if it exists.
     */
    private function deleteThumbnailFile(?string $filename): void
    {
        if (!$filename) {
            return;
        }

        $path = public_path(self::THUMB_DIR . '/' . $filename);

        if (File::exists($path)) {
            File::delete($path);
        }
    }
}