<?php
// app/Http/Controllers/Api/DonationController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Donation;
use App\Models\Ssltr;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;

class DonationController extends Controller
{
    /**
     * Initiate Donation - Store donation data and redirect to SSL
     * POST /api/donation/initiate
     */
    public function initiate(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'donation_dname' => 'required|string|max:100',
            'donation_demail' => 'required|email|max:100',
            'donation_dphone' => 'required|string|max:30',
            'donation_ammount' => 'required|numeric|min:1',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $ssltrid = $this->generateTransactionId();

            // Create donation record
            $donation = Donation::create([
                'donation_status' => Donation::STATUS_PROCESSING,
                'donation_ssltrid' => $ssltrid,
                'donation_dname' => $request->donation_dname,
                'donation_demail' => $request->donation_demail,
                'donation_dphone' => $request->donation_dphone,
                'donation_ammount' => $request->donation_ammount,
                'donation_ddate' => now()->format('Y-m-d'),
            ]);

            // Prepare and call SSL
            $sslData = $this->prepareSslData($donation);
            $sslResponse = $this->callSslCommerz($sslData);

            Log::info('Donation SSL Response', ['tran_id' => $ssltrid, 'response' => $sslResponse]);

            if (isset($sslResponse['status']) && $sslResponse['status'] == 'SUCCESS') {
                // Save SSL transaction (only essential data)
                $this->saveSslTransaction($donation, $sslResponse);

                // ✅ Use GatewayPageURL for full payment page
                $redirectUrl = $sslResponse['GatewayPageURL'] ?? $sslResponse['redirectGatewayURL'] ?? null;

                if (!$redirectUrl) {
                    throw new \Exception('No redirect URL received from SSL Commerz');
                }

                return response()->json([
                    'success' => true,
                    'message' => 'Donation initiated successfully.',
                    'data' => [
                        'donation_id' => $donation->donation_id,
                        'amount' => $donation->donation_ammount,
                        'redirect_url' => $redirectUrl,
                        'GatewayPageURL' => $sslResponse['GatewayPageURL'] ?? null,
                    ]
                ]);

            } else {
                $donation->update([
                    'donation_status' => Donation::STATUS_FAILED,
                ]);

                $errorMessage = $sslResponse['failedreason'] ?? 'Unknown error occurred';

                Log::error('Donation initiation failed', [
                    'tran_id' => $ssltrid,
                    'error' => $errorMessage,
                    'response' => $sslResponse,
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Donation initiation failed: ' . $errorMessage,
                ], 500);
            }

        } catch (\Exception $e) {
            Log::error('Donation initiation error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Donation initiation failed: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Donation Success Callback
     * GET/POST /api/donation/success
     */
    public function success(Request $request)
    {
        // Get parameters from both GET and POST
        $tranId = $request->input('tran_id') ?? $request->query('tran_id');
        $status = $request->input('status') ?? $request->query('status');
        $valId = $request->input('val_id') ?? $request->query('val_id');

        Log::info('Donation Success Callback', [
            'method' => $request->method(),
            'tran_id' => $tranId,
            'status' => $status,
            'val_id' => $valId,
        ]);

        $frontendUrl = config('app.frontend_url', 'http://117.58.247.163:8095');

        // Check if payment is valid
        if (in_array($status, ['VALID', 'COMPLETED'])) {
            $donation = Donation::where('donation_ssltrid', $tranId)->first();

            if ($donation) {
                $donation->update([
                    'donation_status' => Donation::STATUS_COMPLETED,
                ]);

                // Update SSL transaction
                Ssltr::where('ssltr_ssltrid', $tranId)->update([
                    'ssltr_valid' => $valId ?? '',
                    'ssltr_status' => 'COMPLETED',
                    'ssltr_trdata' => json_encode($request->all()),
                ]);

                Log::info('Donation completed successfully', [
                    'donation_id' => $donation->donation_id,
                    'tran_id' => $tranId,
                ]);

                return redirect()->away($frontendUrl . '/donation/success');
            }

            Log::warning('Donation not found for success callback', ['tran_id' => $tranId]);
        }

        return redirect()->away($frontendUrl . '/donation/failed');
    }

    /**
     * Donation Failed Callback
     * GET/POST /api/donation/fail
     */
    public function fail(Request $request)
    {
        $tranId = $request->input('tran_id') ?? $request->query('tran_id');

        Log::info('Donation Failed Callback', ['tran_id' => $tranId]);

        if ($tranId) {
            $donation = Donation::where('donation_ssltrid', $tranId)->first();
            if ($donation) {
                $donation->update([
                    'donation_status' => Donation::STATUS_FAILED,
                ]);

                Log::info('Donation marked as failed', [
                    'donation_id' => $donation->donation_id,
                    'tran_id' => $tranId,
                ]);
            }
        }

        $frontendUrl = config('app.frontend_url', 'http://117.58.247.163:8095');
        return redirect()->away($frontendUrl . '/donation/failed');
    }

    /**
     * Donation Cancelled Callback
     * GET/POST /api/donation/cancel
     */
    public function cancel(Request $request)
    {
        $tranId = $request->input('tran_id') ?? $request->query('tran_id');

        Log::info('Donation Cancelled Callback', ['tran_id' => $tranId]);

        if ($tranId) {
            $donation = Donation::where('donation_ssltrid', $tranId)->first();
            if ($donation) {
                $donation->update([
                    'donation_status' => Donation::STATUS_CANCELLED,
                ]);

                Log::info('Donation marked as cancelled', [
                    'donation_id' => $donation->donation_id,
                    'tran_id' => $tranId,
                ]);
            }
        }

        $frontendUrl = config('app.frontend_url', 'http://117.58.247.163:8095');
        return redirect()->away($frontendUrl . '/donation/cancelled');
    }

    /**
     * SSL IPN Handler
     * POST /api/donation/ipn
     */
    public function ipn(Request $request)
    {
        $data = $request->all();

        Log::info('Donation IPN Received', ['tran_id' => $data['tran_id'] ?? 'unknown']);

        $tranId = $data['tran_id'] ?? null;

        if (!$tranId) {
            Log::error('IPN: No transaction ID provided');
            return response()->json(['status' => 'FAILED'], 400);
        }

        $donation = Donation::where('donation_ssltrid', $tranId)->first();

        if (!$donation) {
            Log::error('IPN: Donation not found', ['tran_id' => $tranId]);
            return response()->json(['status' => 'FAILED'], 404);
        }

        // Process based on status
        if (isset($data['status']) && $data['status'] == 'VALID') {
            $donation->update([
                'donation_status' => Donation::STATUS_COMPLETED,
            ]);

            Ssltr::where('ssltr_ssltrid', $tranId)->update([
                'ssltr_valid' => $data['val_id'] ?? '',
                'ssltr_status' => 'COMPLETED',
                'ssltr_trdata' => json_encode($data),
            ]);

            Log::info('Donation completed via IPN', [
                'donation_id' => $donation->donation_id,
                'tran_id' => $tranId,
            ]);
        }

        return response()->json(['status' => 'OK']);
    }

    /**
     * Get Donation History (Authenticated)
     * GET /api/donation/history
     */
    public function history(Request $request)
    {
        $donations = Donation::orderBy('donation_id', 'desc')
            ->paginate(20)
            ->through(function ($donation) {
                return [
                    'id' => $donation->donation_id,
                    'name' => $donation->donation_dname,
                    'email' => $donation->donation_demail,
                    'phone' => $donation->donation_dphone,
                    'amount' => $donation->donation_ammount,
                    'status' => $donation->status_label,
                    'status_code' => $donation->donation_status,
                    'date' => $donation->donation_ddate?->format('Y-m-d'),
                ];
            });

        return response()->json([
            'success' => true,
            'data' => $donations,
        ]);
    }

    // ─── Private Helper Methods ──────────────────────────────────────────

    /**
     * Generate Transaction ID
     */
    private function generateTransactionId(): string
    {
        return 'DON' . time() . rand(10000, 99999);
    }

    /**
     * Prepare SSL Commerz Data
     */
    private function prepareSslData($donation): array
    {
        $appUrl = config('app.url');

        return [
            'store_id' => config('services.sslcommerz.store_id'),
            'store_passwd' => config('services.sslcommerz.store_password'),
            'tran_id' => $donation->donation_ssltrid,
            'total_amount' => (float) $donation->donation_ammount,
            'currency' => 'BDT',
            'product_category' => 'donation',
            'product_name' => 'Donation to KUBAA',
            'product_profile' => 'general',
            'shipping_method' => 'NO',
            'cus_name' => $donation->donation_dname,
            'cus_email' => $donation->donation_demail,
            'cus_phone' => $donation->donation_dphone,
            'cus_add1' => 'Not Given',
            'cus_city' => 'Not Given',
            'cus_postcode' => '1000',
            'cus_country' => 'Bangladesh',
            'success_url' => $appUrl . '/api/donation/success',
            'fail_url' => $appUrl . '/api/donation/fail',
            'cancel_url' => $appUrl . '/api/donation/cancel',
            'ipn_url' => $appUrl . '/api/donation/ipn',
            'multi_card_name' => 'mastercard,visacard,amexcard',
        ];
    }

    /**
     * Call SSL Commerz API
     */
    private function callSslCommerz(array $postData): array
    {
        $url = config('services.sslcommerz.sandbox_mode', true)
            ? 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php'
            : 'https://securepay.sslcommerz.com/gwprocess/v4/api.php';

        try {
            $response = Http::timeout(30)
                ->asForm()
                ->post($url, $postData);

            return $response->json() ?: ['status' => 'FAILED', 'failedreason' => 'Empty response'];
        } catch (\Exception $e) {
            Log::error('SSL Commerz API call failed', [
                'error' => $e->getMessage(),
            ]);
            return ['status' => 'FAILED', 'failedreason' => $e->getMessage()];
        }
    }

    /**
     * Save SSL Transaction
     */
    private function saveSslTransaction($donation, array $sslResponse): void
    {
        // Only save essential data (TINYTEXT can only hold 255 chars)
        $truncatedData = [
            'status' => $sslResponse['status'],
            'sessionkey' => $sslResponse['sessionkey'] ?? '',
            'GatewayPageURL' => $sslResponse['GatewayPageURL'] ?? '',
            'redirectGatewayURL' => $sslResponse['redirectGatewayURL'] ?? '',
        ];

        Ssltr::create([
            'ssltr_ssltrid' => $donation->donation_ssltrid,
            'ssltr_valid' => $sslResponse['sessionkey'] ?? '',
            'ssltr_ammountrcv' => $donation->donation_ammount,
            'ssltr_status' => 'PENDING',
            'ssltr_note' => 'Donation initiated',
            'ssltr_date' => now()->format('Y-m-d'),
            'ssltr_trdata' => json_encode($truncatedData),
        ]);
    }
}