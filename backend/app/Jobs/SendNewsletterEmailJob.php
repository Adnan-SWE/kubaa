<?php
// app/Jobs/SendNewsletterEmailJob.php

namespace App\Jobs;

use App\Mail\NewsletterMail;
use App\Models\Newsletter;
use App\Models\NewsletterEmailLog;
use Illuminate\Bus\Batchable;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class SendNewsletterEmailJob implements ShouldQueue
{
    use Batchable, Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public array $backoff = [30, 120, 300];

    public function __construct(
        public int $newsletterId,
        public int $logId,
        public string $recipientEmail,
        public string $recipientName,
        public string $emailSubject,
        public ?string $customMessage,
    ) {}

    public function handle(): void
    {
        // A cancelled batch (e.g. duplicate-send guard) should stop dispatching
        // further mail immediately.
        if ($this->batch()?->cancelled()) {
            return;
        }

        $newsletter = Newsletter::find($this->newsletterId);
        $log = NewsletterEmailLog::find($this->logId);

        if (! $newsletter || ! $log) {
            return; // Newsletter or log row deleted mid-flight — nothing to do.
        }

        Mail::to($this->recipientEmail)->send(new NewsletterMail(
            newsletter: $newsletter,
            recipientName: $this->recipientName,
            emailSubject: $this->emailSubject,
            customMessage: $this->customMessage,
        ));

        $log->update([
            'status'  => 'sent',
            'sent_at' => now(),
        ]);
    }

    public function failed(Throwable $exception): void
    {
        Log::warning('Newsletter email failed', [
            'newsletter_id' => $this->newsletterId,
            'log_id'        => $this->logId,
            'recipient'     => $this->recipientEmail,
            'error'         => $exception->getMessage(),
        ]);

        NewsletterEmailLog::where('id', $this->logId)->update([
            'status'        => 'failed',
            'error_message' => substr($exception->getMessage(), 0, 1000),
        ]);
    }
}