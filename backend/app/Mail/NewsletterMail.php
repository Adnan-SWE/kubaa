<?php
// app/Mail/NewsletterMail.php

namespace App\Mail;

use App\Models\Newsletter;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class NewsletterMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Newsletter $newsletter,
        public string $recipientName,
        public string $emailSubject,
        public ?string $customMessage = null,
        public bool $attachPdf = true,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->emailSubject);
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.newsletter',
            with: [
                'newsletter'    => $this->newsletter,
                'recipientName' => $this->recipientName,
                'customMessage' => $this->customMessage,
                'downloadUrl'   => $this->newsletter->file_url,
            ],
        );
    }

    public function attachments(): array
    {
        if (! $this->attachPdf || ! $this->newsletter->file) {
            return [];
        }

        $path = public_path('uploads/newsletters/' . $this->newsletter->file);

        if (! file_exists($path)) {
            return [];
        }

        return [
            \Illuminate\Mail\Mailables\Attachment::fromPath($path)
                ->as($this->newsletter->name . '.pdf')
                ->withMime('application/pdf'),
        ];
    }
}