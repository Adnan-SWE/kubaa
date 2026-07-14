<?php
// app/Mail/MemberApprovedMail.php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class MemberApprovedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public string $memberName;
    public string $loginUrl;

    public function __construct(string $memberName, string $loginUrl)
    {
        $this->memberName = $memberName;
        $this->loginUrl = $loginUrl;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Membership Approved',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.member-approved',
            with: [
                'memberName' => $this->memberName,
                'loginUrl' => $this->loginUrl,
            ],
        );
    }
}