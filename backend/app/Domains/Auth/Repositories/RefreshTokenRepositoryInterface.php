<?php

declare(strict_types=1);

namespace App\Domains\Auth\Repositories;

use App\Domains\Auth\Models\RefreshToken;

interface RefreshTokenRepositoryInterface
{
    public function findByHash(string $hashedToken): ?RefreshToken;

    /** Revoke a single active token by its hash (logout). */
    public function revokeByHash(string $hashedToken): int;
}
