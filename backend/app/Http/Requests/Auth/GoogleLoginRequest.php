<?php

declare(strict_types=1);

namespace App\Http\Requests\Auth;

use App\Domains\Auth\DTOs\GoogleLoginDTO;
use Illuminate\Foundation\Http\FormRequest;

final class GoogleLoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return [
            'credential' => ['required', 'string'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'credential.required' => __('api.validation.credential_required'),
        ];
    }

    public function toDto(): GoogleLoginDTO
    {
        return GoogleLoginDTO::fromValidated($this->validated());
    }
}
