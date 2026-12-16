<?php

declare(strict_types=1);

namespace App\Domains\Auth\Actions;

use App\Domains\Auth\DTOs\AuthSessionDTO;
use App\Domains\Auth\DTOs\LoginDTO;
use App\Domains\Auth\Exceptions\AuthException;
use App\Domains\Auth\Models\User;
use App\Domains\Auth\Repositories\UserRepositoryInterface;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

final readonly class LoginUserAction
{
    private const string DUMMY_HASH_CACHE_KEY = 'auth.dummy_password_hash';

    private const int DUMMY_PASSWORD_LENGTH = 40;

    public function __construct(
        private UserRepositoryInterface $users,
        private IssueAuthSessionAction $issueSession,
    ) {}

    public function execute(LoginDTO $dto): AuthSessionDTO
    {
        $user = $this->users->findByEmail($dto->email);

        $isPasswordCorrect = $this->checkPassword($dto->password, $user);

        if ($user === null || ! $isPasswordCorrect) {
            throw AuthException::invalidCredentials();
        }

        if (! $user->isActive()) {
            throw AuthException::accountDeactivated();
        }

        return $this->issueSession->execute($user);
    }

    /**
     * Always spends one hash check, so response time does not reveal
     * whether the email exists or is a Google-only account.
     */
    private function checkPassword(string $password, ?User $user): bool
    {
        $storedHash = $user?->password;

        if ($storedHash === null) {
            Hash::check($password, $this->dummyHash());

            return false;
        }

        return Hash::check($password, $storedHash);
    }

    private function dummyHash(): string
    {
        return Cache::rememberForever(
            self::DUMMY_HASH_CACHE_KEY,
            fn (): string => Hash::make(Str::random(self::DUMMY_PASSWORD_LENGTH)),
        );
    }
}
