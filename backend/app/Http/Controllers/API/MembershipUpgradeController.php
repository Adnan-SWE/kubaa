<?php
// app/Http/Controllers/Api/MembershipUpgradeController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Member;
use App\Models\MemberPayment;
use App\Models\MemberLog;
use App\Models\MembershipStatus;
use App\Models\MembershipStatusLog;
use App\Models\SslUserSessionKey;
use App\Models\Kubaassltr;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class MembershipUpgradeController extends Controller
{
    /**
     * Check if member can upgrade to lifetime
     * GET /api/member/membership/upgrade-check
     */
    public function checkUpgradeEligibility(Request $request)
    {
        $member = $request->user();

        // Already lifetime member
        if ($member->member_type == 100) {
            return response()->json([
                'success' => false,
                'message' => 'You are already a Lifetime Member.',
                'data' => [
                    'eligible' => false,
                    'reason' => 'already_lifetime'
                ]
            ]);
        }

        // ✅ CLEANUP: Auto-cancel expired pending payments
        $this->cleanupExpiredPendingPayments($member);

        // ✅ Check for active pending upgrade payment (within timeout)
        $pendingUpgrade = MemberPayment::where('member_id', $member->member_id)
            ->where('memberpayment_membershiptype', 100)
            ->whereIn('memberpayment_status', [
                MemberPayment::STATUS_PENDING,
                MemberPayment::STATUS_PROCESSING
            ])
            ->first();

        if ($pendingUpgrade) {
            // ✅ Use memberpayment_updateon for time tracking (has time)
            $paymentCreatedAt = $pendingUpgrade->memberpayment_updateon ?? $pendingUpgrade->memberpayment_date;
            $paymentAge = now()->diffInMinutes($paymentCreatedAt);
            $timeoutMinutes = 30;
            $timeRemaining = max(0, $timeoutMinutes - $paymentAge);

            return response()->json([
                'success' => false,
                'message' => 'You have a pending upgrade payment.',
                'data' => [
                    'eligible' => false,
                    'reason' => 'pending_payment',
                    'payment_id' => $pendingUpgrade->memberpayment_id,
                    'payment_age' => round($paymentAge, 1),
                    'time_remaining' => round($timeRemaining, 1),
                    'can_cancel' => true,
                    'timeout_minutes' => $timeoutMinutes,
                    'payment_date' => $pendingUpgrade->memberpayment_date?->format('Y-m-d'),
                ]
            ]);
        }

        // Calculate upgrade fee
        $upgradeFee = $this->calculateUpgradeFee($member);

        return response()->json([
            'success' => true,
            'data' => [
                'eligible' => true,
                'current_type' => $member->membership_type_label,
                'current_type_code' => $member->member_type,
                'upgrade_type' => 'Lifetime Membership',
                'upgrade_type_code' => 100,
                'fee' => $upgradeFee,
                'is_membership_valid' => $member->is_membership_valid,
                'expiry_date' => $member->member_expiredate?->format('Y-m-d'),
            ]
        ]);
    }

    /**
     * Cancel pending upgrade payment (Manual)
     * POST /api/member/membership/upgrade-cancel
     */
    public function cancelPendingUpgrade(Request $request)
    {
        $member = $request->user();

        $pendingPayment = MemberPayment::where('member_id', $member->member_id)
            ->where('memberpayment_membershiptype', 100)
            ->whereIn('memberpayment_status', [
                MemberPayment::STATUS_PENDING,
                MemberPayment::STATUS_PROCESSING
            ])
            ->first();

        if (!$pendingPayment) {
            return response()->json([
                'success' => false,
                'message' => 'No pending upgrade payment found.',
            ], 404);
        }

        DB::beginTransaction();

        try {
            // Cancel the payment
            $pendingPayment->update([
                'memberpayment_status' => MemberPayment::STATUS_CANCELLED,
                'memberpayment_systemmsg' => 'Cancelled by user',
            ]);

            // Log cancellation
            MemberLog::create([
                'member_id' => $member->member_id,
                'memberlog_accesskey' => $member->member_accesskey,
                'memberlog_date' => now()->format('Y-m-d'),
                'memberlog_action' => MemberLog::ACTION_PAYMENT,
                'memberlog_ip' => $request->ip(),
                'memberlog_location' => $request->userAgent(),
                'memberlog_actionnote' => 'Pending upgrade payment cancelled by user',
            ]);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Pending upgrade payment cancelled successfully.',
                'data' => [
                    'can_retry' => true,
                ]
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Failed to cancel pending upgrade', [
                'member_id' => $member->member_id,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to cancel pending payment. Please try again.',
            ], 500);
        }
    }

    /**
     * ✅ Cleanup expired pending payments (Auto)
     * Uses memberpayment_updateon for time tracking
     */
    private function cleanupExpiredPendingPayments($member)
    {
        $timeoutMinutes = 30;
        
        // ✅ Use memberpayment_updateon (has time) for expiry check
        $expiredPayments = MemberPayment::where('member_id', $member->member_id)
            ->where('memberpayment_membershiptype', 100)
            ->where('memberpayment_status', MemberPayment::STATUS_PENDING)
            ->where(function ($query) use ($timeoutMinutes) {
                // ✅ Check if updateon is older than timeout
                $query->where('memberpayment_updateon', '<', now()->subMinutes($timeoutMinutes))
                      // Fallback: if updateon is null, use payment_date
                      ->orWhereRaw('DATE_ADD(memberpayment_date, INTERVAL ' . $timeoutMinutes . ' MINUTE) < NOW()');
            })
            ->get();

        foreach ($expiredPayments as $payment) {
            $payment->update([
                'memberpayment_status' => MemberPayment::STATUS_CANCELLED,
                'memberpayment_systemmsg' => 'Automatically cancelled due to timeout (' . $timeoutMinutes . ' minutes)',
            ]);

            Log::info('Auto-cancelled expired pending upgrade payment', [
                'payment_id' => $payment->memberpayment_id,
                'member_id' => $member->member_id,
                'payment_updateon' => $payment->memberpayment_updateon,
                'payment_date' => $payment->memberpayment_date,
            ]);
        }
    }

    /**
     * Initiate Lifetime Membership Upgrade
     * POST /api/member/membership/upgrade
     */
    public function initiateUpgrade(Request $request)
    {
        $member = $request->user();

        // Already lifetime member
        if ($member->member_type == 100) {
            return response()->json([
                'success' => false,
                'message' => 'You are already a Lifetime Member.'
            ], 422);
        }

        // Check pending upgrade
        $pendingUpgrade = MemberPayment::where('member_id', $member->member_id)
            ->where('memberpayment_membershiptype', 100)
            ->whereIn('memberpayment_status', [
                MemberPayment::STATUS_PENDING,
                MemberPayment::STATUS_PROCESSING
            ])
            ->exists();

        if ($pendingUpgrade) {
            return response()->json([
                'success' => false,
                'message' => 'You already have a pending upgrade payment. Please complete it.'
            ], 422);
        }

        // Calculate upgrade fee
        $upgradeFee = $this->calculateUpgradeFee($member);

        try {
            DB::beginTransaction();

            // 1. Create payment record for upgrade
            $payment = MemberPayment::create([
                'member_id' => $member->member_id,
                'memberpayment_type' => 1, // Upgrade
                'memberpayment_method' => 1, // Online
                'memberpayment_foryear' => now()->year,
                'memberpayment_membershiptype' => 100, // Lifetime
                'memberpayment_status' => MemberPayment::STATUS_PENDING,
                'memberpayment_code' => $this->generateTransactionId($member->member_id),
                'memberpayment_billamount' => $upgradeFee,
                'memberpayment_paidamount' => 0,
                'memberpayment_amountreceived' => 0,
                'memberpayment_date' => now()->format('Y-m-d'),
                'memberpayment_accesskey' => $member->member_accesskey,
                'memberpayment_systemmsg' => 'Upgrade to Lifetime Membership',
            ]);

            // 2. Create SSL session key
            $sessionKey = $this->createSslSessionKey($member, $payment);

            // 3. Prepare SSL Commerz data
            $sslData = $this->prepareSslData($member, $payment, $sessionKey);

            // 4. Call SSL Commerz API
            $sslResponse = $this->callSslCommerz($sslData);

            if (isset($sslResponse['status']) && $sslResponse['status'] == 'SUCCESS') {
                // Update payment with SSL key
                $payment->update([
                    'memberpayment_sslkey' => $sslResponse['sessionkey'],
                    'memberpayment_sslresponse' => json_encode($sslResponse),
                ]);

                // Save initial Kubaassltr record
                Kubaassltr::create([
                    'memberpayment_id' => $payment->memberpayment_id,
                    'kubaassltr_status' => $sslResponse['status'],
                    'kubaassltr_paidamount' => $upgradeFee,
                    'kubaassltr_receivedamount' => 0,
                    'kubaassltr_paymentvalid' => 0,
                    'kubaassltr_ipnresponse' => json_encode($sslResponse),
                    'kubaassltr_notes' => 'Lifetime membership upgrade initiated',
                ]);

                // Log upgrade initiation
                MemberLog::create([
                    'member_id' => $member->member_id,
                    'memberlog_accesskey' => $member->member_accesskey,
                    'memberlog_date' => now()->format('Y-m-d'),
                    'memberlog_action' => MemberLog::ACTION_PAYMENT,
                    'memberlog_ip' => $request->ip(),
                    'memberlog_location' => $request->userAgent(),
                    'memberlog_actionnote' => "Lifetime membership upgrade initiated. Amount: {$upgradeFee} Tk",
                ]);

                DB::commit();

                $redirectUrl = $sslResponse['GatewayPageURL'] ?? $sslResponse['redirectGatewayURL'] ?? null;

                return response()->json([
                    'success' => true,
                    'message' => 'Upgrade initiated successfully.',
                    'data' => [
                        'payment_id' => $payment->memberpayment_id,
                        'amount' => $upgradeFee,
                        'payment_type' => 'lifetime_upgrade',
                        'redirect_url' => $redirectUrl,
                        'GatewayPageURL' => $sslResponse['GatewayPageURL'] ?? null,
                        'session_key' => $sessionKey->sslusersessionkey_key,
                        'token' => $sessionKey->sslusersessionkey_token,
                    ]
                ]);

            } else {
                $payment->update([
                    'memberpayment_status' => MemberPayment::STATUS_FAILED,
                    'memberpayment_systemmsg' => $sslResponse['failedreason'] ?? 'SSL initiation failed',
                ]);

                DB::commit();

                return response()->json([
                    'success' => false,
                    'message' => 'Upgrade initiation failed. Please try again.',
                ], 500);
            }

        } catch (\Exception $e) {
            DB::rollBack();

            Log::error('Lifetime Upgrade Error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'member_id' => $member->member_id,
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Upgrade failed: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Calculate upgrade fee
     */
    private function calculateUpgradeFee($member)
    {
        // Check if member has special status
        $isSpecial = (int) $member->member_activestatus == 2;
        
        // Lifetime membership fee
        if ($isSpecial) {
            return 20.00; // Special discount
        }
        
        // Check if member has already paid something
        $hasPaid = $member->member_registrationpaid == 1;
        
        if ($hasPaid && $member->member_type == 99) {
            // Yearly member upgrading - deduct yearly fee from lifetime fee
            // Lifetime: 10000, Yearly fee: 1000
            $remaining = 10000 - 1000;
            return max($remaining, 1000); // Minimum 1000
        }
        
        // Regular lifetime fee
        return 10000.00;
    }

    /**
     * Generate transaction ID
     */
    private function generateTransactionId($memberId)
    {
        return $memberId . time() . 'UPG' . rand(10000, 99999);
    }

    /**
     * Create SSL session key
     */
    private function createSslSessionKey($member, $payment)
    {
        $token = rand(100000, 9000000);
        $keyRaw = $member->member_id . $payment->memberpayment_id . now()->format('YmdHis') . rand(11111, 99999);
        $key = sha1(md5($keyRaw));

        return SslUserSessionKey::create([
            'member_id' => $member->member_id,
            'memberpayment_id' => $payment->memberpayment_id,
            'sslusersessionkey_key' => $key,
            'sslusersessionkey_token' => $token,
            'sslusersessionkey_accesskey' => $member->member_accesskey,
        ]);
    }

    /**
     * Prepare SSL Commerz data
     */
    private function prepareSslData($member, $payment, $sessionKey)
    {
        $appUrl = config('app.url');

        return [
            'store_id' => config('services.sslcommerz.store_id'),
            'store_passwd' => config('services.sslcommerz.store_password'),
            'tran_id' => $payment->memberpayment_code,
            'total_amount' => (float) $payment->memberpayment_billamount,
            'currency' => 'BDT',
            'product_category' => 'membership',
            'product_name' => 'Lifetime Membership Upgrade',
            'product_profile' => 'general',
            'shipping_method' => 'NO',
            'cus_name' => $member->member_name,
            'cus_email' => $member->member_email,
            'cus_phone' => $member->member_mobile,
            'cus_add1' => 'Not Given',
            'cus_city' => 'Not Given',
            'cus_postcode' => '1000',
            'cus_country' => 'Bangladesh',
            'success_url' => $appUrl . '/api/member/payment/success?key=' . $sessionKey->sslusersessionkey_key . '&token=' . $sessionKey->sslusersessionkey_token,
            'fail_url' => $appUrl . '/api/member/payment/fail?key=' . $sessionKey->sslusersessionkey_key . '&token=' . $sessionKey->sslusersessionkey_token,
            'cancel_url' => $appUrl . '/api/member/payment/cancel?key=' . $sessionKey->sslusersessionkey_key . '&token=' . $sessionKey->sslusersessionkey_token,
            'ipn_url' => $appUrl . '/api/member/payment/ipn',
            'multi_card_name' => 'mastercard,visacard,amexcard',
            'value_a' => $member->member_id,
            'value_b' => $payment->memberpayment_id,
            'value_c' => $sessionKey->sslusersessionkey_key,
            'value_d' => $sessionKey->sslusersessionkey_token,
        ];
    }

    /**
     * Call SSL Commerz API
     */
    private function callSslCommerz($postData)
    {
        $url = config('services.sslcommerz.sandbox_mode', true)
            ? 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php'
            : 'https://securepay.sslcommerz.com/gwprocess/v4/api.php';

        try {
            $response = Http::timeout(30)->asForm()->post($url, $postData);
            return $response->json();
        } catch (\Exception $e) {
            Log::error('SSL Commerz API call failed', [
                'error' => $e->getMessage(),
            ]);
            return ['status' => 'FAILED', 'failedreason' => $e->getMessage()];
        }
    }
}