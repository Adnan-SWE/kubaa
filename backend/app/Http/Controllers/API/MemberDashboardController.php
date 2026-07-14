<?php
// app/Http/Controllers/Api/MemberDashboardController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Member;
use App\Models\MemberPayment;
use App\Models\MembershipStatus;
use App\Models\MemberLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class MemberDashboardController extends Controller
{
    /**
     * Get Member Dashboard Data
     * GET /api/member/dashboard
     */
    public function index(Request $request)
    {
        $member = $request->user();
        
        // ✅ Check if member exists
        if (!$member) {
            return response()->json([
                'success' => false,
                'message' => 'Member not found'
            ], 404);
        }
        
        // Check membership status and redirect if needed
        $statusCheck = $this->checkMembershipStatus($member);
        
        if ($statusCheck['redirect']) {
            return response()->json([
                'success' => true,
                'redirect' => true,
                'redirect_to' => $statusCheck['redirect_to'],
                'message' => $statusCheck['message'],
                'data' => [
                    'membership_status' => $member->member_membershipstatus,
                    'status_label' => $member->membership_status_label,
                ]
            ]);
        }

        // Load relationships
        $member->load('detail', 'payments', 'membershipStatus');

        // Get dashboard statistics
        $stats = [
            'total_payments' => $member->payments()->count(),
            'completed_payments' => $member->payments()
                ->where('memberpayment_status', MemberPayment::STATUS_COMPLETED) // 2
                ->count(),
            'pending_payments' => $member->payments()
                ->where('memberpayment_status', MemberPayment::STATUS_PENDING) // 0
                ->count(),
            'publications_count' => $member->publications()->count(),
            'membership_days_left' => $this->getMembershipDaysLeft($member),
        ];

        // Get recent payments (last 5)
        $recentPayments = $member->payments()
            ->orderBy('memberpayment_date', 'desc')
            ->limit(5)
            ->get()
            ->map(function ($payment) {
                return [
                    'id' => $payment->memberpayment_id,
                    'code' => $payment->memberpayment_code,
                    'amount' => $payment->memberpayment_billamount,
                    'paid_amount' => $payment->memberpayment_paidamount,
                    'status' => $payment->status_label,
                    'status_code' => $payment->memberpayment_status,
                    'status_badge' => $payment->status_badge, // ✅ Added badge
                    'date' => $payment->memberpayment_date?->format('Y-m-d'),
                    'type' => $payment->membership_type_label,
                    'method' => $payment->method_label,
                ];
            });

        return response()->json([
            'success' => true,
            'data' => [
                'user' => $this->formatUserData($member),
                'membership' => [
                    'status' => $member->membership_status_label,
                    'status_code' => $member->member_membershipstatus,
                    'type' => $member->membership_type_label,
                    'type_code' => $member->member_type,
                    'is_valid' => $member->is_membership_valid,
                    'expiry_date' => $member->member_expiredate?->format('Y-m-d'),
                    'days_left' => $this->getMembershipDaysLeft($member),
                    'needs_payment' => $member->member_membershipstatus == -1 || $member->member_membershipstatus == 0,
                    'registration_paid' => (bool) $member->member_registrationpaid,
                    'payment_complete' => (bool) $member->member_paymentcomplete,
                ],
                'stats' => $stats,
                'recent_payments' => $recentPayments,
            ]
        ]);
    }

    /**
     * Check Membership Status and determine redirect
     */
    private function checkMembershipStatus($member)
    {
        // Case 1: New member - needs to pay registration fee
        if ($member->member_membershipstatus == -1) {
            return [
                'redirect' => true,
                'redirect_to' => '/payment/proceed',
                'message' => 'Please complete your membership payment to activate your account.',
            ];
        }

        // Case 2: Expired membership - needs to renew
        if ($member->member_membershipstatus == 0) {
            return [
                'redirect' => true,
                'redirect_to' => '/payment/renew',
                'message' => 'Your membership has expired. Please renew to continue.',
            ];
        }

        // Case 3: Active membership - no redirect needed
        return [
            'redirect' => false,
            'redirect_to' => null,
            'message' => null,
        ];
    }

    /**
     * Get Membership Status Only
     * GET /api/member/membership/status
     */
    public function membershipStatus(Request $request)
    {
        $member = $request->user();

        $statusData = [
            'status' => $member->member_membershipstatus,
            'status_label' => $member->membership_status_label,
            'type' => $member->member_type,
            'type_label' => $member->membership_type_label,
            'expiry_date' => $member->member_expiredate?->format('Y-m-d'),
            'is_valid' => $member->is_membership_valid,
            'days_left' => $this->getMembershipDaysLeft($member),
            'registration_paid' => (bool) $member->member_registrationpaid,
            'payment_complete' => (bool) $member->member_paymentcomplete,
            'needs_payment' => $member->member_membershipstatus == -1 || $member->member_membershipstatus == 0,
        ];

        // Check if redirect is needed
        $statusCheck = $this->checkMembershipStatus($member);
        if ($statusCheck['redirect']) {
            $statusData['redirect'] = true;
            $statusData['redirect_to'] = $statusCheck['redirect_to'];
            $statusData['message'] = $statusCheck['message'];
        }

        return response()->json([
            'success' => true,
            'data' => $statusData
        ]);
    }

    /**
     * Get Payment History
     * GET /api/member/payment/history
     */
    public function paymentHistory(Request $request)
    {
        $member = $request->user();

        $perPage = $request->get('per_page', 10);
        
        $query = $member->payments();
        
        // ✅ Filter by status code
        if ($request->has('status') && $request->status !== null) {
            $query->where('memberpayment_status', $request->status);
        }
        
        $payments = $query->orderBy('memberpayment_date', 'desc')
            ->paginate($perPage)
            ->through(function ($payment) {
                return [
                    'id' => $payment->memberpayment_id,
                    'code' => $payment->memberpayment_code,
                    'amount' => $payment->memberpayment_billamount,
                    'paid_amount' => $payment->memberpayment_paidamount,
                    'status' => $payment->status_label,
                    'status_code' => $payment->memberpayment_status,
                    'status_badge' => $payment->status_badge,
                    'type' => $payment->type_label,
                    'membership_type' => $payment->membership_type_label,
                    'date' => $payment->memberpayment_date?->format('Y-m-d'),
                    'method' => $payment->method_label,
                ];
            });

        return response()->json([
            'success' => true,
            'data' => $payments
        ]);
    }

    /**
     * Get Membership Days Left
     */
    private function getMembershipDaysLeft($member)
    {
        if ($member->member_type == 100) {
            return 'Lifetime';
        }

        if (!$member->member_expiredate) {
            return 0;
        }

        $days = now()->diffInDays($member->member_expiredate, false);
        return (int) max(0, $days);
    }

    /**
     * Format User Data
     */
    private function formatUserData($member)
    {
        return [
            'id' => $member->member_id,
            'student_id' => $member->member_studentid,
            'name' => $member->member_name,
            'email' => $member->member_email,
            'mobile' => $member->member_mobile,
            'gender' => $member->member_gender,
            'dob' => $member->member_dob?->format('Y-m-d'),
            'degree' => $member->member_degree,
            'batch' => $member->member_batch,
            'blood_group' => $member->member_bloodgroup,
            // ✅ Use 'member_profilepic' from database
            'profile_pic' => $this->getProfilePhotoUrl($member->member_profilepic),
            'profile_pic_thumb' => $this->getProfilePhotoUrl($member->member_profilepic_thm, true),
            'is_active' => $member->is_active,
            'is_approved' => (bool) $member->member_approved,
            'is_blocked' => (bool) $member->member_blocked,
            'last_login' => $member->member_lastlogin,
            'registration_date' => $member->member_registrationdate?->format('Y-m-d H:i:s'),
            'detail' => $member->detail ? [
            'father_name' => $member->detail->memberdetail_fathername,
            'mother_name' => $member->detail->memberdetail_mothername,
            'emergency_mobile' => $member->detail->memberdetail_emergencymobile,
            'marital_status' => $member->detail->memberdetail_maritalstatus,
            'highest_degree' => $member->detail->memberdetail_highetsdegree,
            'profession' => $member->detail->memberdetail_profession,
            // ✅ Use direct field names, not the accessor (if it's causing issues)
            'profession_details' => [
                'detail_1' => $member->detail->memberdetail_professionval1,
                'detail_2' => $member->detail->memberdetail_professionval2,
                'detail_3' => $member->detail->memberdetail_professionval3,
            ],
            'social_links' => [
                'facebook' => $member->detail->memberdetail_fb,
                'linkedin' => $member->detail->memberdetail_ln,
                'twitter' => $member->detail->memberdetail_tw,
            ],
        ] : null,
        ];
    }

    /**
     * Get profile photo URL
     */
    private function getProfilePhotoUrl($filename, $isThumb = false)
    {
        if (!$filename) {
            return null;
        }
        
        // Check if file exists in storage
        $path = $isThumb ? 'profile/thumbs/' . $filename : 'profile/' . $filename;
        
        if (Storage::disk('public')->exists($path)) {
            return Storage::url($path);
        }
        
        return null;
    }
}