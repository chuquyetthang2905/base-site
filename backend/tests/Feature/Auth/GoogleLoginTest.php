<?php

declare(strict_types=1);

namespace Tests\Feature\Auth;

use App\Domains\Auth\Events\UserRegistered;
use App\Domains\Auth\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Http;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

final class GoogleLoginTest extends TestCase
{
    use RefreshDatabase;

    private const CLIENT_ID = 'test-client-id';

    protected function setUp(): void
    {
        parent::setUp();

        config(['services.google.client_id' => self::CLIENT_ID]);
    }

    public function test_new_google_user_is_created(): void
    {
        Event::fake([UserRegistered::class]);
        $this->fakeGoogle();

        $this->postGoogle()->assertOk()->assertJsonPath('data.user.email', 'gina@example.com');

        $this->assertDatabaseHas('users', ['email' => 'gina@example.com', 'google_id' => 'google-1']);
        Event::assertDispatched(UserRegistered::class);
    }

    public function test_existing_account_with_same_email_is_linked(): void
    {
        $user = User::factory()->create(['email' => 'gina@example.com']);
        $this->fakeGoogle();

        $this->postGoogle()->assertOk()->assertJsonPath('data.user.id', $user->id);

        $this->assertSame('google-1', $user->refresh()->google_id);
    }

    public function test_deactivated_google_user_is_forbidden(): void
    {
        User::factory()->inactive()->create(['email' => 'gina@example.com']);
        $this->fakeGoogle();

        $this->postGoogle()->assertForbidden();
    }

    public function test_token_for_another_audience_is_rejected(): void
    {
        $this->fakeGoogle(['aud' => 'someone-else']);

        $this->postGoogle()->assertUnauthorized()->assertJsonPath('message', 'Invalid Google token');
    }

    /** @param array<string, string> $overrides */
    private function fakeGoogle(array $overrides = []): void
    {
        Http::fake(['oauth2.googleapis.com/*' => Http::response([
            'aud' => self::CLIENT_ID,
            'sub' => 'google-1',
            'email' => 'gina@example.com',
            'email_verified' => 'true',
            'name' => 'Gina',
            ...$overrides,
        ])]);
    }

    private function postGoogle(): TestResponse
    {
        return $this->postJson('/api/v1/auth/google', ['credential' => 'id-token']);
    }
}
