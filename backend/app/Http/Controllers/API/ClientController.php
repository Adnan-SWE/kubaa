<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Client;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ClientController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage    = $request->input('per_page', 15);
        $search     = $request->input('search');
        $sortField  = $request->input('sort_field', 'created_at');
        $sortOrder  = $request->input('sort_order', 'desc');

        $allowedSortFields = ['name', 'created_at', 'updated_at'];
        if (!in_array($sortField, $allowedSortFields)) {
            $sortField = 'created_at';
        }

        $query = Client::query();

        if ($search) {
            $query->where('name', 'like', "%{$search}%");
        }

        $clients = $query->orderBy($sortField, $sortOrder)->paginate($perPage);
        $clients->getCollection()->transform(fn($item) => $this->appendImageUrl($item));

        return response()->json($clients);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'  => 'required|string|max:255',
            'image' => 'required|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
        ]);

        try {
            $imagePath = $this->storeImage($request->file('image'));
            $client = Client::create([
                'name'  => $validated['name'],
                'image' => $imagePath,
            ]);
            return response()->json($this->appendImageUrl($client), 201);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to create client', 'error' => $e->getMessage()], 500);
        }
    }

    public function show(string $id): JsonResponse
    {
        $client = Client::find($id);
        if (!$client) {
            return response()->json(['message' => 'Client not found'], 404);
        }
        return response()->json($this->appendImageUrl($client));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $client = Client::find($id);
        if (!$client) {
            return response()->json(['message' => 'Client not found'], 404);
        }

        $validated = $request->validate([
            'name'         => 'sometimes|string|max:255',
            'image'        => 'sometimes|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'remove_image' => 'sometimes|boolean',
        ]);

        try {
            $data = [];
            if (isset($validated['name'])) {
                $data['name'] = $validated['name'];
            }

            if ($request->boolean('remove_image')) {
                $this->deleteImageFile($client->image);
                $data['image'] = null;
            }

            if ($request->hasFile('image')) {
                $this->deleteImageFile($client->image);
                $data['image'] = $this->storeImage($request->file('image'));
            }

            $client->update($data);
            return response()->json($this->appendImageUrl($client->fresh()));
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to update client', 'error' => $e->getMessage()], 500);
        }
    }

    public function destroy(string $id): JsonResponse
    {
        $client = Client::find($id);
        if (!$client) {
            return response()->json(['message' => 'Client not found'], 404);
        }

        try {
            $this->deleteImageFile($client->image);
            $client->delete();
            return response()->json(['message' => 'Client deleted successfully']);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to delete client', 'error' => $e->getMessage()], 500);
        }
    }

    // ────────────────── Private Helpers ──────────────────
    private function storeImage(\Illuminate\Http\UploadedFile $file): string
    {
        $filename = Str::uuid() . '.' . $file->getClientOriginalExtension();
        return $file->storeAs('clients', $filename, 'public');
    }

    private function deleteImageFile(?string $imagePath): void
    {
        if ($imagePath && Storage::disk('public')->exists($imagePath)) {
            Storage::disk('public')->delete($imagePath);
        }
    }

    private function appendImageUrl(Client $client): Client
    {
        if ($client->image) {
            $client->image_url = Storage::disk('public')->url($client->image);
        } else {
            $client->image_url = null;
        }
        return $client;
    }
}