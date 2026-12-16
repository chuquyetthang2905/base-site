<?php

declare(strict_types=1);

namespace Tests\Feature\Support;

use App\Domains\Auth\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** Locks the exact JSON envelope of each response type. */
final class ApiContractTest extends TestCase
{
    use RefreshDatabase;

    public function test_ping(): void
    {
        $this->getJson('/api/ping')->assertOk()->assertExactJson([
            'success' => true,
            'message' => 'API is running',
            'data' => null,
        ]);
    }

    public function test_unauthenticated(): void
    {
        $this->getJson('/api/v1/auth/me')->assertUnauthorized()->assertExactJson($this->errorBody('Unauthenticated'));
    }

    public function test_not_found(): void
    {
        $this->getJson('/api/v1/nope')->assertNotFound()
            ->assertExactJson($this->errorBody('The requested resource was not found'));
    }

    public function test_method_not_allowed(): void
    {
        $this->getJson('/api/v1/auth/login')->assertStatus(405)
            ->assertExactJson($this->errorBody('Method not allowed'));
    }

    public function test_domain_error(): void
    {
        $this->postJson('/api/v1/auth/login', ['email' => 'no@example.com', 'password' => 'x'])
            ->assertUnauthorized()
            ->assertExactJson($this->errorBody('Invalid credentials'));
    }

    public function test_success_has_no_errors_or_meta_keys(): void
    {
        $user = User::factory()->create();

        $body = $this->withToken(auth('api')->login($user))->getJson('/api/v1/auth/me')->assertOk()->json();

        $this->assertSame(['success', 'message', 'data'], array_keys($body));
    }

    /** @return array<string, mixed> */
    private function errorBody(string $message): array
    {
        return ['success' => false, 'message' => $message, 'data' => null, 'errors' => null];
    }
}
