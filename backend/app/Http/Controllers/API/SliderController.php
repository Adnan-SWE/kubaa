<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Slider;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class SliderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage    = $request->input('per_page', 15);
        $search     = $request->input('search');
        $sortField  = $request->input('sort_field', 'created_at');
        $sortOrder  = $request->input('sort_order', 'desc');

        $allowedSortFields = ['title', 'created_at', 'updated_at'];
        if (!in_array($sortField, $allowedSortFields)) {
            $sortField = 'created_at';
        }

        $query = Slider::query();

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $sliders = $query->orderBy($sortField, $sortOrder)->paginate($perPage);
        $sliders->getCollection()->transform(fn($item) => $this->appendImageUrl($item));

        return response()->json($sliders);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title'       => 'required|string|max:255',
            'description' => 'required|string',
            'image'       => 'required|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
        ]);

        try {
            $imagePath = $this->storeImage($request->file('image'));
            $slider = Slider::create([
                'title'       => $validated['title'],
                'description' => $validated['description'],
                'image'       => $imagePath,
            ]);
            return response()->json($this->appendImageUrl($slider), 201);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to create slider', 'error' => $e->getMessage()], 500);
        }
    }

    public function show(string $id): JsonResponse
    {
        $slider = Slider::find($id);
        if (!$slider) {
            return response()->json(['message' => 'Slider not found'], 404);
        }
        return response()->json($this->appendImageUrl($slider));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $slider = Slider::find($id);
        if (!$slider) {
            return response()->json(['message' => 'Slider not found'], 404);
        }

        $validated = $request->validate([
            'title'        => 'sometimes|string|max:255',
            'description'  => 'sometimes|string',
            'image'        => 'sometimes|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'remove_image' => 'sometimes|boolean',
        ]);

        try {
            $data = array_filter([
                'title'       => $validated['title'] ?? null,
                'description' => $validated['description'] ?? null,
            ], fn($v) => $v !== null);

            if ($request->boolean('remove_image')) {
                $this->deleteImageFile($slider->image);
                $data['image'] = null;
            }

            if ($request->hasFile('image')) {
                $this->deleteImageFile($slider->image);
                $data['image'] = $this->storeImage($request->file('image'));
            }

            $slider->update($data);
            return response()->json($this->appendImageUrl($slider->fresh()));
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to update slider', 'error' => $e->getMessage()], 500);
        }
    }

    public function destroy(string $id): JsonResponse
    {
        $slider = Slider::find($id);
        if (!$slider) {
            return response()->json(['message' => 'Slider not found'], 404);
        }

        try {
            $this->deleteImageFile($slider->image);
            $slider->delete();
            return response()->json(['message' => 'Slider deleted successfully']);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to delete slider', 'error' => $e->getMessage()], 500);
        }
    }

    // ────────────────── Private Helpers ──────────────────
    private function storeImage(\Illuminate\Http\UploadedFile $file): string
    {
        $filename = Str::uuid() . '.' . $file->getClientOriginalExtension();
        return $file->storeAs('sliders', $filename, 'public');
    }

    private function deleteImageFile(?string $imagePath): void
    {
        if ($imagePath && Storage::disk('public')->exists($imagePath)) {
            Storage::disk('public')->delete($imagePath);
        }
    }

    private function appendImageUrl(Slider $slider): Slider
    {
        if ($slider->image) {
            $slider->image_url = Storage::disk('public')->url($slider->image);
        } else {
            $slider->image_url = null;
        }
        return $slider;
    }
}