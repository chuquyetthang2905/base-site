<?php

declare(strict_types=1);

namespace App\Domains\Auth\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $token SHA-256 hash of the raw token
 * @property Carbon $expires_at
 * @property Carbon|null $revoked_at
 * @property Carbon|null $rotated_at set only when the token was exchanged for a new one
 * @property-read User|null $user
 */
#[Fillable(['user_id', 'token', 'expires_at', 'revoked_at', 'rotated_at'])]
class RefreshToken extends Model
{
    use MassPrunable;

    // The table only has created_at (see migration).
    public const UPDATED_AT = null;

    /** Only the hash is stored; the raw token lives in the client's HttpOnly cookie. */
    public static function hash(string $rawToken): string
    {
        return hash('sha256', $rawToken);
    }

    public static function lifetimeDays(): int
    {
        return (int) config('app.refresh_token_ttl_days');
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isRevoked(): bool
    {
        return $this->revoked_at !== null;
    }

    public function wasRotated(): bool
    {
        return $this->rotated_at !== null;
    }

    public function isExpired(): bool
    {
        return ! $this->expires_at->isFuture();
    }

    public function markRotated(): void
    {
        $now = now();

        $this->update(['revoked_at' => $now, 'rotated_at' => $now]);
    }

    /**
     * Revoked rows are kept until they expire, so that token reuse stays detectable.
     *
     * @return Builder<self>
     */
    public function prunable(): Builder
    {
        return self::query()->where('expires_at', '<', now());
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
            'revoked_at' => 'datetime',
            'rotated_at' => 'datetime',
        ];
    }
}
