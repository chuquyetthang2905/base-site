<?php

declare(strict_types=1);

namespace App\Support\Http;

use App\Domains\Auth\Models\RefreshToken;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Cookie;

/**
 * HttpOnly refresh-token cookie: JS cannot read it (XSS), SameSite=Strict (CSRF),
 * path-scoped so it is only sent to the auth endpoints.
 */
final class RefreshTokenCookie
{
    public const string NAME = 'refresh_token';

    private const string PATH = '/api/v1/auth';

    private const int MINUTES_PER_DAY = 1440;

    /** A negative lifetime tells the browser to delete the cookie. */
    private const int EXPIRED_MINUTES = -1;

    public static function make(string $rawToken): Cookie
    {
        $lifetimeMinutes = RefreshToken::lifetimeDays() * self::MINUTES_PER_DAY;

        return self::build($rawToken, $lifetimeMinutes);
    }

    public static function forget(): Cookie
    {
        return self::build('', self::EXPIRED_MINUTES);
    }

    public static function readFrom(Request $request): ?string
    {
        $value = $request->cookie(self::NAME);

        if (! is_string($value) || $value === '') {
            return null;
        }

        return $value;
    }

    private static function build(string $value, int $minutes): Cookie
    {
        return cookie(
            name: self::NAME,
            value: $value,
            minutes: $minutes,
            path: self::PATH,
            secure: app()->isProduction(),
            httpOnly: true,
            sameSite: 'Strict',
        );
    }
}
