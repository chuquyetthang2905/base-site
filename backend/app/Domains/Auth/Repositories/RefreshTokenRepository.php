<?php

declare(strict_types=1);

namespace App\Domains\Auth\Repositories;

use App\Domains\Auth\Models\RefreshToken;

final class RefreshTokenRepository implements RefreshTokenRepositoryInterface
{
    public function findByHashWithUserForUpdate(string $hashedToken): ?RefreshToken
    {
        return RefreshToken::query()
            ->with('user')
            ->where('token', $hashedToken)
            ->lockForUpdate()
            ->first();
    }

    public function revokeByHash(string $hashedToken): int
    {
        return RefreshToken::query()
            ->where('token', $hashedToken)
            ->whereNull('revoked_at')
            ->update(['revoked_at' => now()]);
    }

    public function revokeAllForUser(int $userId): int
    {
        return RefreshToken::query()
            ->where('user_id', $userId)
            ->whereNull('revoked_at')
            ->update(['revoked_at' => now()]);
    }
}
