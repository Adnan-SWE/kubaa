<?php
// app/Mail/MemberRegistrationAdminMail.php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class MemberRegistrationAdminMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public array $member;

    /**
     * @param array $member Expects: name, student_id, email, batch, degree,
     *                       registration_date, approval_url
     */
    public function __construct(array $member)
    {
        $this->member = $member;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'New Member Registration Pending Approval',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.member-registration-admin',
            with: [
                'member' => $this->member,
            ],
        );
    }
}