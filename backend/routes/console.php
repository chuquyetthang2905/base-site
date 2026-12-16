<?php

declare(strict_types=1);

use App\Domains\Auth\Models\RefreshToken;
use Illuminate\Support\Facades\Schedule;

Schedule::command('model:prune', ['--model' => [RefreshToken::class]])->daily();
