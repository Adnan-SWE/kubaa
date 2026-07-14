<?php
// app/Mail/MemberBlockedMail.php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class MemberBlockedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public string $memberName;

    public function __construct(string $memberName)
    {
        $this->memberName = $memberName;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Your KUBAA Account Has Been Blocked',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.member-blocked',
            with: [
                'memberName' => $this->memberName,
            ],
        );
    }
}