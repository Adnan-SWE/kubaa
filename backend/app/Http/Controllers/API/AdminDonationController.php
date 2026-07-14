<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Donation;
use Illuminate\Http\Request;

class AdminDonationController extends Controller
{
    /**
     * Get all donations with filters and pagination
     * GET /api/admin/donations
     */
    public function index(Request $request)
    {
        $query = Donation::query();

        // ─── Filters ────────────────────────────────────────────────────────

        if ($request->has('search') && $request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('donation_dname', 'LIKE', "%{$search}%")
                  ->orWhere('donation_demail', 'LIKE', "%{$search}%")
                  ->orWhere('donation_dphone', 'LIKE', "%{$search}%")
                  ->orWhere('donation_ssltrid', 'LIKE', "%{$search}%");
            });
        }

        if ($request->has('status') && $request->status != '') {
            $query->where('donation_status', $request->status);
        }

        if ($request->has('date_from') && $request->date_from) {
            $query->where('donation_ddate', '>=', $request->date_from);
        }

        if ($request->has('date_to') && $request->date_to) {
            $query->where('donation_ddate', '<=', $request->date_to);
        }

        // ─── Sorting ──────────────────────────────────────────────────────

        $sortField = $request->get('sort', 'donation_id');
        $sortOrder = $request->get('order', 'desc');
        $query->orderBy($sortField, $sortOrder);

        // ─── Pagination ────────────────────────────────────────────────────

        $perPage = $request->get('per_page', 20);
        $donations = $query->paginate($perPage);

        // ─── Format Response ─────────────────────────────────────────────

        return response()->json([
            'success' => true,
            'data' => $donations->through(function ($donation) {
                return $this->formatDonationData($donation);
            }),
            'filters' => [
                'statuses' => Donation::distinct()->pluck('donation_status')->sort()->values(),
            ],
        ]);
    }

    /**
     * Get single donation details
     * GET /api/admin/donations/{id}
     */
    public function show($id)
    {
        $donation = Donation::find($id);

        if (!$donation) {
            return response()->json([
                'success' => false,
                'message' => 'Donation not found'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $this->formatDonationData($donation, true),
        ]);
    }

    /**
     * Update donation status
     * PUT /api/admin/donations/{id}/status
     */
    public function updateStatus(Request $request, $id)
    {
        $donation = Donation::find($id);

        if (!$donation) {
            return response()->json([
                'success' => false,
                'message' => 'Donation not found'
            ], 404);
        }

        $request->validate([
            'status' => 'required|integer|in:0,1,2,3',
            'note' => 'nullable|string|max:500',
        ]);

        $donation->update([
            'donation_status' => $request->status,
        ]);

        \Log::info('Donation status updated', [
            'donation_id' => $donation->donation_id,
            'status' => $request->status,
            'note' => $request->note,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Donation status updated successfully',
            'data' => $this->formatDonationData($donation->fresh()),
        ]);
    }

    /**
     * Delete donation
     * DELETE /api/admin/donations/{id}
     */
    public function destroy($id)
    {
        $donation = Donation::find($id);

        if (!$donation) {
            return response()->json([
                'success' => false,
                'message' => 'Donation not found'
            ], 404);
        }

        $donation->delete();

        return response()->json([
            'success' => true,
            'message' => 'Donation deleted successfully',
        ]);
    }

    /**
     * Get donation statistics
     * GET /api/admin/donations/stats
     */
    public function stats()
    {
        $total = Donation::count();
        $processing = Donation::where('donation_status', Donation::STATUS_PROCESSING)->count();
        $completed = Donation::where('donation_status', Donation::STATUS_COMPLETED)->count();
        $failed = Donation::where('donation_status', Donation::STATUS_FAILED)->count();
        $cancelled = Donation::where('donation_status', Donation::STATUS_CANCELLED)->count();

        $totalAmount = Donation::where('donation_status', Donation::STATUS_COMPLETED)
            ->sum('donation_ammount');

        $recentDonations = Donation::where('donation_status', Donation::STATUS_COMPLETED)
            ->orderBy('donation_ddate', 'desc')
            ->limit(10)
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'total' => $total,
                'processing' => $processing,
                'completed' => $completed,
                'failed' => $failed,
                'cancelled' => $cancelled,
                'total_amount' => $totalAmount,
                'recent_donations' => $recentDonations->map(function ($donation) {
                    return [
                        'id' => $donation->donation_id,
                        'name' => $donation->donation_dname,
                        'amount' => $donation->donation_ammount,
                        'date' => $donation->donation_ddate?->format('Y-m-d'),
                        'status' => $donation->status_label,
                    ];
                }),
            ]
        ]);
    }

    /**
     * Export donations to CSV
     * GET /api/admin/donations/export
     */
    public function export(Request $request)
    {
        $query = Donation::query();

        if ($request->has('status') && $request->status != '') {
            $query->where('donation_status', $request->status);
        }

        if ($request->has('date_from') && $request->date_from) {
            $query->where('donation_ddate', '>=', $request->date_from);
        }

        if ($request->has('date_to') && $request->date_to) {
            $query->where('donation_ddate', '<=', $request->date_to);
        }

        $donations = $query->orderBy('donation_ddate', 'desc')->get();

        $filename = 'donations_export_' . date('Y-m-d_H-i-s') . '.csv';
        $handle = fopen('php://temp', 'w+');

        // Headers
        fputcsv($handle, [
            'Donation ID',
            'Name',
            'Email',
            'Phone',
            'Amount',
            'Status',
            'Date',
        ]);

        // Data
        foreach ($donations as $donation) {
            fputcsv($handle, [
                $donation->donation_id,
                $donation->donation_dname,
                $donation->donation_demail,
                $donation->donation_dphone,
                $donation->donation_ammount,
                $donation->status_label,
                $donation->donation_ddate,
            ]);
        }

        rewind($handle);
        $csv = stream_get_contents($handle);
        fclose($handle);

        return response($csv, 200)
            ->header('Content-Type', 'text/csv')
            ->header('Content-Disposition', 'attachment; filename="' . $filename . '"');
    }

    /**
     * Format donation data for response
     */
    private function formatDonationData($donation, $withDetail = false)
    {
        $data = [
            'id' => $donation->donation_id,
            'name' => $donation->donation_dname,
            'email' => $donation->donation_demail,
            'phone' => $donation->donation_dphone,
            'amount' => $donation->donation_ammount,
            'status' => $donation->status_label,
            'status_code' => $donation->donation_status,
            'date' => $donation->donation_ddate?->format('Y-m-d'),
            'transaction_id' => $donation->donation_ssltrid,
        ];

        if ($withDetail) {
            $data['ssl_transaction'] = $donation->sslTransaction;
        }

        return $data;
    }
}
