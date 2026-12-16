<?php

declare(strict_types=1);

namespace App\Domains\Auth\Actions;

use App\Domains\Auth\DTOs\AuthSessionDTO;
use App\Domains\Auth\DTOs\GoogleLoginDTO;
use App\Domains\Auth\DTOs\GoogleProfileDTO;
use App\Domains\Auth\Events\UserRegistered;
use App\Domains\Auth\Exceptions\AuthException;
use App\Domains\Auth\Integrations\GoogleIdTokenVerifier;
use App\Domains\Auth\Models\User;
use App\Domains\Auth\Repositories\UserRepositoryInterface;
use Illuminate\Database\UniqueConstraintViolationException;

final readonly class LoginWithGoogleAction
{
    public function __construct(
        private GoogleIdTokenVerifier $verifier,
        private UserRepositoryInterface $users,
        private IssueAuthSessionAction $issueSession,
    ) {}

    public function execute(GoogleLoginDTO $dto): AuthSessionDTO
    {
        $profile = $this->verifier->verify($dto->credential);

        $user = $this->resolveOrCreateUser($profile);

        if (! $user->isActive()) {
            throw AuthException::accountDeactivated();
        }

        return $this->issueSession->execute($user);
    }

    private function resolveOrCreateUser(GoogleProfileDTO $profile): User
    {
        $linkedUser = $this->users->findByGoogleId($profile->googleId);

        if ($linkedUser !== null) {
            return $linkedUser;
        }

        $sameEmailUser = $this->users->findByEmail($profile->email);

        if ($sameEmailUser !== null) {
            return $this->linkGoogleIdentity($sameEmailUser, $profile);
        }

        return $this->createGoogleUser($profile);
    }

    /** Google verified the email, so the identity may be attached, but never replaced. */
    private function linkGoogleIdentity(User $user, GoogleProfileDTO $profile): User
    {
        if ($user->google_id !== null && $user->google_id !== $profile->googleId) {
            throw AuthException::googleAccountConflict();
        }

        $user->update(['google_id' => $profile->googleId]);

        return $user;
    }

    private function createGoogleUser(GoogleProfileDTO $profile): User
    {
        try {
            $user = User::query()->forceCreate([
                'name' => $profile->name,
                'email' => $profile->email,
                'google_id' => $profile->googleId,
                'is_active' => true,
                'password' => null,
                'email_verified_at' => now(),
            ]);
        } catch (UniqueConstraintViolationException $exception) {
            // A parallel first login created the account in between.
            return $this->users->findByGoogleId($profile->googleId) ?? throw $exception;
        }

        UserRegistered::dispatch($user);

        return $user;
    }
}
