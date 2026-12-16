<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Picks the response language from Accept-Language. The first entry is the default. */
final class SetLocaleFromRequest
{
    private const array SUPPORTED_LOCALES = ['en', 'vi'];

    /** @param Closure(Request): Response $next */
    public function handle(Request $request, Closure $next): Response
    {
        $locale = $request->getPreferredLanguage(self::SUPPORTED_LOCALES);

        app()->setLocale($locale);

        return $next($request);
    }
}
