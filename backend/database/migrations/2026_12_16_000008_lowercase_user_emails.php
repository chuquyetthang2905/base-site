<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Fails loudly on the unique index if two accounts differ only by case:
        // they must be merged by hand, never silently.
        DB::table('users')->update(['email' => DB::raw('LOWER(email)')]);
    }

    public function down(): void
    {
        // Irreversible: the original letter case is not kept.
    }
};
