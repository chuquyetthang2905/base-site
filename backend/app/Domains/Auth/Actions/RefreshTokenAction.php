<?php

declare(strict_types=1);

namespace App\Domains\Auth\Actions;

use App\Domains\Auth\DTOs\AuthSessionDTO;
use App\Domains\Auth\DTOs\RefreshTokenDTO;
use App\Domains\Auth\Exceptions\AuthException;
use App\Domains\Auth\Models\RefreshToken;
use App\Domains\Auth\Models\User;
use App\Domains\Auth\Repositories\RefreshTokenRepositoryInterface;
use Illuminate\Support\Facades\DB;

/** Refresh-token rotation: revokes the used token and issues a fresh access + refresh pair. */
final readonly class RefreshTokenAction
{
    public function __construct(
        private RefreshTokenRepositoryInterface $refreshTokens,
        private IssueAuthSessionAction $issueSession,
    ) {}

    public function execute(RefreshTokenDTO $dto): AuthSessionDTO
    {
        $hashedToken = RefreshToken::hash($dto->rawToken);

        $session = DB::transaction(fn (): ?AuthSessionDTO => $this->rotate($hashedToken));

        // Thrown only after the commit: throwing inside would roll back the revocation.
        if ($session === null) {
            throw AuthException::invalidRefreshToken();
        }

        return $session;
    }

    /** Returns null when a reused token was detected and all sessions were revoked. */
    private function rotate(string $hashedToken): ?AuthSessionDTO
    {
        $refreshToken = $this->refreshTokens->findByHashWithUserForUpdate($hashedToken);

        if ($refreshToken === null) {
            throw AuthException::invalidRefreshToken();
        }

        // A token that was already exchanged is being replayed: assume it was stolen.
        if ($refreshToken->wasRotated()) {
            $this->refreshTokens->revokeAllForUser($refreshToken->user_id);

            return null;
        }

        $user = $this->resolveOwner($refreshToken);

        $refreshToken->markRotated();

        return $this->issueSession->execute($user);
    }

    private function resolveOwner(RefreshToken $refreshToken): User
    {
        if ($refreshToken->isRevoked()) {
            throw AuthException::invalidRefreshToken();
        }

        if ($refreshToken->isExpired()) {
            throw AuthException::expiredRefreshToken();
        }

        $user = $refreshToken->user;

        if ($user === null) {
            throw AuthException::invalidRefreshToken();
        }

        if (! $user->isActive()) {
            throw AuthException::accountDeactivated();
        }

        return $user;
    }
}
