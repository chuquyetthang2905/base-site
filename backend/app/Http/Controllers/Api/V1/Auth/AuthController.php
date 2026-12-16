<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Auth;

use App\Domains\Auth\Actions\LoginUserAction;
use App\Domains\Auth\Actions\LoginWithGoogleAction;
use App\Domains\Auth\Actions\LogoutUserAction;
use App\Domains\Auth\Actions\RefreshTokenAction;
use App\Domains\Auth\Actions\RegisterUserAction;
use App\Domains\Auth\DTOs\AuthSessionDTO;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\GoogleLoginRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\LogoutRequest;
use App\Http\Requests\Auth\RefreshTokenRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\Auth\AuthSessionResource;
use App\Http\Resources\Auth\UserResource;
use App\Support\Http\ApiResponse;
use App\Support\Http\RefreshTokenCookie;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Skinny controller: FormRequest -> DTO -> Action -> Resource. Nothing else.
 * Business errors are DomainExceptions rendered globally, so no try/catch here.
 */
final class AuthController extends Controller
{
    public function register(RegisterRequest $request, RegisterUserAction $action): JsonResponse
    {
        $dto = $request->toDto();
        $user = $action->execute($dto);

        return ApiResponse::created(new UserResource($user), __('api.auth.registered'));
    }

    public function login(LoginRequest $request, LoginUserAction $action): JsonResponse
    {
        $dto = $request->toDto();
        $session = $action->execute($dto);

        return $this->sessionResponse($session, __('api.auth.logged_in'));
    }

    public function google(GoogleLoginRequest $request, LoginWithGoogleAction $action): JsonResponse
    {
        $dto = $request->toDto();
        $session = $action->execute($dto);

        return $this->sessionResponse($session, __('api.auth.logged_in'));
    }

    public function refresh(RefreshTokenRequest $request, RefreshTokenAction $action): JsonResponse
    {
        $dto = $request->toDto();
        $session = $action->execute($dto);

        return $this->sessionResponse($session, __('api.auth.token_refreshed'));
    }

    public function logout(LogoutRequest $request, LogoutUserAction $action): JsonResponse
    {
        $dto = $request->toDto();
        $action->execute($dto);

        return ApiResponse::success(message: __('api.auth.logged_out'))
            ->withCookie(RefreshTokenCookie::forget());
    }

    /** The guard has already loaded the user, so there is no Action to run. */
    public function me(Request $request): JsonResponse
    {
        $user = new UserResource($request->user());

        return ApiResponse::success($user, __('api.auth.user_retrieved'));
    }

    private function sessionResponse(AuthSessionDTO $session, string $message): JsonResponse
    {
        $cookie = RefreshTokenCookie::make($session->refreshToken);

        return ApiResponse::success(new AuthSessionResource($session), $message)
            ->withCookie($cookie);
    }
}
