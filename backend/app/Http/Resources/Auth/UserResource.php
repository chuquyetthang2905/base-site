<?php

declare(strict_types=1);

namespace App\Http\Resources\Auth;

use App\Domains\Auth\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The ONLY place a User is serialized to JSON.
 *
 * @property User $resource
 */
final class UserResource extends JsonResource
{
    public function __construct(User $resource)
    {
        parent::__construct($resource);
    }

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource->id,
            'name' => $this->resource->name,
            'email' => $this->resource->email,
            'is_active' => $this->resource->is_active,
            'email_verified_at' => $this->resource->email_verified_at,
            'created_at' => $this->resource->created_at,
        ];
    }
}
