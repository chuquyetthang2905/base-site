<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Domains\Auth\Exceptions\AuthException;
use App\Domains\Auth\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** A still-valid access token must not outlive the deactivation of its account. */
final class EnsureUserIsActive
{
    /** @param Closure(Request): Response $next */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user instanceof User && ! $user->isActive()) {
            throw AuthException::accountDeactivated();
        }

        return $next($request);
    }
}
