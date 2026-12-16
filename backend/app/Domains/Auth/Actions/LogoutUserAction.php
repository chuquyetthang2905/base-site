<?php

declare(strict_types=1);

namespace App\Domains\Auth\Actions;

use App\Domains\Auth\DTOs\LogoutDTO;
use App\Domains\Auth\Models\RefreshToken;
use App\Domains\Auth\Repositories\RefreshTokenRepositoryInterface;
use PHPOpenSourceSaver\JWTAuth\Facades\JWTAuth;
use Throwable;

final readonly class LogoutUserAction
{
    public function __construct(
        private RefreshTokenRepositoryInterface $refreshTokens,
    ) {}

    public function execute(LogoutDTO $dto): void
    {
        $this->invalidateCurrentAccessToken();
        $this->revokeRefreshToken($dto->rawRefreshToken);
    }

    private function invalidateCurrentAccessToken(): void
    {
        $accessToken = JWTAuth::getToken();

        if ($accessToken === null) {
            return;
        }

        try {
            JWTAuth::setToken($accessToken)->invalidate();
        } catch (Throwable) {
            // An already-expired token must not block logout.
        }
    }

    private function revokeRefreshToken(?string $rawRefreshToken): void
    {
        if ($rawRefreshToken === null) {
            return;
        }

        $this->refreshTokens->revokeByHash(RefreshToken::hash($rawRefreshToken));
    }
}
