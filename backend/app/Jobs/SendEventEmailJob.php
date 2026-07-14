<?php
// app/Jobs/SendEventEmailJob.php

namespace App\Jobs;

use App\Mail\EventMail;
use App\Models\Event;
use App\Models\EventEmailLog;
use Illuminate\Bus\Batchable;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class SendEventEmailJob implements ShouldQueue
{
    use Batchable, Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public array $backoff = [30, 120, 300];

    public function __construct(
        public int $eventId,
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

        $event = Event::find($this->eventId);
        $log = EventEmailLog::find($this->logId);

        if (! $event || ! $log) {
            return; // Event or log row deleted mid-flight — nothing to do.
        }

        Mail::to($this->recipientEmail)->send(new EventMail(
            event: $event,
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
        Log::warning('Event email failed', [
            'event_id' => $this->eventId,
            'log_id'   => $this->logId,
            'recipient' => $this->recipientEmail,
            'error'    => $exception->getMessage(),
        ]);

        EventEmailLog::where('id', $this->logId)->update([
            'status'        => 'failed',
            'error_message' => substr($exception->getMessage(), 0, 1000),
        ]);
    }
}