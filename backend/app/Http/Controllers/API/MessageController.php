<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Message;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\DB;

class MessageController extends Controller
{
    /**
     * List messages with server-side pagination, search, and sorting.
     * Used by both the public KUBAA Messages page and the admin
     * dashboard's Messages.jsx (via useCrud), exactly like NewsController.
     */
    public function index(Request $request): JsonResponse
    {
        $perPage   = $request->input('per_page', 15);
        $search    = $request->input('search');
        $sortField = $request->input('sort_field', 'created_at');
        $sortOrder = $request->input('sort_order', 'desc');

        $allowedSortFields = ['name', 'faculty', 'institute', 'created_at', 'updated_at'];
        if (!in_array($sortField, $allowedSortFields)) {
            $sortField = 'created_at';
        }
        if (!in_array($sortOrder, ['asc', 'desc'])) {
            $sortOrder = 'desc';
        }

        $query = Message::query();

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('faculty', 'like', "%{$search}%")
                  ->orWhere('institute', 'like', "%{$search}%")
                  ->orWhere('message', 'like', "%{$search}%");
            });
        }

        $messages = $query->orderBy($sortField, $sortOrder)->paginate($perPage);
        $messages->getCollection()->transform(fn ($item) => $this->appendImageUrl($item));

        // Featured message is piggy-backed onto the same response (instead of
        // a separate /messages/featured endpoint) so neither the admin
        // dashboard nor the public Messages page needs an extra API call.
        $response = $messages->toArray();
        $response['featured'] = $this->getFeaturedMessage();

        return response()->json($response);
    }

    /**
     * The single message currently marked as featured, or null if none.
     */
    private function getFeaturedMessage(): ?array
    {
        $featured = Message::where('is_featured', true)->first();

        return $featured ? $this->appendImageUrl($featured)->toArray() : null;
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'        => 'required|string|max:255',
            'faculty'     => 'required|string|max:255',
            'institute'   => 'required|string|max:255',
            'message'     => 'required|string',
            'image'       => 'required|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'is_featured' => 'sometimes|boolean',
        ]);

        try {
            $imagePath = $this->storeImage($request->file('image'));

            $message = DB::transaction(function () use ($validated, $imagePath, $request) {
                $message = Message::create([
                    'name'        => $validated['name'],
                    'faculty'     => $validated['faculty'],
                    'institute'   => $validated['institute'],
                    'message'     => $validated['message'],
                    'image'       => $imagePath,
                    'is_featured' => false,
                ]);

                if ($request->boolean('is_featured')) {
                    $this->setFeatured($message);
                }

                return $message->fresh();
            });

            return response()->json($this->appendImageUrl($message), 201);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to create message', 'error' => $e->getMessage()], 500);
        }
    }

    public function show(string $id): JsonResponse
    {
        $message = Message::find($id);
        if (!$message) {
            return response()->json(['message' => 'Message not found'], 404);
        }
        return response()->json($this->appendImageUrl($message));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $message = Message::find($id);
        if (!$message) {
            return response()->json(['message' => 'Message not found'], 404);
        }

        $validated = $request->validate([
            'name'         => 'sometimes|string|max:255',
            'faculty'      => 'sometimes|string|max:255',
            'institute'    => 'sometimes|string|max:255',
            'message'      => 'sometimes|string',
            'image'        => 'sometimes|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'remove_image' => 'sometimes|boolean',
            'is_featured'  => 'sometimes|boolean',
        ]);

        try {
            $data = array_filter([
                'name'      => $validated['name'] ?? null,
                'faculty'   => $validated['faculty'] ?? null,
                'institute' => $validated['institute'] ?? null,
                'message'   => $validated['message'] ?? null,
            ], fn ($v) => $v !== null);

            if ($request->boolean('remove_image')) {
                if ($message->image) {
                    $this->deleteImage($message->image);
                }
                $data['image'] = null;
            }

            if ($request->hasFile('image')) {
                if ($message->image) {
                    $this->deleteImage($message->image);
                }
                $data['image'] = $this->storeImage($request->file('image'));
            }

            DB::transaction(function () use ($message, $data, $validated) {
                $message->update($data);

                if (array_key_exists('is_featured', $validated)) {
                    if ($validated['is_featured']) {
                        $this->setFeatured($message);
                    } else {
                        $message->update(['is_featured' => false]);
                    }
                }
            });

            return response()->json($this->appendImageUrl($message->fresh()));
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to update message', 'error' => $e->getMessage()], 500);
        }
    }

    public function destroy(string $id): JsonResponse
    {
        $message = Message::find($id);
        if (!$message) {
            return response()->json(['message' => 'Message not found'], 404);
        }

        try {
            if ($message->image) {
                $this->deleteImage($message->image);
            }
            $message->delete();
            return response()->json(['message' => 'Message deleted successfully']);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to delete message', 'error' => $e->getMessage()], 500);
        }
    }

    // ────────────────── Private Helpers ──────────────────
    // Image handling kept in lock-step with NewsController/SliderController:
    // files are moved straight into the public webroot
    // (public/uploads/messages) rather than through the storage
    // disk/symlink, so they are reachable immediately and the URL/naming
    // convention matches the rest of the project exactly.
    private function storeImage(\Illuminate\Http\UploadedFile $file): string
    {
        $directory = public_path('uploads/messages');

        if (! File::isDirectory($directory)) {
            File::makeDirectory($directory, 0755, true, true);
        }

        $fileName = uniqid() . time() . '.' . $file->getClientOriginalExtension();

        $file->move($directory, $fileName);

        return $fileName;
    }

    /**
     * Delete a stored message image from public/uploads/messages.
     *
     * @param  string $filename  The bare filename stored in the DB column.
     */
    private function deleteImage(string $filename): void
    {
        $path = public_path('uploads/messages/' . $filename);

        if (File::exists($path)) {
            File::delete($path);
        }
    }

    private function appendImageUrl(Message $message): Message
    {
        $message->image_url = $message->image
            ? asset('uploads/messages/' . $message->image)
            : null;

        return $message;
    }

    /**
     * Mark $message as the one and only featured message, clearing the
     * flag on every other row first. Runs inside the caller's transaction
     * so the "unfeature old / feature new" swap is atomic.
     */
    private function setFeatured(Message $message): void
    {
        Message::where('is_featured', true)
            ->where('id', '!=', $message->id)
            ->update(['is_featured' => false]);

        $message->update(['is_featured' => true]);
    }
}