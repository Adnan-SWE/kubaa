<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Http\Requests\NewsRequest;
use App\Http\Resources\NewsResource;
use App\Models\News;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;

class NewsController extends Controller
{
    /**
     * LIST — paginated, searchable, sortable.
     *
     * Consumed by both the admin dashboard (/api/news) and the public
     * frontend (/api/public/news).  The public route passes no auth
     * token, so avoid touching $request->user() here.
     */
    public function index(Request $request)
    {
        $query = News::query();

        // ── Search ────────────────────────────────────────────────────
        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        // ── Sort ──────────────────────────────────────────────────────
        $sortField = in_array($request->input('sort_field'), ['title', 'created_at', 'published_date'])
            ? $request->input('sort_field', 'created_at')
            : 'created_at';

        $sortOrder = $request->input('sort_order', 'desc') === 'asc' ? 'asc' : 'desc';

        $query->orderBy($sortField, $sortOrder);

        // ── Paginate ──────────────────────────────────────────────────
        $perPage = (int) $request->input('per_page', 15);
        $perPage = max(1, min($perPage, 100)); // clamp between 1 and 100

        $news = $query->paginate($perPage)->appends($request->query());

        return NewsResource::collection($news);
    }
    
    /**
     * SHOW (by ID) — kept for the admin dashboard / any internal callers
     * that already have the numeric primary key (e.g. a future "open in
     * new tab from the admin table" action). Not used by the public
     * frontend anymore — see showBySlug() below.
     */
    public function show($id)
    {
        $news = News::findOrFail($id);

        return new NewsResource($news);
    }

    public function showBySlug(string $slug)
    {
        $news = News::where('slug', $slug)->firstOrFail();

        return new NewsResource($news);
    }

    /**
     * CREATE — stores a new article with optional image upload.
     */
    public function store(NewsRequest $request)
    {
        $data = $request->validated();
        
        $data['slug'] = $data['slug'] ?? News::generateUniqueSlug($data['title']);

        if ($request->hasFile('image')) {
            $data['image'] = $this->storeImage($request->file('image'));
        }

        $news = News::create($data);

        return (new NewsResource($news))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * UPDATE — replaces fields; handles image swap / removal.
     */
    public function update(NewsRequest $request, News $news)
    {
        $data = $request->validated();

        // ── Slug handling ────────────────────────────────────────────
        if ($request->filled('slug')) {
            $data['slug'] = $request->input('slug');
        } elseif (isset($data['title']) && $data['title'] !== $news->title) {
            $data['slug'] = News::generateUniqueSlug($data['title'], $news->id);
        } else {
            unset($data['slug']);
        }

        // ── Image handling ─────────────────────────────────────────
        if ($request->hasFile('image')) {
            // Delete old image if it exists
            if ($news->image) {
                $this->deleteImage($news->image);
            }
            $data['image'] = $this->storeImage($request->file('image'));

        } elseif ($request->boolean('remove_image')) {
            if ($news->image) {
                $this->deleteImage($news->image);
            }
            $data['image'] = null;
        }

        $news->update($data);

        return new NewsResource($news->fresh());
    }

    /**
     * DELETE — soft-deletes the record and removes the stored image.
     */
    public function destroy(News $news)
    {
        if ($news->image) {
            $this->deleteImage($news->image);
        }

        $news->delete();

        return response()->json(['message' => 'News deleted successfully']);
    }

    /**
     * Move an uploaded news image into public/uploads/news and return the
     * bare filename to store on the model.
     *
     * No Storage facade / disk / symlink involved — the file is moved
     * straight into the public webroot, so it is reachable immediately.
     */
    private function storeImage($file): string
    {
        $directory = public_path('uploads/news');

        // Auto-create the upload directory the first time it's needed.
        if (! File::isDirectory($directory)) {
            File::makeDirectory($directory, 0755, true, true);
        }

        $fileName = uniqid() . time() . '.' . $file->getClientOriginalExtension();

        $file->move($directory, $fileName);

        return $fileName;
    }

    /**
     * Delete a stored news image from public/uploads/news.
     *
     * @param  string $filename  The bare filename stored in the DB column.
     */
    private function deleteImage(string $filename): void
    {
        $path = public_path('uploads/news/' . $filename);

        if (File::exists($path)) {
            File::delete($path);
        }
    }
}