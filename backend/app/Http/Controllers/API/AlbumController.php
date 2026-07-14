<?php
// app/Http/Controllers/API/AlbumController.php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Http\Requests\AlbumRequest;
use App\Http\Resources\AlbumResource;
use App\Http\Resources\AlbumImageResource;
use App\Models\Album;
use App\Models\AlbumType;
use App\Models\GalleryImage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\File;

class AlbumController extends Controller
{
    // ══════════════════════════════════════════════════════════════════════════
    //  LIST
    // ══════════════════════════════════════════════════════════════════════════

    /**
     * Paginated, searchable, sortable album list.
     * Used by both the admin panel (/api/albums) and the public frontend
     * (/api/public/albums). No auth token required on the public route.
     */
    public function index(Request $request)
    {
        $query = Album::with('type')->withCount('images');

        // ── Filter by album type ──────────────────────────────────────────
        if ($typeId = $request->input('type_id')) {
            $query->where('albumtype_id', (int) $typeId);
        }

        // ── Full-text search ──────────────────────────────────────────────
        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('album_title',   'like', "%{$search}%")
                  ->orWhere('album_details', 'like', "%{$search}%");
            });
        }

        // ── Sort ──────────────────────────────────────────────────────────
        $allowed   = ['album_title', 'album_date', 'add_date'];
        $sortField = in_array($request->input('sort_field'), $allowed, true)
                        ? $request->input('sort_field')
                        : 'add_date';
        $sortOrder = $request->input('sort_order', 'desc') === 'asc' ? 'asc' : 'desc';

        $query->orderBy($sortField, $sortOrder);

        // ── Paginate ──────────────────────────────────────────────────────
        $perPage = max(1, min((int) $request->input('per_page', 15), 100));
        $albums  = $query->paginate($perPage)->appends($request->query());

        return AlbumResource::collection($albums);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  SHOW
    // ══════════════════════════════════════════════════════════════════════════

    /**
     * Single album with all gallery images (eager-loaded, ordered).
     */
    public function show(int $id)
    {
        $album = Album::with(['type', 'images'])->findOrFail($id);
        return new AlbumResource($album);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  CREATE
    // ══════════════════════════════════════════════════════════════════════════

    /**
     * Create a new album with optional cover + gallery images in one request.
     */
    public function store(AlbumRequest $request)
    {
        $data = $request->validated();
        

        // ── Audit stamps ──────────────────────────────────────────────────
        $now = now();
        $data['album_date']    = $now;
        $data['update_date'] = $now;
        // if ($user = Auth::user()) {
        //     $data['add_by']    = $user->id;
        //     $data['update_by'] = $user->id;
        // }

        // ── Cover image ───────────────────────────────────────────────────
        if ($request->hasFile('album_image')) {
            $data['album_image'] = $this->storeCoverImage($request->file('album_image'));
        }

        // Pull out file arrays before Eloquent create
        $galleryFiles  = $data['images']       ?? null;
        $imageTitles   = $data['image_titles'] ?? [];
        unset($data['images'], $data['image_titles'], $data['remove_cover']);

        $album = Album::create($data);

        // ── Gallery images ────────────────────────────────────────────────
        if ($galleryFiles) {
            $this->persistGalleryImages($album->album_id, $galleryFiles, $imageTitles);
        }

        return (new AlbumResource($album->load(['type', 'images'])))
            ->response()
            ->setStatusCode(201);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  UPDATE  (POST /api/albums/{id}/update  — avoids multipart PATCH issues)
    // ══════════════════════════════════════════════════════════════════════════

    /**
     * Update album metadata and optionally replace the cover image.
     * Gallery images are managed separately via addImages / destroyImage.
     *
     * Route: POST /api/albums/{id}/update
     * (POST is used so PHP populates $_FILES for file uploads)
     */
    public function update(AlbumRequest $request, int $id)
    {
        $album = Album::findOrFail($id);
        $data  = $request->validated();

        // ── Audit ─────────────────────────────────────────────────────────
        $data['update_date'] = now();
        if ($user = Auth::user()) {
            $data['update_by'] = $user->id;
        }

        // ── Cover image handling ──────────────────────────────────────────
        if ($request->hasFile('album_image')) {
            if ($album->album_image) {
                $this->deleteCoverFile($album->album_image);
            }
            $data['album_image'] = $this->storeCoverImage($request->file('album_image'));

        } elseif ($request->boolean('remove_cover')) {
            if ($album->album_image) {
                $this->deleteCoverFile($album->album_image);
            }
            $data['album_image'] = null;
        }

        // Remove non-column keys
        unset($data['images'], $data['image_titles'], $data['remove_cover']);

        $album->update($data);

        return new AlbumResource($album->fresh()->load(['type', 'images']));
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  DELETE
    // ══════════════════════════════════════════════════════════════════════════

    /**
     * Delete album, all gallery image files, and the cover.
     * DB rows cascade via the FK constraint.
     */
    public function destroy(int $id)
    {
        $album = Album::with('images')->findOrFail($id);

        // Delete gallery image files from disk
        foreach ($album->images as $img) {
            $this->deleteGalleryFile($img->image_path);
        }

        // Delete cover file
        if ($album->album_image) {
            $this->deleteCoverFile($album->album_image);
        }

        $album->delete();   // FK cascade removes album_images rows

        return response()->json(['message' => 'Album deleted successfully.']);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  GALLERY IMAGE MANAGEMENT
    // ══════════════════════════════════════════════════════════════════════════

    /**
     * Upload additional gallery images to an existing album.
     * Route: POST /api/albums/{id}/images
     */
    public function addImages(Request $request, int $albumId)
    {
        Album::findOrFail($albumId);    // 404 guard

        $request->validate([
            'images'         => ['required', 'array', 'min:1', 'max:50'],
            'images.*'       => ['image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'image_titles'   => ['nullable', 'array'],
            'image_titles.*' => ['nullable', 'string', 'max:255'],
        ]);

        $created = $this->persistGalleryImages(
            $albumId,
            $request->file('images', []),
            $request->input('image_titles', [])
        );

        return AlbumImageResource::collection(collect($created))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Delete a single gallery image (file + DB row).
     * Route: DELETE /api/album-images/{imageId}
     */
    public function destroyImage(int $imageId)
    {
        $image = GalleryImage::findOrFail($imageId);
        $this->deleteGalleryFile($image->image_path);
        $image->delete();

        return response()->json(['message' => 'Image removed successfully.']);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  ALBUM TYPES  (dropdown data for admin + public filter)
    // ══════════════════════════════════════════════════════════════════════════

    public function types()
    {
        $types = AlbumType::all();

        return response()->json([
            'data' => $types->map(fn($t) => [
                // Try all plausible column names in the existing albumtype table
                'id'   => $t->albumtype_id ?? $t->id,
                'name' => $t->albumtype_title ?? $t->name ?? $t->title ?? "(#{$t->getKey()})",
            ])->values(),
        ]);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  PRIVATE HELPERS
    // ══════════════════════════════════════════════════════════════════════════

    /**
     * Move uploaded cover image into public/uploads/albums/covers/
     * Returns bare filename stored in DB column.
     */
    private function storeCoverImage($file): string
    {
        $dir = public_path('uploads/albums/covers');
        if (! File::isDirectory($dir)) {
            File::makeDirectory($dir, 0755, true, true);
        }
        $name = uniqid('cov_') . time() . '.' . $file->getClientOriginalExtension();
        $file->move($dir, $name);
        return $name;
    }

    /**
     * Delete a cover file from disk — supports both new and legacy paths.
     */
    private function deleteCoverFile(string $filename): void
    {
        $paths = [
            public_path('uploads/albums/covers/' . $filename),
            public_path('storage/albums/' . $filename),
        ];
        foreach ($paths as $path) {
            if (File::exists($path)) {
                File::delete($path);
                return;
            }
        }
    }

    /**
     * Move uploaded gallery images into public/uploads/albums/images/
     * Creates GalleryImage model for each. Returns created models.
     */
    private function persistGalleryImages(int $albumId, array $files, array $titles): array
    {
        $dir = public_path('uploads/albums/images');
        if (! File::isDirectory($dir)) {
            File::makeDirectory($dir, 0755, true, true);
        }

        // Find next sort_order for this album
        $nextOrder = (int) GalleryImage::where('album_id', $albumId)->max('sort_order') + 1;

        $created = [];
        foreach ($files as $i => $file) {
            $name = uniqid('img_') . time() . $i . '.' . $file->getClientOriginalExtension();
            $file->move($dir, $name);

            $created[] = GalleryImage::create([
                'album_id'    => $albumId,
                'image_path'  => $name,
                'image_title' => $titles[$i] ?? null,
                'sort_order'  => $nextOrder + $i,
            ]);
        }

        return $created;
    }

    /**
     * Delete a gallery image file from disk.
     */
    private function deleteGalleryFile(string $filename): void
    {
        $path = public_path('uploads/albums/images/' . $filename);
        if (File::exists($path)) {
            File::delete($path);
        }
    }
}