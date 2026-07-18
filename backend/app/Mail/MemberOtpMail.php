<?php
// app/Mail/MemberOtpMail.php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class MemberOtpMail extends Mailable
{
    use Queueable, SerializesModels;

    public string $memberName;
    public string $otpCode;
    public int $expiresInMinutes;

    public function __construct(string $memberName, string $otpCode, int $expiresInMinutes = 3)
    {
        $this->memberName = $memberName;
        $this->otpCode = $otpCode;
        $this->expiresInMinutes = $expiresInMinutes;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Your KUBAA Login Verification Code',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.member-otp',
            with: [
                'memberName' => $this->memberName,
                'otpCode' => $this->otpCode,
                'expiresInMinutes' => $this->expiresInMinutes,
            ],
        );
    }
}