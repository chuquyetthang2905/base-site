<?php

declare(strict_types=1);

namespace Tests\Feature\Auth;

use App\Domains\Auth\Models\RefreshToken;
use App\Domains\Auth\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

final class SecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_is_throttled_per_email(): void
    {
        foreach (range(1, 5) as $attempt) {
            $this->attemptLogin('a@example.com')->assertUnauthorized();
        }

        $this->attemptLogin('A@example.com')
            ->assertTooManyRequests()
            ->assertHeader('Retry-After')
            ->assertJsonPath('message', 'Too Many Attempts.');

        // Another account is counted separately.
        $this->attemptLogin('b@example.com')->assertUnauthorized();
    }

    public function test_deactivated_user_with_a_valid_token_is_forbidden_but_can_log_out(): void
    {
        $user = User::factory()->create();
        $token = auth('api')->login($user);
        $user->update(['is_active' => false]);

        $this->withToken($token)->getJson('/api/v1/auth/me')->assertForbidden();
        $this->withToken($token)->postJson('/api/v1/auth/logout')->assertOk();
    }

    public function test_email_is_case_insensitive(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'name' => 'Jane',
            'email' => 'Jane@Example.com',
            'password' => 'password1',
            'password_confirmation' => 'password1',
        ])->assertCreated()->assertJsonPath('data.email', 'jane@example.com');

        $this->postJson('/api/v1/auth/login', ['email' => 'JANE@example.com', 'password' => 'password1'])
            ->assertOk();
    }

    public function test_google_only_account_cannot_log_in_with_a_password(): void
    {
        $user = User::factory()->googleOnly()->create();

        $this->attemptLogin($user->email)->assertUnauthorized();
    }

    public function test_google_login_is_rejected_when_client_id_is_not_configured(): void
    {
        config(['services.google.client_id' => null]);
        Http::fake(['*' => Http::response(['sub' => '1', 'email' => 'a@example.com', 'email_verified' => true])]);

        $this->postJson('/api/v1/auth/google', ['credential' => 'id-token'])->assertUnauthorized();
    }

    public function test_google_identity_is_never_replaced(): void
    {
        config(['services.google.client_id' => 'client']);
        User::factory()->googleOnly()->create(['email' => 'a@example.com']);
        Http::fake(['*' => Http::response([
            'aud' => 'client', 'sub' => 'other', 'email' => 'a@example.com', 'email_verified' => true,
        ])]);

        $this->postJson('/api/v1/auth/google', ['credential' => 'id-token'])->assertConflict();
    }

    public function test_only_expired_refresh_tokens_are_pruned(): void
    {
        $user = User::factory()->create();
        $user->refreshTokens()->create(['token' => 'old', 'expires_at' => now()->subDay()]);
        $user->refreshTokens()->create(['token' => 'live', 'expires_at' => now()->addDay()]);

        $this->artisan('model:prune', ['--model' => [RefreshToken::class]])->assertSuccessful();

        $this->assertSame(['live'], RefreshToken::query()->pluck('token')->all());
    }

    public function test_messages_follow_accept_language(): void
    {
        $this->withHeader('Accept-Language', 'vi')->getJson('/api/v1/auth/me')
            ->assertJsonPath('message', 'Bạn chưa đăng nhập');

        $this->withHeader('Accept-Language', 'vi')->getJson('/api/v1/nope')
            ->assertJsonPath('message', 'Không tìm thấy tài nguyên được yêu cầu');

        $this->withHeader('Accept-Language', 'fr')->getJson('/api/v1/auth/me')
            ->assertJsonPath('message', 'Unauthenticated');
    }

    private function attemptLogin(string $email): TestResponse
    {
        return $this->postJson('/api/v1/auth/login', ['email' => $email, 'password' => 'wrong']);
    }
}
