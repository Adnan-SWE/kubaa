<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ContactController extends Controller
{
    // ──────────────────────────────────────────────────────────────────────────
    //  PUBLIC  — receives form submissions from the frontend (no auth required)
    // ──────────────────────────────────────────────────────────────────────────

    public function submit(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'    => 'required|string|max:255',
            'email'   => 'required|email|max:255',
            'phone'   => 'nullable|string|max:30',
            'subject' => 'required|string|max:255',
            'message' => 'required|string',
        ]);

        try {
            $contact = ContactMessage::create($validated);
            return response()->json([
                'message' => 'Your message has been sent successfully.',
                'data'    => $contact,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to send message.',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    // ──────────────────────────────────────────────────────────────────────────
    //  ADMIN  — CRUD for submitted contact inquiries (auth:sanctum protected)
    // ──────────────────────────────────────────────────────────────────────────

    public function index(Request $request): JsonResponse
    {
        $perPage   = $request->input('per_page', 15);
        $search    = $request->input('search');
        $sortField = $request->input('sort_field', 'created_at');
        $sortOrder = $request->input('sort_order', 'desc');

        $allowedSortFields = ['name', 'email', 'subject', 'created_at', 'updated_at'];
        if (!in_array($sortField, $allowedSortFields)) {
            $sortField = 'created_at';
        }

        $query = ContactMessage::query();

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name',    'like', "%{$search}%")
                  ->orWhere('email',   'like', "%{$search}%")
                  ->orWhere('subject', 'like', "%{$search}%");
            });
        }

        $messages = $query->orderBy($sortField, $sortOrder)->paginate($perPage);

        return response()->json($messages);
    }

    public function show(string $id): JsonResponse
    {
        $contact = ContactMessage::find($id);
        if (!$contact) {
            return response()->json(['message' => 'Message not found'], 404);
        }

        // Auto-mark as read on open
        if (!$contact->is_read) {
            $contact->update(['is_read' => true]);
        }

        return response()->json($contact);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $contact = ContactMessage::find($id);
        if (!$contact) {
            return response()->json(['message' => 'Message not found'], 404);
        }

        $validated = $request->validate([
            'is_read' => 'required|boolean',
        ]);

        try {
            $contact->update($validated);
            return response()->json($contact->fresh());
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to update message.',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    public function destroy(string $id): JsonResponse
    {
        $contact = ContactMessage::find($id);
        if (!$contact) {
            return response()->json(['message' => 'Message not found'], 404);
        }

        try {
            $contact->delete();
            return response()->json(['message' => 'Message deleted successfully']);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to delete message.',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }
}