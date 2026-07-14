<?php
// app/Mail/EventMail.php

namespace App\Mail;

use App\Models\Event;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class EventMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Event $event,
        public string $recipientName,
        public string $emailSubject,
        public ?string $customMessage = null,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->emailSubject);
    }

    public function content(): Content
    {
        // Public event page lives at `/events/{id}` on the React frontend
        // (see App.jsx, <Route path="events/:id" element={<EventDetails />} />).
        // config('app.frontend_url') defaults to http://localhost:3000 — set
        // FRONTEND_URL in .env when deploying so this points at production.
        $frontendUrl = rtrim(config('app.frontend_url', 'http://localhost:3000'), '/');
        $detailsUrl  = "{$frontendUrl}/events/{$this->event->event_id}";

        return new Content(
            view: 'emails.event',
            with: [
                'event'         => $this->event,
                'recipientName' => $this->recipientName,
                'customMessage' => $this->customMessage,
                'detailsUrl'    => $detailsUrl,
            ],
        );
    }

    /**
     * No PDF attachment — events don't have a downloadable file the way
     * newsletters do.
     *
     * Optional nice-to-have (not built): attach a generated .ics calendar
     * file here. Flagging as a future enhancement rather than building it
     * silently.
     */
    public function attachments(): array
    {
        return [];
    }
}