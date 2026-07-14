<?php
// app/Http/Controllers/Api/MemberPublicationController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MemberPublication;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class MemberPublicationController extends Controller
{
    /**
     * Get member publications
     * GET /api/member/publications
     */
    public function index(Request $request)
    {
        $member = $request->user();
        
        $publications = $member->publications()
            ->orderBy('memberpublication_dateadded', 'desc')
            ->get()
            ->map(function ($pub) {
                return [
                    'id' => $pub->memberpublication_id,
                    'file' => $pub->memberpublication_file,
                    'file_url' => $pub->file_url,
                    'file_name' => $pub->file_name,
                    'date_added' => $pub->memberpublication_dateadded?->format('Y-m-d'),
                ];
            });

        return response()->json([
            'success' => true,
            'data' => $publications
        ]);
    }

    /**
     * Upload publication
     * POST /api/member/publications
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'publication' => 'required|file|mimes:pdf,doc,docx,rtf,ppt|max:5120',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $member = $request->user();

        try {
            $file = $request->file('publication');
            $path = $file->store("publications/{$member->member_id}", 'public');

            $publication = MemberPublication::create([
                'member_id' => $member->member_id,
                'memberpublication_file' => $path,
                'memberpublication_dateadded' => now()->format('Y-m-d'),
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Publication uploaded successfully',
                'data' => [
                    'id' => $publication->memberpublication_id,
                    'file' => $publication->memberpublication_file,
                    'file_url' => $publication->file_url,
                    'file_name' => $publication->file_name,
                    'date_added' => $publication->memberpublication_dateadded?->format('Y-m-d'),
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Upload failed: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Delete publication
     * DELETE /api/member/publications/{id}
     */
    public function destroy($id, Request $request)
    {
        $member = $request->user();
        
        $publication = MemberPublication::where('memberpublication_id', $id)
            ->where('member_id', $member->member_id)
            ->first();

        if (!$publication) {
            return response()->json([
                'success' => false,
                'message' => 'Publication not found'
            ], 404);
        }

        try {
            // Delete file from storage
            if (Storage::disk('public')->exists($publication->memberpublication_file)) {
                Storage::disk('public')->delete($publication->memberpublication_file);
            }

            $publication->delete();

            return response()->json([
                'success' => true,
                'message' => 'Publication deleted successfully'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Delete failed: ' . $e->getMessage()
            ], 500);
        }
    }
}