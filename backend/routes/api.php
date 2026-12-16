<?php

declare(strict_types=1);

use App\Support\Http\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Route;

// Health check: not versioned (uptime monitors & Docker).
Route::get('/ping', fn (): JsonResponse => ApiResponse::success(message: __('api.ping')));

Route::prefix('v1')->group(base_path('routes/api_v1.php'));
