<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Kubaassltr;
use App\Models\MemberPayment;
use Illuminate\Http\Request;

class SslTransactionController extends Controller
{
    /**
     * Get all SSL transactions with filters and pagination
     * GET /api/admin/ssl/transactions
     */
    public function index(Request $request)
    {
        $query = Kubaassltr::with('payment.member');

        // ─── Filters ────────────────────────────────────────────────────────

        if ($request->has('search') && $request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('kubaassltr_bank_tran_id', 'LIKE', "%{$search}%")
                  ->orWhere('kubaassltr_status', 'LIKE', "%{$search}%")
                  ->orWhere('kubaassltr_val_id', 'LIKE', "%{$search}%")
                  ->orWhereHas('payment.member', function ($memberQuery) use ($search) {
                      $memberQuery->where('member_name', 'LIKE', "%{$search}%")
                                  ->orWhere('member_studentid', 'LIKE', "%{$search}%");
                  });
            });
        }

        if ($request->has('status') && $request->status != '') {
            $query->where('kubaassltr_status', $request->status);
        }

        if ($request->has('payment_status') && $request->payment_status != '') {
            $query->whereHas('payment', function ($q) use ($request) {
                $q->where('memberpayment_status', $request->payment_status);
            });
        }

        if ($request->has('risk_level') && $request->risk_level != '') {
            $query->where('kubaassltr_risk_level', $request->risk_level);
        }

        if ($request->has('date_from') && $request->date_from) {
            $query->whereDate('kubaassltr_updateon', '>=', $request->date_from);
        }

        if ($request->has('date_to') && $request->date_to) {
            $query->whereDate('kubaassltr_updateon', '<=', $request->date_to);
        }

        // ─── Sorting ──────────────────────────────────────────────────────

        $sortField = $request->get('sort', 'kubaassltr_id');
        $sortOrder = $request->get('order', 'desc');
        $query->orderBy($sortField, $sortOrder);

        // ─── Pagination ────────────────────────────────────────────────────

        $perPage = $request->get('per_page', 20);
        $transactions = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $transactions->through(function ($transaction) {
                return $this->formatTransactionData($transaction);
            }),
            'filters' => [
                'statuses' => Kubaassltr::distinct()->pluck('kubaassltr_status')->sort()->values(),
                'payment_statuses' => MemberPayment::distinct()->pluck('memberpayment_status')->sort()->values(),
                'risk_levels' => Kubaassltr::distinct()->pluck('kubaassltr_risk_level')->sort()->values(),
            ],
        ]);
    }

    /**
     * Get single SSL transaction details
     * GET /api/admin/ssl/transactions/{id}
     */
    public function show($id)
    {
        $transaction = Kubaassltr::with('payment.member', 'payment.sslSession')
            ->find($id);

        if (!$transaction) {
            return response()->json([
                'success' => false,
                'message' => 'SSL Transaction not found'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $this->formatTransactionData($transaction, true),
        ]);
    }

    /**
     * Get SSL transaction statistics
     * GET /api/admin/ssl/transactions/stats
     */
    public function stats(Request $request)
    {
        $query = Kubaassltr::query();

        if ($request->has('date_from') && $request->date_from) {
            $query->whereDate('kubaassltr_updateon', '>=', $request->date_from);
        }

        if ($request->has('date_to') && $request->date_to) {
            $query->whereDate('kubaassltr_updateon', '<=', $request->date_to);
        }

        $total = $query->count();
        $valid = (clone $query)->where('kubaassltr_paymentvalid', 1)->count();
        $invalid = (clone $query)->where('kubaassltr_paymentvalid', 0)->count();

        $statusStats = (clone $query)
            ->selectRaw('kubaassltr_status, COUNT(*) as count')
            ->groupBy('kubaassltr_status')
            ->get();

        $riskStats = (clone $query)
            ->selectRaw('kubaassltr_risk_level, COUNT(*) as count')
            ->whereNotNull('kubaassltr_risk_level')
            ->groupBy('kubaassltr_risk_level')
            ->get();

        $totalAmount = (clone $query)->sum('kubaassltr_paidamount');

        return response()->json([
            'success' => true,
            'data' => [
                'total' => $total,
                'valid' => $valid,
                'invalid' => $invalid,
                'total_amount' => $totalAmount,
                'status_stats' => $statusStats,
                'risk_stats' => $riskStats,
            ]
        ]);
    }

    /**
     * Format transaction data for response
     */
    private function formatTransactionData($transaction, $withDetail = false)
    {
        $data = [
            'id' => $transaction->kubaassltr_id,
            'payment_id' => $transaction->memberpayment_id,
            'bank_tran_id' => $transaction->kubaassltr_bank_tran_id,
            'status' => $transaction->kubaassltr_status,
            'risk_level' => $transaction->kubaassltr_risk_level,
            'risk_title' => $transaction->kubaassltr_risk_title,
            'val_id' => $transaction->kubaassltr_val_id,
            'paid_amount' => $transaction->kubaassltr_paidamount,
            'received_amount' => $transaction->kubaassltr_receivedamount,
            'is_valid' => (bool) $transaction->kubaassltr_paymentvalid,
            'updated_at' => $transaction->kubaassltr_updateon?->format('Y-m-d H:i:s'),
            'member_name' => $transaction->payment->member->member_name ?? 'N/A',
            'student_id' => $transaction->payment->member->member_studentid ?? 'N/A',
            'member_email' => $transaction->payment->member->member_email ?? 'N/A',
            'payment_status' => $transaction->payment->status_label ?? 'N/A',
            'payment_status_code' => $transaction->payment->memberpayment_status ?? null,
        ];

        if ($withDetail) {
            $data['ipn_response'] = json_decode($transaction->kubaassltr_ipnresponse, true);
            $data['tr_valid_response'] = json_decode($transaction->kubaassltr_trvalidresponse, true);
            $data['notes'] = $transaction->kubaassltr_notes;
            $data['payment'] = $transaction->payment ? [
                'id' => $transaction->payment->memberpayment_id,
                'code' => $transaction->payment->memberpayment_code,
                'amount' => $transaction->payment->memberpayment_paidamount,
                'type' => $transaction->payment->type_label,
                'method' => $transaction->payment->method_label,
                'date' => $transaction->payment->memberpayment_date?->format('Y-m-d'),
                'member' => [
                    'id' => $transaction->payment->member->member_id ?? null,
                    'name' => $transaction->payment->member->member_name ?? 'N/A',
                    'student_id' => $transaction->payment->member->member_studentid ?? 'N/A',
                    'email' => $transaction->payment->member->member_email ?? 'N/A',
                ],
            ] : null;
        }

        return $data;
    }
}
