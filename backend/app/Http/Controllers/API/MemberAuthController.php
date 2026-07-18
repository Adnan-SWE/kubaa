<?php
// app/Http/Controllers/Api/MemberAuthController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Member;
use App\Models\MemberDetail;
use App\Models\MemberLog;
use App\Models\MemberPublication;
use App\Models\MembershipStatus;
use App\Models\MemberPasswordReset;
use App\Models\MemberLoginOtp;
use App\Models\MemberLoginHistory;
use App\Models\User;
use App\Mail\MemberPasswordResetMail;
use App\Mail\MemberRegistrationAdminMail;
use App\Mail\MemberRegistrationMemberMail;
use App\Services\NotificationService;
use App\Services\MemberOtpService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class MemberAuthController extends Controller
{
    /**
     * Member Registration
     * POST /api/v1/member/auth/register
     */
    public function register(Request $request)
    {
        // ✅ Strong password policy: min 8 chars, upper, lower, number, special char.
        $passwordPolicyMessage = 'Password must be at least 8 characters long and include '
            . 'uppercase and lowercase letters, a number, and a special character.';

        $validator = Validator::make($request->all(), [
            // Personal Information
            'member_name' => 'required|string|max:100',
            'member_mobile' => 'required|string|max:18',
            'member_email' => 'required|email|max:50|unique:member,member_email',
            'member_bloodgroup' => 'required|string|max:15',
            'member_dob' => 'required|date|before:today',
            'member_gender' => 'required|in:Male,Female,Other',
            'member_password' => ['required', 'string', 'min:8','confirmed', 
                                  'regex:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/'],
            
            // Family Information
            'memberdetail_fathername' => 'required|string|max:50',
            'memberdetail_mothername' => 'required|string|max:50',
            'memberdetail_emergencymobile' => 'nullable|string|max:18',
            'memberdetail_maritalstatus' => 'required|in:Married,Widowed,Separated,Single',
            
            // Academic Information
            'member_degree' => 'required|in:BSC,MSC',
            'member_batch' => 'required|string|max:4',
            'member_studentid' => 'required|string|max:20|unique:member,member_studentid',
            'memberdetail_highetsdegree' => 'required|in:BSC,MSC',

            // Academic Information — MS/PhD completed (optional checkboxes)
            'memberdetail_ms_completed' => 'nullable|boolean',
            'memberdetail_phd_completed' => 'nullable|boolean',

            // Professional Information
            'memberdetail_profession' => 'required|string|max:18',
            'memberdetail_professionval1' => 'nullable|string',
            'memberdetail_professionval2' => 'nullable|string',
            'memberdetail_professionval3' => 'nullable|string',

            // Current Location (optional; latitude/longitude populated via
            // browser geolocation, city/country editable by the user)
            'memberdetail_current_city' => 'nullable|string|max:100',
            'memberdetail_current_country' => 'nullable|string|max:100',
            'memberdetail_latitude' => 'nullable|numeric|between:-90,90',
            'memberdetail_longitude' => 'nullable|numeric|between:-180,180',
            
            // Social Media (Optional)
            'memberdetail_fb' => 'nullable|url|max:255',
            'memberdetail_ln' => 'nullable|url|max:255',
            'memberdetail_tw' => 'nullable|url|max:255',
            
            // Publications (Optional)
            'publications' => 'nullable|array|max:5',
            'publications.*' => 'file|mimes:pdf,doc,docx,rtf,ppt|max:5120',
        ], [
            'member_password.min' => $passwordPolicyMessage,
            'member_password.regex' => $passwordPolicyMessage,
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->has('member_password')
                    ? $passwordPolicyMessage
                    : 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            DB::beginTransaction();

            // Generate unique keys
            $registrationKey = uniqid('', true);
            $accessKey = Str::random(40);

            // 1. Create Member
            $member = Member::create([
                'member_studentid' => $request->member_studentid,
                'member_password' => md5($request->member_password),
                'member_name' => $request->member_name,
                'member_email' => $request->member_email,
                'member_mobile' => $request->member_mobile,
                'member_gender' => $request->member_gender,
                'member_dob' => $request->member_dob,
                'member_degree' => $request->member_degree,
                'member_batch' => $request->member_batch,
                'member_bloodgroup' => $request->member_bloodgroup,
                'member_activestatus' => 1,
                'member_approved' => 0, // Requires admin approval
                'member_registrationtype' => 1, // Self registered
                'member_registrationkey' => $registrationKey,
                'member_accesskey' => $accessKey,
                'member_membershipstatus' => -1, // New member, not yet paid
                'member_registrationpaid' => 0,
                'member_paymentcomplete' => 0,
                'member_forcedpasswordchange' => 0,
                'member_blocked' => 0,
            ]);

            // 2. Create Member Detail
            MemberDetail::create([
                'member_id' => $member->member_id,
                'memberdetail_fathername' => $request->memberdetail_fathername,
                'memberdetail_mothername' => $request->memberdetail_mothername,
                'memberdetail_emergencymobile' => $request->memberdetail_emergencymobile ?? null,
                'memberdetail_maritalstatus' => $request->memberdetail_maritalstatus,
                'memberdetail_highetsdegree' => $request->memberdetail_highetsdegree,
                'memberdetail_ms_completed' => $request->boolean('memberdetail_ms_completed'),
                'memberdetail_phd_completed' => $request->boolean('memberdetail_phd_completed'),
                'memberdetail_profession' => $request->memberdetail_profession,
                'memberdetail_professionval1' => $request->memberdetail_professionval1 ?? '',
                'memberdetail_professionval2' => $request->memberdetail_professionval2 ?? '',
                'memberdetail_professionval3' => $request->memberdetail_professionval3 ?? '',
                'memberdetail_current_city' => $request->memberdetail_current_city ?? null,
                'memberdetail_current_country' => $request->memberdetail_current_country ?? null,
                'memberdetail_latitude' => $request->memberdetail_latitude ?? null,
                'memberdetail_longitude' => $request->memberdetail_longitude ?? null,
                'memberdetail_fb' => $request->memberdetail_fb ?? '',
                'memberdetail_ln' => $request->memberdetail_ln ?? '',
                'memberdetail_tw' => $request->memberdetail_tw ?? '',
            ]);

            // 3. Handle Publications
            if ($request->hasFile('publications')) {
                $publications = $request->file('publications');
                
                // Ensure publications is an array
                if (!is_array($publications)) {
                    $publications = [$publications];
                }

                foreach ($publications as $file) {
                    $path = $file->store("publications/{$member->member_id}", 'public');
                    
                    MemberPublication::create([
                        'member_id' => $member->member_id,
                        'memberpublication_file' => $path,
                        'memberpublication_dateadded' => now()->format('Y-m-d'),
                    ]);
                }
            }

            // 4. Create initial Membership Status
            MembershipStatus::create([
                'member_id' => $member->member_id,
                'membershipstatus_status' => -1, // Inactive
                'membershipstatus_renewaldate' => null,
                'membershipstatus_expiredate' => null,
                'membershipstatus_renewalkey' => null,
            ]);

            // 5. Log registration
            MemberLog::create([
                'member_id' => $member->member_id,
                'memberlog_accesskey' => $accessKey,
                'memberlog_date' => now()->format('Y-m-d'),
                'memberlog_action' => MemberLog::ACTION_REGISTER,
                'memberlog_ip' => $request->ip(),
                'memberlog_location' => $request->userAgent(),
                'memberlog_actionnote' => 'Member registered successfully',
            ]);

            // 6. Create in-app admin notification (reusable notification system)
            (new NotificationService())->notifyAdmin(
                type: \App\Models\Notification::TYPE_MEMBER_REGISTRATION,
                title: 'New Member Registration',
                message: "A new member registration has been submitted and requires approval.",
                referenceType: 'member',
                referenceId: $member->member_id,
            );

            // 7. Emails are only dispatched once the transaction actually
            //    commits — never on a rolled-back registration.
            DB::afterCommit(function () use ($member, $request) {
                $approvalUrl = rtrim(config('app.frontend_url', config('app.url')), '/')
                    . '/admin/members?highlight=' . $member->member_id;

                Mail::to($member->member_email)->queue(
                    new MemberRegistrationMemberMail($member->member_name)
                );

                $adminEmails = User::role('admin')->pluck('email')->filter()->values();
                if ($adminEmails->isEmpty()) {
                    $adminEmails = collect([config('mail.admin_notification_address')])->filter();
                }

                foreach ($adminEmails as $adminEmail) {
                    Mail::to($adminEmail)->queue(new MemberRegistrationAdminMail([
                        'name' => $member->member_name,
                        'student_id' => $member->member_studentid,
                        'email' => $member->member_email,
                        'batch' => $member->member_batch,
                        'degree' => $member->member_degree,
                        'registration_date' => now()->format('Y-m-d H:i:s'),
                        'approval_url' => $approvalUrl,
                    ]));
                }
            });

            DB::commit();

            // Assign default role (member)
            // $member->assignRole('member');

            return response()->json([
                'success' => true,
                'message' => 'Registration successful! Please wait for admin approval.',
                'data' => [
                    'member_id' => $member->member_id,
                    'name' => $member->member_name,
                    'email' => $member->member_email,
                    'student_id' => $member->member_studentid,
                    'access_key' => $accessKey,
                    'status' => 'pending_approval',
                ]
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            
            return response()->json([
                'success' => false,
                'message' => 'Registration failed: ' . $e->getMessage(),
                'trace' => config('app.debug') ? $e->getTraceAsString() : null
            ], 500);
        }
    }

    public function login(Request $request, MemberOtpService $otpService)
    {
        $validator = Validator::make($request->all(), [
            'login' => 'required|string', // Student ID or Email
            'password' => 'required|string',
            'remember' => 'boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        // Find member by student ID or email
        $member = Member::where('member_studentid', $request->login)
                        ->orWhere('member_email', $request->login)
                        ->first();

        if (!$member) {
            $this->logLoginHistory(null, $request, MemberLoginHistory::STATUS_FAILED, 'Invalid credentials');

            return response()->json([
                'success' => false,
                'message' => 'Invalid credentials'
            ], 401);
        }

        // ─── Check Account Status ───────────────────────────────────────────

        // Check if member is approved
        if (!$member->member_approved) {
            $this->logLoginHistory($member->member_id, $request, MemberLoginHistory::STATUS_FAILED, 'Pending approval');

            return response()->json([
                'success' => false,
                'message' => 'Your account is pending approval. Please wait for admin approval.',
                'data' => ['status' => 'pending_approval']
            ], 403);
        }

        // Check if member is blocked
        if ($member->member_blocked) {
            $this->logLoginHistory($member->member_id, $request, MemberLoginHistory::STATUS_FAILED, 'Account blocked');

            return response()->json([
                'success' => false,
                'message' => 'Your account has been blocked. Please contact the administrator.',
                'data' => ['status' => 'blocked']
            ], 403);
        }

        // Check if member is active
        if (!$member->member_activestatus) {
            $this->logLoginHistory($member->member_id, $request, MemberLoginHistory::STATUS_FAILED, 'Account inactive');

            return response()->json([
                'success' => false,
                'message' => 'Your account is inactive. Please contact the administrator.',
                'data' => ['status' => 'inactive']
            ], 403);
        }

        // ─── Validate Password ──────────────────────────────────────────────

        if (!$this->validatePassword($request->password, $member)) {
            $this->logLoginHistory($member->member_id, $request, MemberLoginHistory::STATUS_FAILED, 'Invalid credentials');

            return response()->json([
                'success' => false,
                'message' => 'Invalid credentials'
            ], 401);
        }

        // ─── Credentials Valid: Dispatch OTP Instead Of Issuing A Token ────
        // The Sanctum token is only created once verifyOtp() succeeds, so
        // nothing below this point (membership checks, last-login, token
        // issuance) runs until the member proves ownership of their email.

        // ✅ Rate limit OTP dispatch per member to avoid mail-bombing an inbox
        $rateLimitKey = 'member-login-otp:' . $member->member_id;

        if (RateLimiter::tooManyAttempts($rateLimitKey, 5)) {
            $seconds = RateLimiter::availableIn($rateLimitKey);

            return response()->json([
                'success' => false,
                'message' => "Too many login attempts. Please try again in {$seconds} seconds.",
            ], 429);
        }

        RateLimiter::hit($rateLimitKey, 900); // 15 minutes

        $reference = $otpService->generate($member, MemberLoginOtp::PURPOSE_LOGIN, $request);

        return response()->json([
            'success' => true,
            'requires_otp' => true,
            'message' => 'We sent a 6-digit verification code to your registered email. Please enter it to continue.',
            'data' => [
                'reference' => $reference,
                'email_hint' => $this->maskEmail($member->member_email),
                'expires_in_seconds' => MemberOtpService::EXPIRY_MINUTES * 60,
            ],
        ]);
    }

    /**
     * Verify Login OTP - completes the login started in login()
     * POST /api/member/auth/verify-otp
     */
    public function verifyOtp(Request $request, MemberOtpService $otpService)
    {
        $validator = Validator::make($request->all(), [
            'reference' => 'required|string',
            'otp' => 'required|digits:6',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        // ✅ Rate limit brute-force guessing across the whole IP, independent
        // of the per-record attempt counter stored on the OTP itself.
        $rateLimitKey = 'member-otp-verify:' . $request->ip();

        if (RateLimiter::tooManyAttempts($rateLimitKey, 15)) {
            $seconds = RateLimiter::availableIn($rateLimitKey);

            return response()->json([
                'success' => false,
                'message' => "Too many attempts. Please try again in {$seconds} seconds.",
            ], 429);
        }

        RateLimiter::hit($rateLimitKey, 600); // 10 minutes

        $otp = $otpService->findActiveByReference($request->reference, MemberLoginOtp::PURPOSE_LOGIN);

        if (!$otp) {
            return response()->json([
                'success' => false,
                'message' => 'This verification session is invalid or has expired. Please log in again.',
                'data' => ['status' => 'invalid_session'],
            ], 422);
        }

        $result = $otpService->verify($otp, $request->otp);

        if ($result === 'expired') {
            return response()->json([
                'success' => false,
                'message' => 'This code has expired. Please request a new one.',
                'data' => ['status' => 'expired'],
            ], 422);
        }

        if ($result === 'max_attempts') {
            $this->logLoginHistory($otp->member_id, $request, MemberLoginHistory::STATUS_FAILED, 'OTP max attempts exceeded');

            return response()->json([
                'success' => false,
                'message' => 'Maximum verification attempts exceeded. Please request a new code.',
                'data' => ['status' => 'max_attempts'],
            ], 422);
        }

        if ($result === 'invalid') {
            $remaining = max(0, $otp->max_attempts - $otp->attempts);

            return response()->json([
                'success' => false,
                'message' => "Incorrect code. {$remaining} attempt(s) remaining.",
                'data' => ['status' => 'invalid', 'attempts_remaining' => $remaining],
            ], 422);
        }

        // ─── OTP Verified: Complete The Login ───────────────────────────────

        $member = Member::find($otp->member_id);

        if (!$member) {
            return response()->json([
                'success' => false,
                'message' => 'This verification session is invalid or has expired. Please log in again.',
            ], 422);
        }

        return $this->completeLogin($member, $request);
    }

    /**
     * Resend Login OTP
     * POST /api/member/auth/resend-otp
     */
    public function resendOtp(Request $request, MemberOtpService $otpService)
    {
        $validator = Validator::make($request->all(), [
            'reference' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $otp = $otpService->findActiveByReference($request->reference, MemberLoginOtp::PURPOSE_LOGIN);

        if (!$otp) {
            return response()->json([
                'success' => false,
                'message' => 'This verification session is invalid or has expired. Please log in again.',
                'data' => ['status' => 'invalid_session'],
            ], 422);
        }

        // ✅ Rate limit resends: max 3 per 10 minutes for this session
        $rateLimitKey = 'member-otp-resend:' . $otp->reference;

        if (RateLimiter::tooManyAttempts($rateLimitKey, 3)) {
            $seconds = RateLimiter::availableIn($rateLimitKey);

            return response()->json([
                'success' => false,
                'message' => "Please wait {$seconds} seconds before requesting another code.",
                'data' => ['retry_after_seconds' => $seconds],
            ], 429);
        }

        RateLimiter::hit($rateLimitKey, 600); // 10 minutes

        $otpService->resend($otp, $request);

        return response()->json([
            'success' => true,
            'message' => 'A new verification code has been sent to your email.',
            'data' => [
                'reference' => $otp->reference,
                'expires_in_seconds' => MemberOtpService::EXPIRY_MINUTES * 60,
            ],
        ]);
    }

    /**
     * Shared tail-end of the login flow: membership-status evaluation,
     * last-login update, Sanctum token issuance, and history logging.
     * Only reached after password + OTP have both been verified.
     */
    private function completeLogin(Member $member, Request $request)
    {
        // ─── Check Membership Status (Core PHP Logic) ──────────────────────

        $membershipStatus = $member->member_membershipstatus;
        $needsPaymentRedirect = false;
        $redirectTo = null;
        $redirectMessage = null;
        $redirectType = null;

        // Case 1: New member (status = -1) - needs to pay registration fee
        if ($membershipStatus == -1) {
            $needsPaymentRedirect = true;
            $redirectTo = '/payment/proceed';
            $redirectType = 'new_registration';
            $redirectMessage = 'Please complete your membership payment to activate your account.';
        }
        // Case 2: Expired membership (status = 0) - needs to renew
        else if ($membershipStatus == 0) {
            $needsPaymentRedirect = true;
            $redirectTo = '/payment/renew';
            $redirectType = 'renewal';
            $redirectMessage = 'Your membership has expired. Please renew to continue.';
        }
        // Case 3: Active membership (status = 1) - check if expiry date passed
        else if ($membershipStatus == 1) {
            // Check if expiry date has passed (for regular members)
            if ($member->member_type != 100 && $member->member_expiredate && now()->greaterThan($member->member_expiredate)) {
                // Auto-update status to expired
                $member->update([
                    'member_membershipstatus' => 0
                ]);

                $needsPaymentRedirect = true;
                $redirectTo = '/payment/renew';
                $redirectType = 'renewal';
                $redirectMessage = 'Your membership has expired. Please renew to continue.';
            }
        }

        // ─── Update Last Login ──────────────────────────────────────────────

        $member->update([
            'member_lastlogin' => now()->format('Y-m-d H:i:s')
        ]);

        // ─── Create Token ────────────────────────────────────────────────────

        $token = $member->createToken('member_token', ['*'])->plainTextToken;

        // ─── Log Login ──────────────────────────────────────────────────────

        MemberLog::create([
            'member_id' => $member->member_id,
            'memberlog_accesskey' => $member->member_accesskey,
            'memberlog_date' => now()->format('Y-m-d'),
            'memberlog_action' => MemberLog::ACTION_LOGIN,
            'memberlog_ip' => $request->ip(),
            'memberlog_location' => $request->userAgent(),
            'memberlog_actionnote' => 'Login successful' . ($needsPaymentRedirect ? ' - Redirecting to payment' : ''),
        ]);

        $this->logLoginHistory($member->member_id, $request, MemberLoginHistory::STATUS_SUCCESS);

        // ─── Load Relationships ─────────────────────────────────────────────

        $member->load('detail');

        // ─── Response with Redirect Info ────────────────────────────────────

        $responseData = [
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => $this->formatUserData($member),
            'detail' => $member->detail ? $member->detail->full_detail : null,
            'roles' => $member->getRoleNames(),
            'permissions' => $member->getAllPermissions()->pluck('name'),
            'membership' => [
                'status' => $member->membership_status_label,
                'status_code' => $member->member_membershipstatus,
                'type' => $member->membership_type_label,
                'type_code' => $member->member_type,
                'is_valid' => $member->is_membership_valid,
                'expiry_date' => $member->member_expiredate?->format('Y-m-d'),
                'registration_paid' => (bool) $member->member_registrationpaid,
                'payment_complete' => (bool) $member->member_paymentcomplete,
            ],
        ];

        // Add redirect info if needed
        if ($needsPaymentRedirect) {
            $responseData['redirect'] = [
                'needed' => true,
                'to' => $redirectTo,
                'type' => $redirectType,
                'message' => $redirectMessage,
            ];
            $responseData['message'] = $redirectMessage;
        } else {
            $responseData['redirect'] = [
                'needed' => false,
                'to' => '/dashboard',
            ];
            $responseData['message'] = 'Login successful';
        }

        return response()->json([
            'success' => true,
            'message' => $responseData['message'],
            'data' => $responseData
        ]);
    }

    /**
     * Best-effort audit log entry. Never let logging failures break login.
     */
    private function logLoginHistory(?int $memberId, Request $request, string $status, ?string $failureReason = null): void
    {
        try {
            MemberLoginHistory::create([
                'member_id' => $memberId,
                'login_time' => $status === MemberLoginHistory::STATUS_SUCCESS ? now() : null,
                'ip_address' => $request->ip(),
                'user_agent' => substr((string) $request->userAgent(), 0, 255),
                'status' => $status,
                'failure_reason' => $failureReason,
            ]);
        } catch (\Exception $e) {
            report($e);
        }
    }

    private function maskEmail(string $email): string
    {
        [$local, $domain] = array_pad(explode('@', $email, 2), 2, '');

        if (strlen($local) <= 2) {
            $maskedLocal = str_repeat('*', strlen($local));
        } else {
            $maskedLocal = substr($local, 0, 2) . str_repeat('*', max(1, strlen($local) - 2));
        }

        return $maskedLocal . '@' . $domain;
    }

    /**
     * Member Logout
     * POST /api/v1/member/auth/logout
     */
    public function logout(Request $request)
    {
        $member = $request->user();
        
        if ($member) {
            $member->logActivity(
                MemberLog::ACTION_LOGIN,
                $request->ip(),
                'Logout successful'
            );
        }

        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Logged out successfully'
        ]);
    }

    /**
     * Get Current Member Profile
     * GET /api/v1/member/auth/me
     */
    public function me(Request $request)
    {
        $member = $request->user();
        $member->load('detail', 'publications');

        // Check if redirect is needed
        $needsPaymentRedirect = false;
        $redirectTo = null;
        $redirectMessage = null;

        if ($member->member_membershipstatus == -1) {
            $needsPaymentRedirect = true;
            $redirectTo = '/payment/proceed';
            $redirectMessage = 'Please complete your membership payment.';
        } else if ($member->member_membershipstatus == 0) {
            $needsPaymentRedirect = true;
            $redirectTo = '/payment/renew';
            $redirectMessage = 'Your membership has expired. Please renew.';
        }

        return response()->json([
            'success' => true,
            'data' => [
                'user' => $this->formatUserData($member),
                'detail' => $member->detail ? $member->detail->full_detail : null,
                'publications' => $member->publications->map(function ($pub) {
                    return [
                        'id' => $pub->memberpublication_id,
                        'file' => $pub->memberpublication_file,
                        'file_url' => $pub->file_url,
                        'file_name' => $pub->file_name,
                        'date_added' => $pub->memberpublication_dateadded?->format('Y-m-d'),
                    ];
                }),
                'roles' => $member->getRoleNames(),
                'permissions' => $member->getAllPermissions()->pluck('name'),
                'membership' => [
                    'status' => $member->membership_status_label,
                    'status_code' => $member->member_membershipstatus,
                    'type' => $member->membership_type_label,
                    'type_code' => $member->member_type,
                    'is_valid' => $member->is_membership_valid,
                    'expiry_date' => $member->member_expiredate?->format('Y-m-d'),
                    'registration_paid' => (bool) $member->member_registrationpaid,
                    'payment_complete' => (bool) $member->member_paymentcomplete,
                ],
                'redirect' => $needsPaymentRedirect ? [
                    'needed' => true,
                    'to' => $redirectTo,
                    'message' => $redirectMessage,
                ] : [
                    'needed' => false,
                    'to' => '/dashboard',
                ],
            ]
        ]);
    }

    /**
     * Change Password
     * POST /api/member/auth/change-password
     */
    public function changePassword(Request $request)
    {
        // ✅ Strong password policy: min 8 chars, upper, lower, number, special char.
        $passwordPolicyMessage = 'Password must be at least 8 characters long and include '
            . 'uppercase and lowercase letters, a number, and a special character.';

        $validator = Validator::make($request->all(), [
            'current_password' => 'required|string',
            'new_password' => [
                'required',
                'string',
                'min:8',
                'confirmed',
                'regex:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/',
            ],
        ], [
            'new_password.min' => $passwordPolicyMessage,
            'new_password.regex' => $passwordPolicyMessage,
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->has('new_password')
                    ? $passwordPolicyMessage
                    : 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        // ✅ Get authenticated member
        $member = $request->user();
        
        // ✅ Check if member exists
        if (!$member) {
            return response()->json([
                'success' => false,
                'message' => 'User not authenticated'
            ], 401);
        }

        // ✅ Check current password (MD5 compatibility)
        if (md5($request->current_password) !== $member->member_password) {
            return response()->json([
                'success' => false,
                'message' => 'Current password is incorrect'
            ], 422);
        }

        // ✅ Check if new password is same as current
        if (md5($request->new_password) === $member->member_password) {
            return response()->json([
                'success' => false,
                'message' => 'New password must be different from current password'
            ], 422);
        }

        try {
            // Update password with MD5 (compatible with existing system)
            $member->update([
                'member_password' => md5($request->new_password),
                'member_forcedpasswordchange' => 0,
            ]);

            // Log password change
            $member->logActivity(
                MemberLog::ACTION_LOGIN,
                $request->ip(),
                'Password changed successfully'
            );

            return response()->json([
                'success' => true,
                'message' => 'Password changed successfully'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to change password: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update Member Profile
     * PUT /api/v1/member/auth/profile
     */
    public function updateProfile(Request $request)
    {
        $member = $request->user();

        $validator = Validator::make($request->all(), [
            'member_name' => 'sometimes|string|max:100',
            'member_mobile' => 'sometimes|string|max:18',
            'member_gender' => 'sometimes|in:Male,Female,Other',
            'member_dob' => 'sometimes|date|before:today',
            'member_bloodgroup' => 'sometimes|string|max:15',
            'memberdetail_fathername' => 'sometimes|string|max:50',
            'memberdetail_mothername' => 'sometimes|string|max:50',
            'memberdetail_emergencymobile' => 'nullable|string|max:18',
            'memberdetail_maritalstatus' => 'sometimes|in:Married,Widowed,Separated,Single',
            'memberdetail_highetsdegree' => 'sometimes|in:BSC,MSC',
            'memberdetail_ms_completed' => 'sometimes|boolean',
            'memberdetail_phd_completed' => 'sometimes|boolean',
            'memberdetail_profession' => 'sometimes|string|max:18',
            'memberdetail_professionval1' => 'nullable|string',
            'memberdetail_professionval2' => 'nullable|string',
            'memberdetail_professionval3' => 'nullable|string',
            'memberdetail_current_city' => 'nullable|string|max:100',
            'memberdetail_current_country' => 'nullable|string|max:100',
            'memberdetail_latitude' => 'nullable|numeric|between:-90,90',
            'memberdetail_longitude' => 'nullable|numeric|between:-180,180',
            'memberdetail_fb' => 'nullable|url|max:255',
            'memberdetail_ln' => 'nullable|url|max:255',
            'memberdetail_tw' => 'nullable|url|max:255',
            'current_password' => 'sometimes|required_with:new_password|string',
            'new_password' => 'sometimes|string|min:8|confirmed',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            DB::beginTransaction();

            // Update member fields
            $memberData = [];
            if ($request->has('member_name')) {
                $memberData['member_name'] = $request->member_name;
            }
            if ($request->has('member_mobile')) {
                $memberData['member_mobile'] = $request->member_mobile;
            }
            if ($request->has('member_gender')) {
                $memberData['member_gender'] = $request->member_gender;
            }
            if ($request->has('member_dob')) {
                $memberData['member_dob'] = $request->member_dob;
            }
            if ($request->has('member_bloodgroup')) {
                $memberData['member_bloodgroup'] = $request->member_bloodgroup;
            }

            if (!empty($memberData)) {
                $member->update($memberData);
            }

            // Update password if provided
            if ($request->has('new_password')) {
                if (!Hash::check($request->current_password, $member->member_password)) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Current password is incorrect'
                    ], 422);
                }
                $member->update([
                    'member_password' => Hash::make($request->new_password),
                    'member_forcedpasswordchange' => 0
                ]);
            }

            // Update member detail
            $detailData = [];
            if ($request->has('memberdetail_fathername')) {
                $detailData['memberdetail_fathername'] = $request->memberdetail_fathername;
            }
            if ($request->has('memberdetail_mothername')) {
                $detailData['memberdetail_mothername'] = $request->memberdetail_mothername;
            }
            if ($request->has('memberdetail_emergencymobile')) {
                $detailData['memberdetail_emergencymobile'] = $request->memberdetail_emergencymobile;
            }
            if ($request->has('memberdetail_maritalstatus')) {
                $detailData['memberdetail_maritalstatus'] = $request->memberdetail_maritalstatus;
            }
            if ($request->has('memberdetail_highetsdegree')) {
                $detailData['memberdetail_highetsdegree'] = $request->memberdetail_highetsdegree;
            }
            if ($request->has('memberdetail_ms_completed')) {
                $detailData['memberdetail_ms_completed'] = $request->boolean('memberdetail_ms_completed');
            }
            if ($request->has('memberdetail_phd_completed')) {
                $detailData['memberdetail_phd_completed'] = $request->boolean('memberdetail_phd_completed');
            }
            if ($request->has('memberdetail_current_city')) {
                $detailData['memberdetail_current_city'] = $request->memberdetail_current_city;
            }
            if ($request->has('memberdetail_current_country')) {
                $detailData['memberdetail_current_country'] = $request->memberdetail_current_country;
            }
            if ($request->has('memberdetail_latitude')) {
                $detailData['memberdetail_latitude'] = $request->memberdetail_latitude;
            }
            if ($request->has('memberdetail_longitude')) {
                $detailData['memberdetail_longitude'] = $request->memberdetail_longitude;
            }
            if ($request->has('memberdetail_profession')) {
                $detailData['memberdetail_profession'] = $request->memberdetail_profession;
            }
            if ($request->has('memberdetail_professionval1')) {
                $detailData['memberdetail_professionval1'] = $request->memberdetail_professionval1;
            }
            if ($request->has('memberdetail_professionval2')) {
                $detailData['memberdetail_professionval2'] = $request->memberdetail_professionval2;
            }
            if ($request->has('memberdetail_professionval3')) {
                $detailData['memberdetail_professionval3'] = $request->memberdetail_professionval3;
            }
            if ($request->has('memberdetail_fb')) {
                $detailData['memberdetail_fb'] = $request->memberdetail_fb;
            }
            if ($request->has('memberdetail_ln')) {
                $detailData['memberdetail_ln'] = $request->memberdetail_ln;
            }
            if ($request->has('memberdetail_tw')) {
                $detailData['memberdetail_tw'] = $request->memberdetail_tw;
            }

            if (!empty($detailData)) {
                $member->detail()->updateOrCreate(
                    ['member_id' => $member->member_id],
                    $detailData
                );
            }

            // Log profile update
            $member->logActivity(
                MemberLog::ACTION_REGISTER,
                $request->ip(),
                'Profile updated'
            );

            DB::commit();

            $member->load('detail');

            return response()->json([
                'success' => true,
                'message' => 'Profile updated successfully',
                'data' => [
                    'user' => $this->formatUserData($member),
                    'detail' => $member->detail ? $member->detail->full_detail : null,
                ]
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            
            return response()->json([
                'success' => false,
                'message' => 'Profile update failed: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Upload Profile Photo
     * POST /api/v1/member/auth/upload-photo
     */
    public function uploadPhoto(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'photo' => 'required|image|mimes:jpeg,png,jpg|max:2048', // 2MB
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
            // ─── Delete old photos ──────────────────────────────────────────────
            if ($member->member_profilepic) {
                $this->deleteProfilePhoto($member->member_profilepic);
            }
            if ($member->member_profilepic_thm) {
                $this->deleteProfilePhoto($member->member_profilepic_thm);
            }

            // ─── Generate custom filename (matching existing pattern) ──────────
            $file = $request->file('photo');
            $extension = $file->getClientOriginalExtension();
            
            // Generate unique ID like: 15_profile_img_649699f901d10_649699f901d17.jpg
            $uniqueId = uniqid();
            $filename = $member->member_id . '_profile_img_' . $uniqueId . '_' . $uniqueId . '.' . $extension;
            
            // Store in profile directory (matches your existing structure)
            $path = $file->storeAs('profile', $filename, 'public');
            
            // Generate thumbnail filename (optional)
            $thumbFilename = $member->member_id . '_profile_img_thm_' . $uniqueId . '_' . $uniqueId . '.' . $extension;
            $thumbPath = $file->storeAs('profile/thumbs', $thumbFilename, 'public');

            // ─── Update member record ───────────────────────────────────────────
            $member->update([
                'member_profilepic' => $filename,  // Store only filename, not full path
                'member_profilepic_thm' => $thumbFilename,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Photo uploaded successfully',
                'data' => [
                    'profile_pic' => asset('storage/profile/' . $filename),
                    'profile_pic_thumb' => asset('storage/profile/thumbs/' . $thumbFilename),
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Photo upload failed: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Delete profile photo from storage
     */
    private function deleteProfilePhoto($filename)
    {
        if (!$filename) {
            return;
        }
        
        // Check in profile directory
        $paths = [
            'profile/' . $filename,
            'profile/thumbs/' . $filename,
        ];
        
        foreach ($paths as $path) {
            if (Storage::disk('public')->exists($path)) {
                Storage::disk('public')->delete($path);
            }
        }
    }

    /**
     * Forgot Password - Send secure reset link via email
     * POST /api/v1/member/auth/forgot-password
     *
     * Note: always returns a generic success message, whether or not the
     * email exists in the system, to prevent user enumeration.
     */
    public function forgotPassword(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email|max:50',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $email = strtolower(trim($request->email));

        // ✅ Rate limit by email + IP: max 3 requests per 15 minutes
        $rateLimitKey = 'member-forgot-password:' . $email . '|' . $request->ip();

        if (RateLimiter::tooManyAttempts($rateLimitKey, 3)) {
            $seconds = RateLimiter::availableIn($rateLimitKey);

            return response()->json([
                'success' => false,
                'message' => "Too many reset attempts. Please try again in {$seconds} seconds.",
            ], 429);
        }

        RateLimiter::hit($rateLimitKey, 900); // 15 minutes

        $member = Member::where('member_email', $email)->first();

        // ✅ Only generate/send a token if the member actually exists,
        // but respond identically either way (prevents enumeration).
        if ($member) {
            $token = Str::random(64);

            // Replace any previous pending reset for this email
            MemberPasswordReset::where('email', $email)->delete();

            MemberPasswordReset::create([
                'email' => $email,
                'token' => Hash::make($token),
                'created_at' => now(),
            ]);

            $resetUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/')
                . '/member/reset-password?token=' . $token . '&email=' . urlencode($email);

            try {
                Mail::to($member->member_email)->send(
                    new MemberPasswordResetMail($member->member_name, $resetUrl)
                );
            } catch (\Exception $e) {
                // Log the failure but still return a generic response so we
                // don't reveal whether the email exists via error behaviour.
                report($e);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'If an account exists for this email, a password reset link has been sent.',
        ]);
    }

    /**
     * Verify Reset Token - used by the Reset Password page on load
     * POST /api/v1/member/auth/verify-reset-token
     */
    public function verifyResetToken(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'token' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'valid' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $reset = $this->findValidResetRecord($request->email, $request->token);

        if (!$reset) {
            return response()->json([
                'success' => true,
                'valid' => false,
                'message' => 'This password reset link is invalid or has expired.',
            ]);
        }

        return response()->json([
            'success' => true,
            'valid' => true,
            'message' => 'Token is valid.',
        ]);
    }

    /**
     * Reset Password - validate token and update the member's password
     * POST /api/v1/member/auth/reset-password
     */
    public function resetPassword(Request $request)
    {
        // ✅ Strong password policy: min 8 chars, upper, lower, number, special char.
        $passwordPolicyMessage = 'Password must be at least 8 characters long and include '
            . 'uppercase and lowercase letters, a number, and a special character.';

        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'token' => 'required|string',
            'password' => [
                'required',
                'string',
                'min:8',
                'confirmed',
                'regex:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/',
            ],
        ], [
            'password.min' => $passwordPolicyMessage,
            'password.regex' => $passwordPolicyMessage,
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->has('password')
                    ? $passwordPolicyMessage
                    : 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $email = strtolower(trim($request->email));

        $reset = $this->findValidResetRecord($email, $request->token);

        if (!$reset) {
            return response()->json([
                'success' => false,
                'message' => 'This password reset link is invalid or has expired. Please request a new one.',
            ], 422);
        }

        $member = Member::where('member_email', $email)->first();

        if (!$member) {
            // Shouldn't normally happen since the token was tied to this
            // email, but guard against a deleted account just in case.
            $reset->delete();

            return response()->json([
                'success' => false,
                'message' => 'This password reset link is invalid or has expired. Please request a new one.',
            ], 422);
        }

        // ✅ Update password (MD5 - kept consistent with existing login/auth)
        $member->update([
            'member_password' => md5($request->password),
            'member_forcedpasswordchange' => 0,
        ]);

        // ✅ Invalidate the token so it can't be reused
        $reset->delete();

        $member->logActivity(
            MemberLog::ACTION_LOGIN,
            $request->ip(),
            'Password reset successfully via email link'
        );

        return response()->json([
            'success' => true,
            'message' => 'Your password has been reset successfully. You can now log in.',
        ]);
    }

    /**
     * Find a non-expired reset record whose hashed token matches the given
     * plain-text token for the given email. Expires after 60 minutes.
     */
    private function findValidResetRecord(string $email, string $token)
    {
        $email = strtolower(trim($email));

        $reset = MemberPasswordReset::where('email', $email)->first();

        if (!$reset) {
            return null;
        }

        if (now()->diffInMinutes($reset->created_at) > 60) {
            $reset->delete(); // expired - clean up
            return null;
        }

        if (!Hash::check($token, $reset->token)) {
            return null;
        }

        return $reset;
    }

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
            // ✅ Include profile picture
            'profile_pic' => $this->getProfilePhotoUrl($member->member_profilepic),
            'profile_pic_thumb' => $this->getProfilePhotoUrl($member->member_profilepic_thm, true),
            'is_active' => $member->is_active,
            'member_activestatus' => $member->member_activestatus,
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
            'ms_completed' => (bool) $member->detail->memberdetail_ms_completed,
            'phd_completed' => (bool) $member->detail->memberdetail_phd_completed,
            'profession' => $member->detail->memberdetail_profession,
            // ✅ Use direct field names, not the accessor (if it's causing issues)
            'profession_details' => [
                'detail_1' => $member->detail->memberdetail_professionval1,
                'detail_2' => $member->detail->memberdetail_professionval2,
                'detail_3' => $member->detail->memberdetail_professionval3,
            ],
            'current_location' => [
                'city' => $member->detail->memberdetail_current_city,
                'country' => $member->detail->memberdetail_current_country,
                'latitude' => $member->detail->memberdetail_latitude,
                'longitude' => $member->detail->memberdetail_longitude,
            ],
            'social_links' => [
                'facebook' => $member->detail->memberdetail_fb,
                'linkedin' => $member->detail->memberdetail_ln,
                'twitter' => $member->detail->memberdetail_tw,
            ],
        ] : null,
        ];
    }

    private function getProfilePhotoUrl($filename, $isThumb = false)
    {
        if (!$filename) {
            return null;
        }
        
        $path = $isThumb ? 'profile/thumbs/' . $filename : 'profile/' . $filename;
        
        if (Storage::disk('public')->exists($path)) {
            // ✅ Return full URL instead of relative path
            return asset('storage/' . $path);
        }
        
        return null;
    }

    /**
     * ✅ Validate password - MD5 only (compatible with existing database)
     */
    private function validatePassword($plainPassword, $member)
    {
        // MD5 is 32 characters, matches CHAR(42) column
        return md5($plainPassword) === $member->member_password;
    }
}