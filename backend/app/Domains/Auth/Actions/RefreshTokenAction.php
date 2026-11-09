<?php

declare(strict_types=1);

namespace App\Domains\Auth\Actions;

use App\Domains\Auth\DTOs\AuthSessionDTO;
use App\Domains\Auth\DTOs\RefreshTokenDTO;
use App\Domains\Auth\Exceptions\AuthException;
use App\Domains\Auth\Models\RefreshToken;
use App\Domains\Auth\Repositories\RefreshTokenRepositoryInterface;

/**
 * Refresh-token rotation: revokes the used token and issues a fresh access + refresh pair.
 */
final readonly class RefreshTokenAction
{
    public function __construct(
        private RefreshTokenRepositoryInterface $refreshTokens,
        private IssueAuthSessionAction $issueSession,
    ) {}

    public function execute(RefreshTokenDTO $dto): AuthSessionDTO
    {
        $token = $this->refreshTokens->findByHash(RefreshToken::hash($dto->rawToken))
            ?? throw AuthException::invalidRefreshToken();

        if ($token->isRevoked()) {
            throw AuthException::invalidRefreshToken();
        }

        if (! $token->isValid()) {
            throw AuthException::expiredRefreshToken();
        }

        $user = $token->user;

        if (! $user->isActive()) {
            throw AuthException::accountDeactivated();
        }

        $token->update(['revoked_at' => now()]);

        return $this->issueSession->execute($user);
    }
}
