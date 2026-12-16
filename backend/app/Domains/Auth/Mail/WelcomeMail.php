<?php

declare(strict_types=1);

namespace App\Domains\Auth\Mail;

use App\Domains\Auth\Models\User;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

final class WelcomeMail extends Mailable
{
    public function __construct(
        public readonly User $user,
    ) {}

    public function envelope(): Envelope
    {
        $appName = (string) config('app.name');

        return new Envelope(subject: 'Welcome to '.$appName);
    }

    public function content(): Content
    {
        $escapedUserName = e($this->user->name);
        $escapedAppName = e((string) config('app.name'));

        return new Content(
            htmlString: "<p>Hi {$escapedUserName},</p><p>Your account on {$escapedAppName} has been created successfully.</p>",
        );
    }
}
