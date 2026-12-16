<?php

declare(strict_types=1);

namespace App\Http\Requests\Auth;

use App\Domains\Auth\DTOs\RefreshTokenDTO;
use App\Domains\Auth\Exceptions\AuthException;
use App\Support\Http\RefreshTokenCookie;
use Illuminate\Foundation\Http\FormRequest;

final class RefreshTokenRequest extends FormRequest
{
    /** The refresh token is only ever read from the HttpOnly cookie, never from the body. */
    public function authorize(): bool
    {
        return RefreshTokenCookie::readFrom($this) !== null;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [];
    }

    public function toDto(): RefreshTokenDTO
    {
        return new RefreshTokenDTO(rawToken: (string) RefreshTokenCookie::readFrom($this));
    }

    protected function failedAuthorization(): never
    {
        throw AuthException::missingRefreshToken();
    }
}
