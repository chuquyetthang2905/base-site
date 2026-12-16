<?php

declare(strict_types=1);

namespace App\Domains\Auth\Integrations;

use App\Domains\Auth\DTOs\GoogleProfileDTO;
use App\Domains\Auth\Exceptions\AuthException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/** Adapter for Google: verifies an ID token and returns the profile. */
final class GoogleIdTokenVerifier
{
    private const string TOKENINFO_URL = 'https://oauth2.googleapis.com/tokeninfo';

    private const int REQUEST_TIMEOUT_SECONDS = 10;

    public function verify(string $credential): GoogleProfileDTO
    {
        $payload = $this->fetchTokenPayload($credential);

        $this->assertValidAudience($payload);

        return $this->extractProfile($payload);
    }

    /** @return array<string, mixed> */
    private function fetchTokenPayload(string $credential): array
    {
        $response = Http::timeout(self::REQUEST_TIMEOUT_SECONDS)
            ->get(self::TOKENINFO_URL, ['id_token' => $credential]);

        $payload = $response->json();

        if ($response->failed() || ! is_array($payload)) {
            throw AuthException::invalidGoogleToken();
        }

        return $payload;
    }

    /**
     * 'aud' must be our client id, otherwise the token was issued for another app.
     * An unconfigured client id must reject everything, not match a missing 'aud'.
     *
     * @param  array<string, mixed>  $payload
     */
    private function assertValidAudience(array $payload): void
    {
        $clientId = config('services.google.client_id');

        if (! is_string($clientId) || $clientId === '') {
            throw AuthException::invalidGoogleToken();
        }

        if (($payload['aud'] ?? null) !== $clientId) {
            throw AuthException::invalidGoogleToken();
        }
    }

    /** @param array<string, mixed> $payload */
    private function extractProfile(array $payload): GoogleProfileDTO
    {
        $googleId = (string) ($payload['sub'] ?? '');
        $email = Str::lower((string) ($payload['email'] ?? ''));
        $isEmailVerified = filter_var($payload['email_verified'] ?? false, FILTER_VALIDATE_BOOLEAN);

        if ($googleId === '' || $email === '' || ! $isEmailVerified) {
            throw AuthException::incompleteGoogleProfile();
        }

        return new GoogleProfileDTO(
            googleId: $googleId,
            email: $email,
            name: (string) ($payload['name'] ?? $email),
        );
    }
}
