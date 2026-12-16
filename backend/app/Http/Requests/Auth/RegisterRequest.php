<?php

declare(strict_types=1);

namespace App\Http\Requests\Auth;

use App\Domains\Auth\DTOs\RegisterDTO;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

/** The frontend mirrors these limits in authValidation.ts. */
final class RegisterRequest extends FormRequest
{
    private const int MIN_NAME_LENGTH = 2;

    private const int MAX_NAME_LENGTH = 100;

    private const int MAX_EMAIL_LENGTH = 255;

    private const int MIN_PASSWORD_LENGTH = 8;

    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, list<mixed>> */
    public function rules(): array
    {
        $password = Password::min(self::MIN_PASSWORD_LENGTH)->letters()->numbers();

        return [
            'name' => ['required', 'string', 'min:'.self::MIN_NAME_LENGTH, 'max:'.self::MAX_NAME_LENGTH],
            'email' => ['required', 'string', 'email', 'max:'.self::MAX_EMAIL_LENGTH, 'unique:users,email'],
            'password' => ['required', 'string', 'confirmed', $password],
            'password_confirmation' => ['required', 'string'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'name.required' => __('api.validation.name_required'),
            'name.min' => __('api.validation.name_min'),
            'name.max' => __('api.validation.name_max'),
            'email.required' => __('api.validation.email_required'),
            'email.email' => __('api.validation.email_invalid'),
            'email.unique' => __('api.validation.email_taken'),
            'password.required' => __('api.validation.password_required'),
            'password.confirmed' => __('api.validation.password_confirmed'),
            'password_confirmation.required' => __('api.validation.password_confirmation_required'),
        ];
    }

    public function toDto(): RegisterDTO
    {
        return RegisterDTO::fromValidated($this->validated());
    }

    /** Lower-cases before the unique rule runs, so A@x.com and a@x.com are one account. */
    protected function prepareForValidation(): void
    {
        $email = $this->input('email');

        if (is_string($email)) {
            $this->merge(['email' => Str::lower($email)]);
        }
    }
}
