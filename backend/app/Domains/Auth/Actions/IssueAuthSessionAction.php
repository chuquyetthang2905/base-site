<?php

declare(strict_types=1);

namespace App\Domains\Auth\Actions;

use App\Domains\Auth\DTOs\AuthSessionDTO;
use App\Domains\Auth\Models\RefreshToken;
use App\Domains\Auth\Models\User;
use PHPOpenSourceSaver\JWTAuth\Facades\JWTAuth;

/**
 * Opens a session: short-lived JWT + rotating refresh token.
 */
final readonly class IssueAuthSessionAction
{
    public function execute(User $user): AuthSessionDTO
    {
        $rawToken = bin2hex(random_bytes(64));

        RefreshToken::query()->create([
            'user_id' => $user->id,
            'token' => RefreshToken::hash($rawToken),
            'expires_at' => now()->addDays((int) config('app.refresh_token_ttl_days', 30)),
        ]);

        return new AuthSessionDTO(
            accessToken: JWTAuth::fromUser($user),
            refreshToken: $rawToken,
            user: $user,
        );
    }
}
