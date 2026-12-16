<?php

declare(strict_types=1);

use App\Http\Controllers\Api\V1\Auth\AuthController;
use Illuminate\Support\Facades\Route;

// All routes are prefixed with /api/v1 (see routes/api.php).
// Named rate limiters are defined in AppServiceProvider.

// Auth: public
Route::prefix('auth')->name('auth.')->group(function (): void {
    Route::post('/register', [AuthController::class, 'register'])
        ->middleware('throttle:register')
        ->name('register');
    Route::post('/login', [AuthController::class, 'login'])
        ->middleware('throttle:login')
        ->name('login');
    Route::post('/google', [AuthController::class, 'google'])
        ->middleware('throttle:google')
        ->name('google');

    // Uses the HttpOnly cookie, no Authorization header.
    Route::post('/refresh', [AuthController::class, 'refresh'])
        ->middleware('throttle:refresh')
        ->name('refresh');
});

// Auth: protected
Route::prefix('auth')->name('auth.')->middleware('auth:api')->group(function (): void {
    // A deactivated user may still log out, so no 'active' middleware here.
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');

    // Every other protected route goes through 'active'.
    Route::get('/me', [AuthController::class, 'me'])->middleware('active')->name('me');
});
