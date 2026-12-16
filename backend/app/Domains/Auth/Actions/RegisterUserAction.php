<?php

declare(strict_types=1);

namespace App\Domains\Auth\Actions;

use App\Domains\Auth\DTOs\RegisterDTO;
use App\Domains\Auth\Events\UserRegistered;
use App\Domains\Auth\Models\User;

/** No token is issued on register: the user must log in explicitly. */
final readonly class RegisterUserAction
{
    public function execute(RegisterDTO $dto): User
    {
        $user = User::query()->create([
            'name' => $dto->name,
            'email' => $dto->email,
            'password' => $dto->password, // hashed by the model cast
            'is_active' => true,
        ]);

        // Loads the columns filled by database defaults.
        $user->refresh();

        UserRegistered::dispatch($user);

        return $user;
    }
}
