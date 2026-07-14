<?php
// app/Mail/MemberRegistrationMemberMail.php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class MemberRegistrationMemberMail extends Mailable implements ShouldQueue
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
            subject: 'Registration Received',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.member-registration-member',
            with: [
                'memberName' => $this->memberName,
            ],
        );
    }
}