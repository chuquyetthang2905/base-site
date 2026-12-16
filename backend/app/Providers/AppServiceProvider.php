<?php

declare(strict_types=1);

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

final class AppServiceProvider extends ServiceProvider
{
    private const int LOGIN_ATTEMPTS_PER_EMAIL = 5;

    private const int LOGIN_ATTEMPTS_PER_IP = 20;

    private const int REGISTER_ATTEMPTS_PER_IP = 10;

    private const int GOOGLE_ATTEMPTS_PER_IP = 10;

    private const int REFRESH_ATTEMPTS_PER_IP = 10;

    public function boot(): void
    {
        $this->trustConfiguredProxies();
        $this->defineRateLimiters();
    }

    /** Behind a reverse proxy the client IP, used by the rate limiters, comes from X-Forwarded-For. */
    private function trustConfiguredProxies(): void
    {
        $proxies = config('app.trusted_proxies');

        if (is_string($proxies) && $proxies !== '') {
            TrustProxies::at($proxies);
        }
    }

    /**
     * Each limiter has its own counter. The plain "throttle:10,1" form would share
     * one counter per IP across every route that uses it.
     */
    private function defineRateLimiters(): void
    {
        RateLimiter::for('login', function (Request $request): array {
            $email = Str::lower($request->string('email')->trim()->value());

            return [
                Limit::perMinute(self::LOGIN_ATTEMPTS_PER_EMAIL)->by('email:'.$email.'|'.$request->ip()),
                Limit::perMinute(self::LOGIN_ATTEMPTS_PER_IP)->by('ip:'.$request->ip()),
            ];
        });

        RateLimiter::for(
            'register',
            fn (Request $request): Limit => Limit::perMinute(self::REGISTER_ATTEMPTS_PER_IP)->by($request->ip()),
        );

        RateLimiter::for(
            'google',
            fn (Request $request): Limit => Limit::perMinute(self::GOOGLE_ATTEMPTS_PER_IP)->by($request->ip()),
        );

        RateLimiter::for(
            'refresh',
            fn (Request $request): Limit => Limit::perMinute(self::REFRESH_ATTEMPTS_PER_IP)->by($request->ip()),
        );
    }
}
