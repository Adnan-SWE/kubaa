<?php
// app/Http/Controllers/API/AlbumTypeController.php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\AlbumType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class AlbumTypeController extends Controller
{
    // ══════════════════════════════════════════════════════════════════════════
    //  LIST
    // ══════════════════════════════════════════════════════════════════════════

    /**
     * Return all album types.
     * Used by both admin dropdowns and the public gallery filter.
     * Optionally searchable via ?search=
     */
    public function index(Request $request)
    {
        $query = AlbumType::query();

        if ($search = $request->input('search')) {
            $query->where('albumtype_title', 'like', "%{$search}%");
        }

        $query->orderBy('albumtype_title', 'asc');

        $types = $query->get();

        return response()->json([
            'data' => $types->map(fn($t) => $this->format($t))->values(),
        ]);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  SHOW
    // ══════════════════════════════════════════════════════════════════════════

    public function show(int $id)
    {
        $type = AlbumType::findOrFail($id);
        return response()->json(['data' => $this->format($type)]);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  CREATE
    // ══════════════════════════════════════════════════════════════════════════

    public function store(Request $request)
    {
        $data = $request->validate([
            'albumtype_title' => [
                'required',
                'string',
                'max:255',
                'min:1',
                Rule::unique('albumtype', 'albumtype_title'),
            ],
        ]);
        $type = AlbumType::create($data);

        return response()->json(['data' => $this->format($type)], 201);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  UPDATE
    // ══════════════════════════════════════════════════════════════════════════

    public function update(Request $request, int $id)
    {
        $type = AlbumType::findOrFail($id);

        $data = $request->validate([
            'albumtype_title' => [
                'required',
                'string',
                'max:255',
                'min:1',
                Rule::unique('albumtype', 'albumtype_title')->ignore($type->albumtype_id, 'albumtype_id'),
            ],
        ]);

        $type->update($data);

        return response()->json(['data' => $this->format($type->fresh())]);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  DELETE
    // ══════════════════════════════════════════════════════════════════════════

    /**
     * Prevent deletion if albums of this type exist.
     */
    public function destroy(int $id)
    {
        $type = AlbumType::withCount('albums')->findOrFail($id);

        if ($type->albums_count > 0) {
            return response()->json([
                'message' => "Cannot delete: {$type->albums_count} album(s) use this type. "
                           . 'Reassign or delete those albums first.',
            ], 422);
        }

        $type->delete();

        return response()->json(['message' => 'Album type deleted successfully.']);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  PRIVATE HELPERS
    // ══════════════════════════════════════════════════════════════════════════

    private function format(AlbumType $type): array
    {
        return [
            'id'           => $type->albumtype_id ?? $type->id,
            'name'         => $type->albumtype_title ?? $type->name ?? $type->title ?? "(#{$type->getKey()})",
            'albums_count' => $type->albums_count ?? null,
        ];
    }
}