<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('refresh_tokens', function (Blueprint $table): void {
            // Distinguishes rotation from logout: only a replayed rotated token signals theft.
            $table->timestamp('rotated_at')->nullable()->after('revoked_at');
            $table->index('expires_at');
        });
    }

    public function down(): void
    {
        Schema::table('refresh_tokens', function (Blueprint $table): void {
            $table->dropIndex(['expires_at']);
            $table->dropColumn('rotated_at');
        });
    }
};
