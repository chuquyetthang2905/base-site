<?php

declare(strict_types=1);

namespace App\Domains\Auth\Repositories;

use App\Domains\Auth\Models\RefreshToken;

interface RefreshTokenRepositoryInterface
{
    /** Loads the owner and locks the row. Call inside a transaction. */
    public function findByHashWithUserForUpdate(string $hashedToken): ?RefreshToken;

    /** Revoke a single active token by its hash (logout). */
    public function revokeByHash(string $hashedToken): int;

    /** Revoke every active session of a user (token reuse). */
    public function revokeAllForUser(int $userId): int;
}
