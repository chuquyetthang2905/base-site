<?php

declare(strict_types=1);

namespace App\Support\Http;

use Illuminate\Http\JsonResponse;

/**
 * The only place the JSON envelope is built.
 *
 * Success: { success, message, data, meta? }
 * Error:   { success, message, data: null, errors }
 */
final class ApiResponse
{
    /** @param array<string, mixed> $meta */
    public static function success(
        mixed $data = null,
        ?string $message = null,
        int $status = 200,
        array $meta = [],
    ): JsonResponse {
        $body = [
            'success' => true,
            'message' => $message ?? __('api.success'),
            'data' => $data,
        ];

        if ($meta !== []) {
            $body['meta'] = $meta;
        }

        return response()->json($body, $status);
    }

    public static function created(mixed $data, string $message): JsonResponse
    {
        return self::success($data, $message, 201);
    }

    /** @param array<string, string> $headers */
    public static function error(
        string $message,
        int $status,
        mixed $errors = null,
        array $headers = [],
    ): JsonResponse {
        $body = [
            'success' => false,
            'message' => $message,
            'data' => null,
            'errors' => $errors,
        ];

        return response()->json($body, $status, $headers);
    }
}
