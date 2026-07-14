<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Member;
use App\Models\MemberPayment;
use App\Models\MemberLog;
use App\Models\MembershipStatus;
use App\Models\MembershipStatusLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class AdminOfflinePaymentController extends Controller
{
    /**
     * Get all offline payments
     * GET /api/admin/offline-payments
     */
    public function index(Request $request)
    {
        $query = MemberPayment::with('member')
            ->where('memberpayment_method', MemberPayment::METHOD_OFFLINE);

        if ($request->has('search') && $request->search) {
            $search = $request->search;
            $query->whereHas('member', function ($q) use ($search) {
                $q->where('member_name', 'LIKE', "%{$search}%")
                  ->orWhere('member_studentid', 'LIKE', "%{$search}%")
                  ->orWhere('member_email', 'LIKE', "%{$search}%");
            });
        }

        if ($request->has('status') && $request->status != '') {
            $query->where('memberpayment_status', $request->status);
        }

        $perPage = $request->get('per_page', 20);
        $payments = $query->orderBy('memberpayment_id', 'desc')->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $payments->through(function ($payment) {
                return $this->formatPaymentData($payment);
            }),
        ]);
    }

    /**
     * Create offline payment
     * POST /api/admin/offline-payments
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'member_id' => 'required|exists:member,member_id',
            'amount' => 'required|numeric|min:1',
            'payment_type' => 'required|in:1,2', // 1=Upgrade, 2=Renew
            'membership_type' => 'required|in:99,100',
            'year' => 'required|integer|min:2000|max:' . (date('Y') + 1),
            'payment_date' => 'required|date',
            'note' => 'nullable|string|max:500',
            'reference_no' => 'nullable|string|max:100',
            'bank_name' => 'nullable|string|max:100',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $member = Member::find($request->member_id);

        try {
            DB::beginTransaction();

            // Calculate expiry date
            $expiryDate = $this->calculateExpiryDate($request->membership_type);

            // Create payment record
            $payment = MemberPayment::create([
                'member_id' => $member->member_id,
                'memberpayment_type' => $request->payment_type,
                'memberpayment_method' => MemberPayment::METHOD_OFFLINE,
                'memberpayment_foryear' => $request->year,
                'memberpayment_membershiptype' => $request->membership_type,
                'memberpayment_status' => MemberPayment::STATUS_COMPLETED,
                'memberpayment_code' => $this->generatePaymentCode(),
                'memberpayment_billamount' => $request->amount,
                'memberpayment_paidamount' => $request->amount,
                'memberpayment_amountreceived' => $request->amount,
                'memberpayment_date' => $request->payment_date,
                'memberpayment_accesskey' => $member->member_accesskey,
                'memberpayment_systemmsg' => 'Offline payment - ' . ($request->payment_type == 1 ? 'New Registration' : 'Renewal'),
                'memberpayment_adminnote' => $request->note,
            ]);

            // Update member record
            $member->update([
                'member_type' => $request->membership_type,
                'member_registrationpaid' => 1,
                'member_registrationpaidammount' => $request->amount,
                'member_membershipstatus' => 1,
                'member_expiredate' => $expiryDate,
                'member_nextexpiredate' => $expiryDate,
                'member_paymentcomplete' => 1,
            ]);

            // Update membership status
            MembershipStatus::updateOrCreate(
                ['member_id' => $member->member_id],
                [
                    'membershipstatus_status' => 1,
                    'membershipstatus_renewaldate' => now(),
                    'membershipstatus_expiredate' => $expiryDate,
                    'membershipstatus_renewalkey' => $payment->memberpayment_code,
                ]
            );

            // Log membership status change
            MembershipStatusLog::create([
                'member_id' => $member->member_id,
                'memberpayment_id' => $payment->memberpayment_id,
                'membershipstatuslog_type' => $request->membership_type,
                'membershipstatuslog_status' => 1,
                'membershipstatuslog_renewaldate' => now(),
                'membershipstatuslog_expiredate' => $expiryDate,
                'membershipstatuslog_updateby' => 0,
                'membershipstatuslog_note' => 'Offline payment recorded by admin' . ($request->note ? ': ' . $request->note : ''),
                'membershipstatuslog_renewalkey' => $payment->memberpayment_code,
            ]);

            // Log payment
            MemberLog::create([
                'member_id' => $member->member_id,
                'memberlog_accesskey' => $member->member_accesskey,
                'memberlog_date' => now()->format('Y-m-d'),
                'memberlog_action' => MemberLog::ACTION_PAYMENT,
                'memberlog_ip' => $request->ip(),
                'memberlog_location' => $request->userAgent(),
                'memberlog_actionnote' => "Offline payment recorded. Amount: {$request->amount} Tk. " . ($request->note ? 'Note: ' . $request->note : ''),
            ]);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Offline payment recorded successfully',
                'data' => $this->formatPaymentData($payment->fresh()),
            ]);

        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'success' => false,
                'message' => 'Failed to record payment: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update offline payment
     * PUT /api/admin/offline-payments/{id}
     */
    public function update(Request $request, $id)
    {
        $payment = MemberPayment::find($id);

        if (!$payment) {
            return response()->json([
                'success' => false,
                'message' => 'Payment not found'
            ], 404);
        }

        if ($payment->memberpayment_method != MemberPayment::METHOD_OFFLINE) {
            return response()->json([
                'success' => false,
                'message' => 'This is not an offline payment'
            ], 422);
        }

        $validator = Validator::make($request->all(), [
            'amount' => 'sometimes|numeric|min:1',
            'payment_date' => 'sometimes|date',
            'note' => 'nullable|string|max:500',
            'reference_no' => 'nullable|string|max:100',
            'bank_name' => 'nullable|string|max:100',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $payment->update([
            'memberpayment_billamount' => $request->amount ?? $payment->memberpayment_billamount,
            'memberpayment_paidamount' => $request->amount ?? $payment->memberpayment_paidamount,
            'memberpayment_amountreceived' => $request->amount ?? $payment->memberpayment_amountreceived,
            'memberpayment_date' => $request->payment_date ?? $payment->memberpayment_date,
            'memberpayment_adminnote' => $request->note ?? $payment->memberpayment_adminnote,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Offline payment updated successfully',
            'data' => $this->formatPaymentData($payment->fresh()),
        ]);
    }

    /**
     * Delete offline payment
     * DELETE /api/admin/offline-payments/{id}
     */
    public function destroy($id)
    {
        $payment = MemberPayment::find($id);

        if (!$payment) {
            return response()->json([
                'success' => false,
                'message' => 'Payment not found'
            ], 404);
        }

        if ($payment->memberpayment_method != MemberPayment::METHOD_OFFLINE) {
            return response()->json([
                'success' => false,
                'message' => 'This is not an offline payment'
            ], 422);
        }

        $payment->delete();

        return response()->json([
            'success' => true,
            'message' => 'Offline payment deleted successfully',
        ]);
    }

    /**
     * Get offline payment stats
     * GET /api/admin/offline-payments/stats
     */
    public function stats()
    {
        $total = MemberPayment::where('memberpayment_method', MemberPayment::METHOD_OFFLINE)->count();
        $completed = MemberPayment::where('memberpayment_method', MemberPayment::METHOD_OFFLINE)
            ->where('memberpayment_status', MemberPayment::STATUS_COMPLETED)
            ->count();
        $pending = MemberPayment::where('memberpayment_method', MemberPayment::METHOD_OFFLINE)
            ->where('memberpayment_status', MemberPayment::STATUS_PENDING)
            ->count();

        $totalAmount = MemberPayment::where('memberpayment_method', MemberPayment::METHOD_OFFLINE)
            ->where('memberpayment_status', MemberPayment::STATUS_COMPLETED)
            ->sum('memberpayment_paidamount');

        return response()->json([
            'success' => true,
            'data' => [
                'total' => $total,
                'completed' => $completed,
                'pending' => $pending,
                'total_amount' => $totalAmount,
            ]
        ]);
    }

    /**
     * Get member details for offline payment form
     * GET /api/admin/offline-payments/member/{id}
     */
    public function getMemberDetails($id)
    {
        $member = Member::with('detail')->find($id);

        if (!$member) {
            return response()->json([
                'success' => false,
                'message' => 'Member not found'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $member->member_id,
                'name' => $member->member_name,
                'student_id' => $member->member_studentid,
                'email' => $member->member_email,
                'mobile' => $member->member_mobile,
                'batch' => $member->member_batch,
                'degree' => $member->member_degree,
                'membership_status' => $member->membership_status_label,
                'membership_status_code' => $member->member_membershipstatus,
                'membership_type' => $member->membership_type_label,
                'membership_type_code' => $member->member_type,
                'expiry_date' => $member->member_expiredate?->format('Y-m-d'),
            ]
        ]);
    }

    /**
     * Generate payment code
     */
    private function generatePaymentCode()
    {
        return 'OFFLINE-' . strtoupper(Str::random(8)) . '-' . date('Ymd');
    }

    /**
     * Calculate expiry date
     */
    private function calculateExpiryDate($membershipType)
    {
        if ($membershipType == 100) {
            return '9999-12-31';
        }
        return now()->format('Y') . '-12-31';
    }

    /**
     * Format payment data
     */
    private function formatPaymentData($payment)
    {
        return [
            'id' => $payment->memberpayment_id,
            'member_id' => $payment->member_id,
            'member_name' => $payment->member->member_name ?? 'N/A',
            'student_id' => $payment->member->member_studentid ?? 'N/A',
            'email' => $payment->member->member_email ?? 'N/A',
            'mobile' => $payment->member->member_mobile ?? 'N/A',
            'code' => $payment->memberpayment_code,
            'type' => $payment->type_label,
            'type_code' => $payment->memberpayment_type,
            'status' => $payment->status_label,
            'status_code' => $payment->memberpayment_status,
            'membership_type' => $payment->membership_type_label,
            'membership_type_code' => $payment->memberpayment_membershiptype,
            'year' => $payment->memberpayment_foryear,
            'amount' => $payment->memberpayment_paidamount,
            'date' => $payment->memberpayment_date?->format('Y-m-d'),
            'system_message' => $payment->memberpayment_systemmsg,
            'admin_note' => $payment->memberpayment_adminnote,
            'method' => $payment->method_label,
        ];
    }
}
