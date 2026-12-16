<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('refresh_tokens', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();

            // Stored as SHA-256 hash (64-char hex) of the actual token.
            // The raw token only ever exists in the HttpOnly cookie on the client.
            // If this DB is compromised, the hashed values are useless to an attacker.
            $table->string('token', 64)->unique();

            // When this token naturally expires (default: 30 days from creation).
            $table->timestamp('expires_at');

            // Set when the token is explicitly invalidated before its expiry.
            // Causes: logout, rotation (old token revoked).
            $table->timestamp('revoked_at')->nullable();

            // Only created_at — refresh tokens are immutable, never updated.
            $table->timestamp('created_at')->useCurrent();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('refresh_tokens');
    }
};
