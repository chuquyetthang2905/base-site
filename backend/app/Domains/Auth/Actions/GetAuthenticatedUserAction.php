<?php

declare(strict_types=1);

namespace App\Domains\Auth\Actions;

use App\Domains\Auth\Exceptions\AuthException;
use App\Domains\Auth\Models\User;

final readonly class GetAuthenticatedUserAction
{
    public function execute(int $userId): User
    {
        return User::query()->find($userId)
            ?? throw AuthException::invalidCredentials();
    }
}
