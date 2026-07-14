<?php
// app/Mail/MemberPasswordResetMail.php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class MemberPasswordResetMail extends Mailable
{
    use Queueable, SerializesModels;

    public string $memberName;
    public string $resetUrl;

    public function __construct(string $memberName, string $resetUrl)
    {
        $this->memberName = $memberName;
        $this->resetUrl = $resetUrl;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Reset Your KUBAA Password',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.member-password-reset',
            with: [
                'memberName' => $this->memberName,
                'resetUrl' => $this->resetUrl,
                'expiresInMinutes' => 60,
            ],
        );
    }
}