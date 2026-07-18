<?php

namespace App\Console\Commands;

use App\Services\MemberOtpService;
use Illuminate\Console\Command;

class CleanupExpiredOtps extends Command
{
    protected $signature = 'member:cleanup-otps';

    protected $description = 'Delete expired/unverified member login OTPs and old verified OTPs (does not touch member_login_history)';

    public function handle(MemberOtpService $otpService): int
    {
        $deleted = $otpService->cleanupExpired();

        $this->info("Cleaned up {$deleted} OTP record(s).");

        return self::SUCCESS;
    }
}