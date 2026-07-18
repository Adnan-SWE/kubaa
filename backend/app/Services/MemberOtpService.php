<?php

namespace App\Services;

use App\Mail\MemberOtpMail;
use App\Models\Member;
use App\Models\MemberLoginOtp;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class MemberOtpService
{
    /** OTP validity, in minutes. Fixed at exactly 3 minutes per spec. */
    public const EXPIRY_MINUTES = 3;

    /** Max failed verification attempts before the OTP is invalidated. */
    public const MAX_ATTEMPTS = 5;

    /**
     * Generate a new OTP for the given member/purpose, invalidate any
     * previous active OTPs for that member+purpose, persist the hashed
     * code, and email the plain code to the member.
     *
     * Returns the opaque "reference" the frontend should use for
     * subsequent verify/resend calls (never the member_id).
     */
    public function generate(Member $member, string $purpose, Request $request): string
    {
        // ✅ Invalidate all previous active (unverified) OTPs for this member+purpose
        MemberLoginOtp::where('member_id', $member->member_id)
            ->forPurpose($purpose)
            ->active()
            ->delete();

        $plainOtp = $this->generateSecureCode();
        $reference = Str::random(48);

        $otp = MemberLoginOtp::create([
            'member_id' => $member->member_id,
            'email' => $member->member_email,
            'otp_code' => Hash::make($plainOtp),
            'purpose' => $purpose,
            'reference' => $reference,
            'expires_at' => now()->addMinutes(self::EXPIRY_MINUTES),
            'attempts' => 0,
            'max_attempts' => self::MAX_ATTEMPTS,
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 255),
        ]);

        $this->sendMail($member, $plainOtp);

        return $otp->reference;
    }

    /**
     * Find the active OTP record for a reference + purpose, or null.
     */
    public function findActiveByReference(string $reference, string $purpose): ?MemberLoginOtp
    {
        return MemberLoginOtp::where('reference', $reference)
            ->forPurpose($purpose)
            ->active()
            ->first();
    }

    /**
     * Verify a plain-text OTP against the stored hash for a given record.
     *
     * Returns one of: 'success', 'expired', 'max_attempts', 'invalid'.
     * On 'invalid' the attempt counter is incremented and saved.
     */
    public function verify(MemberLoginOtp $otp, string $plainOtp): string
    {
        if ($otp->isExpired()) {
            return 'expired';
        }

        if ($otp->hasExceededAttempts()) {
            return 'max_attempts';
        }

        if (!Hash::check($plainOtp, $otp->otp_code)) {
            $otp->increment('attempts');

            if ($otp->attempts >= $otp->max_attempts) {
                return 'max_attempts';
            }

            return 'invalid';
        }

        $otp->update(['verified_at' => now()]);

        return 'success';
    }

    /**
     * Resend: reuse the same reference, roll a brand new code, reset the
     * expiry window and attempt counter. Keeps a single active row per
     * member+purpose (old code is worthless the moment this runs).
     */
    public function resend(MemberLoginOtp $otp, Request $request): void
    {
        $plainOtp = $this->generateSecureCode();

        $otp->update([
            'otp_code' => Hash::make($plainOtp),
            'expires_at' => now()->addMinutes(self::EXPIRY_MINUTES),
            'attempts' => 0,
            'verified_at' => null,
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 255),
        ]);

        $member = $otp->member;

        if ($member) {
            $this->sendMail($member, $plainOtp);
        }
    }

    /**
     * Remove expired/verified OTP records past their retention window.
     * Called from the scheduled cleanup command.
     */
    public function cleanupExpired(int $retentionDaysForVerified = 7): int
    {
        $deleted = MemberLoginOtp::where('expires_at', '<', now()->subDay())
            ->whereNull('verified_at')
            ->delete();

        $deleted += MemberLoginOtp::whereNotNull('verified_at')
            ->where('verified_at', '<', now()->subDays($retentionDaysForVerified))
            ->delete();

        return $deleted;
    }

    private function generateSecureCode(): string
    {
        // random_int is CSPRNG-backed; zero-padded to always be 6 digits.
        return str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    }

    private function sendMail(Member $member, string $plainOtp): void
    {
        try {
            Mail::to($member->member_email)->send(
                new MemberOtpMail($member->member_name, $plainOtp, self::EXPIRY_MINUTES)
            );
        } catch (\Exception $e) {
            // Don't leak delivery failures to the client response — just log.
            report($e);
        }
    }
}