<?php

declare(strict_types=1);

namespace App\Domains\Auth\Actions;

use App\Domains\Auth\DTOs\AuthSessionDTO;
use App\Domains\Auth\Models\RefreshToken;
use App\Domains\Auth\Models\User;
use PHPOpenSourceSaver\JWTAuth\Facades\JWTAuth;

/** Opens a session: short-lived JWT + rotating refresh token. */
final readonly class IssueAuthSessionAction
{
    private const int REFRESH_TOKEN_BYTES = 64;

    public function execute(User $user): AuthSessionDTO
    {
        $rawToken = bin2hex(random_bytes(self::REFRESH_TOKEN_BYTES));

        RefreshToken::query()->create([
            'user_id' => $user->id,
            'token' => RefreshToken::hash($rawToken),
            'expires_at' => now()->addDays(RefreshToken::lifetimeDays()),
        ]);

        $accessToken = JWTAuth::fromUser($user);

        return new AuthSessionDTO(
            accessToken: $accessToken,
            refreshToken: $rawToken,
            user: $user,
        );
    }
}
