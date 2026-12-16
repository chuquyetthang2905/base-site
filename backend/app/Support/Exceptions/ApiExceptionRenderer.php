<?php

declare(strict_types=1);

namespace App\Support\Exceptions;

use App\Support\Http\ApiResponse;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Throwable;

/**
 * Turns framework exceptions on api/* into the standard envelope.
 * DomainException renders itself.
 */
final class ApiExceptionRenderer
{
    /** Message keys (lang/x/api.php) for statuses whose framework message must not be shown. */
    private const MESSAGE_KEYS = [
        404 => 'api.errors.not_found',
        405 => 'api.errors.method_not_allowed',
        429 => 'api.errors.too_many_requests',
    ];

    public static function register(Exceptions $exceptions): void
    {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request): bool => self::isApiRequest($request) || $request->expectsJson(),
        );

        $exceptions->render(
            function (Throwable $exception, Request $request): ?JsonResponse {
                if (! self::isApiRequest($request)) {
                    return null;
                }

                return self::toResponse($exception);
            },
        );
    }

    private static function isApiRequest(Request $request): bool
    {
        return $request->is('api/*');
    }

    private static function toResponse(Throwable $exception): JsonResponse
    {
        if ($exception instanceof ValidationException) {
            return ApiResponse::error(__('api.errors.validation'), 422, $exception->errors());
        }

        if ($exception instanceof AuthenticationException) {
            return ApiResponse::error(__('api.errors.unauthenticated'), 401);
        }

        if ($exception instanceof HttpException) {
            return self::fromHttpException($exception);
        }

        return self::fromUnexpectedException($exception);
    }

    private static function fromHttpException(HttpException $exception): JsonResponse
    {
        $status = $exception->getStatusCode();
        // Keeps Retry-After (429) and Allow (405).
        $headers = $exception->getHeaders();

        if (array_key_exists($status, self::MESSAGE_KEYS)) {
            return ApiResponse::error(__(self::MESSAGE_KEYS[$status]), $status, headers: $headers);
        }

        $message = $exception->getMessage();

        if ($message === '') {
            $message = __('api.errors.generic');
        }

        return ApiResponse::error($message, $status, headers: $headers);
    }

    private static function fromUnexpectedException(Throwable $exception): JsonResponse
    {
        // Never leak internals in production.
        if (config('app.debug') === true) {
            return ApiResponse::error($exception->getMessage(), 500);
        }

        return ApiResponse::error(__('api.errors.server'), 500);
    }
}
