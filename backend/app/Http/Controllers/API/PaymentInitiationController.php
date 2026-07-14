<?php
// app/Http/Controllers/Api/PaymentInitiationController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Kubaassltr;
use App\Models\Member;
use App\Models\MemberPayment;
use App\Models\MemberLog;
use App\Models\SslUserSessionKey;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class PaymentInitiationController extends Controller
{
    /**
     * Initiate Payment
     * POST /api/member/payment/initiate
     */
    public function initiate(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'membership_type' => 'required|in:99,100',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $member = $request->user();

        // Check if payment is needed
        if ($member->member_membershipstatus == 1) {
            return response()->json([
                'success' => false,
                'message' => 'Your membership is already active.',
            ], 422);
        }

        // Determine payment type
        $isNew = $member->member_membershipstatus == -1;
        $paymentType = $isNew ? 1 : 2;

        // Calculate fee
        $membershipFee = $this->calculateFee($member, $request->membership_type);

        try {
            DB::beginTransaction();

            // 1. Create payment record
            $payment = MemberPayment::create([
                'member_id' => $member->member_id,
                'memberpayment_type' => $paymentType,
                'memberpayment_method' => 1, // Online
                'memberpayment_foryear' => now()->year,
                'memberpayment_membershiptype' => $request->membership_type,
                'memberpayment_status' => MemberPayment::STATUS_PENDING,
                'memberpayment_code' => $this->generateTransactionId($member->member_id),
                'memberpayment_billamount' => $membershipFee,
                'memberpayment_paidamount' => 0,
                'memberpayment_amountreceived' => 0,
                'memberpayment_date' => now(),
                'memberpayment_accesskey' => $member->member_accesskey,
                'memberpayment_systemmsg' => $isNew ? 'New Member Registration Fee' : 'Membership Renewal Fee',
            ]);

            // 2. Create SSL session key
            $sessionKey = $this->createSslSessionKey($member, $payment);

            // 3. Prepare SSL Commerz data
            $sslData = $this->prepareSslData($member, $payment, $sessionKey);

            // 4. Call SSL Commerz API
            $sslResponse = $this->callSslCommerz($sslData);

            // ✅ Log the response for debugging
            \Log::info('SSL Response', $sslResponse);

            if (isset($sslResponse['status']) && $sslResponse['status'] == 'SUCCESS') {
                // Update payment with SSL key
                $payment->update([
                    'memberpayment_sslkey' => $sslResponse['sessionkey'],
                    'memberpayment_sslresponse' => json_encode($sslResponse),
                ]);

                // ✅ 5. Save initial Kubaassltr record
                $kubaassltr = Kubaassltr::create([
                    'memberpayment_id' => $payment->memberpayment_id,
                    'kubaassltr_status' => $sslResponse['status'],
                    'kubaassltr_paidamount' => $membershipFee,
                    'kubaassltr_receivedamount' => 0,
                    'kubaassltr_paymentvalid' => 0,
                    'kubaassltr_ipnresponse' => json_encode($sslResponse),
                    'kubaassltr_notes' => 'Payment initiated via SSL Commerz',
                ]);

                \Log::info('Kubaassltr record created', [
                    'kubaassltr_id' => $kubaassltr->kubaassltr_id,
                    'payment_id' => $payment->memberpayment_id,
                ]);

                // Log payment initiation
                MemberLog::create([
                    'member_id' => $member->member_id,
                    'memberlog_accesskey' => $member->member_accesskey,
                    'memberlog_date' => now()->format('Y-m-d'),
                    'memberlog_action' => MemberLog::ACTION_PAYMENT,
                    'memberlog_ip' => $request->ip(),
                    'memberlog_location' => $request->userAgent(),
                    'memberlog_actionnote' => "Payment initiated. Amount: {$membershipFee} Tk. Type: " . ($isNew ? 'New Registration' : 'Renewal'),
                ]);

                DB::commit();

                // ✅ Use GatewayPageURL instead of redirectGatewayURL
                $redirectUrl = $sslResponse['GatewayPageURL'] ?? $sslResponse['redirectGatewayURL'] ?? null;

                return response()->json([
                    'success' => true,
                    'message' => 'Payment initiated successfully.',
                    'data' => [
                        'payment_id' => $payment->memberpayment_id,
                        'amount' => $membershipFee,
                        'payment_type' => $isNew ? 'new_registration' : 'renewal',
                        'redirect_url' => $redirectUrl,  // ✅ Full payment page
                        'GatewayPageURL' => $sslResponse['GatewayPageURL'] ?? null,
                        'redirectGatewayURL' => $sslResponse['redirectGatewayURL'] ?? null,
                        'session_key' => $sessionKey->sslusersessionkey_key,
                        'token' => $sessionKey->sslusersessionkey_token,
                    ]
                ]);

            } else {
                // Payment initiation failed
                $payment->update([
                    'memberpayment_status' => MemberPayment::STATUS_FAILED,
                    'memberpayment_systemmsg' => $sslResponse['failedreason'] ?? 'SSL initiation failed',
                ]);

                 // ✅ Save failed attempt to Kubaassltr
                Kubaassltr::create([
                    'memberpayment_id' => $payment->memberpayment_id,
                    'kubaassltr_status' => $sslResponse['status'] ?? 'FAILED',
                    'kubaassltr_paidamount' => 0,
                    'kubaassltr_receivedamount' => 0,
                    'kubaassltr_paymentvalid' => 0,
                    'kubaassltr_ipnresponse' => json_encode($sslResponse),
                    'kubaassltr_notes' => 'Payment initiation failed: ' . ($sslResponse['failedreason'] ?? 'Unknown error'),
                ]);

                DB::commit();

                \Log::error('SSL Payment Initiation Failed', [
                    'response' => $sslResponse,
                    'member_id' => $member->member_id,
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Payment initiation failed. Please try again.',
                    'data' => ['error' => $sslResponse['failedreason'] ?? 'Unknown error']
                ], 500);
            }

        } catch (\Exception $e) {
            DB::rollBack();

            \Log::error('Payment Initiation Error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'member_id' => $member->member_id,
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Payment initiation failed: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Calculate membership fee
     */
    private function calculateFee($member, $membershipType)
    {
        $isNew = $member->member_membershipstatus == -1;
        
        // ✅ Cast to integer for safe comparison
        $activestatus = (int) $member->member_activestatus;
        $isSpecial = ($activestatus == 2);

        if ($membershipType == 100) { // Lifetime
            return $isSpecial ? 20.00 : 10000.00;
        }

        // Yearly (99)
        if ($isNew) {
            return $isSpecial ? 10.00 : 1000.00;
        } else {
            return $isSpecial ? 5.00 : 500.00;
        }
    }

    /**
     * Generate transaction ID
     */
    private function generateTransactionId($memberId)
    {
        return $memberId . time() . rand(10000, 99999);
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
            // Store info
            'store_id' => config('services.sslcommerz.store_id'),
            'store_passwd' => config('services.sslcommerz.store_password'),

            // Transaction
            'tran_id' => $payment->memberpayment_code,
            'total_amount' => (float) $payment->memberpayment_billamount,
            'currency' => 'BDT',
            'product_category' => 'membership',
            'product_name' => $payment->memberpayment_membershiptype == 100 ? 'Lifetime Membership' : 'Yearly Membership',
            'product_profile' => 'general',  // ✅ Changed from 'non-physical-goods' to 'general'
            'shipping_method' => 'NO',

            // Customer - All required fields
            'cus_name' => $member->member_name,
            'cus_email' => $member->member_email,
            'cus_phone' => $member->member_mobile,
            'cus_add1' => 'Not Given',
            'cus_add2' => 'Not Given',
            'cus_city' => 'Not Given',
            'cus_state' => 'Not Given',
            'cus_postcode' => '1000',
            'cus_country' => 'Bangladesh',

            // URLs
            'success_url' => $appUrl . '/api/member/payment/success?key=' . $sessionKey->sslusersessionkey_key . '&token=' . $sessionKey->sslusersessionkey_token,
            'fail_url' => $appUrl . '/api/member/payment/fail?key=' . $sessionKey->sslusersessionkey_key . '&token=' . $sessionKey->sslusersessionkey_token,
            'cancel_url' => $appUrl . '/api/member/payment/cancel?key=' . $sessionKey->sslusersessionkey_key . '&token=' . $sessionKey->sslusersessionkey_token,
            'ipn_url' => $appUrl . '/api/member/payment/ipn',

            // Payment options
            'multi_card_name' => 'mastercard,visacard,amexcard',

            // Extra values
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
        // ✅ Use correct sandbox URL
        $url = config('services.sslcommerz.sandbox_mode')
            ? 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php'
            : 'https://securepay.sslcommerz.com/gwprocess/v4/api.php';

        // ✅ Log the request for debugging
        // \Log::info('SSL Request Data', $postData);

        try {
            $response = Http::timeout(30)->asForm()->post($url, $postData);
            
            // ✅ Log the response
            \Log::info('SSL Response', $response->json());
            
            return $response->json();
        } catch (\Exception $e) {
            \Log::error('SSL Commerz API call failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return ['status' => 'FAILED', 'failedreason' => $e->getMessage()];
        }
    }
}