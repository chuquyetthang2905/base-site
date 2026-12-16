<?php

declare(strict_types=1);

namespace App\Domains\Auth\Exceptions;

use App\Support\Exceptions\DomainException;
use App\Support\Http\RefreshTokenCookie;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class AuthException extends DomainException
{
    public function __construct(
        string $message,
        int $status,
        private readonly bool $clearsRefreshCookie = false,
    ) {
        parent::__construct($message, $status);
    }

    public static function invalidCredentials(): self
    {
        // Generic on purpose: never reveal whether the email or the password was wrong.
        return new self(__('api.auth.invalid_credentials'), 401);
    }

    public static function accountDeactivated(): self
    {
        return new self(__('api.auth.account_deactivated'), 403);
    }

    public static function missingRefreshToken(): self
    {
        return new self(__('api.auth.missing_refresh_token'), 401);
    }

    public static function invalidRefreshToken(): self
    {
        return new self(__('api.auth.invalid_refresh_token'), 401, clearsRefreshCookie: true);
    }

    public static function expiredRefreshToken(): self
    {
        return new self(__('api.auth.expired_refresh_token'), 401, clearsRefreshCookie: true);
    }

    public static function invalidGoogleToken(): self
    {
        return new self(__('api.auth.invalid_google_token'), 401);
    }

    public static function incompleteGoogleProfile(): self
    {
        return new self(__('api.auth.incomplete_google_profile'), 401);
    }

    public static function googleAccountConflict(): self
    {
        return new self(__('api.auth.google_account_conflict'), 409);
    }

    public function render(Request $request): JsonResponse
    {
        $response = parent::render($request);

        if ($this->clearsRefreshCookie) {
            $response->withCookie(RefreshTokenCookie::forget());
        }

        return $response;
    }
}
