<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Lot;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_returns_a_token_and_the_user(): void
    {
        User::factory()->manager()->create(['email' => 'chef@freshtrack.test']);

        $this->postJson('/api/login', ['email' => 'chef@freshtrack.test', 'password' => 'password'])
            ->assertOk()
            ->assertJsonStructure(['token', 'user' => ['id', 'name', 'email', 'role']])
            ->assertJsonPath('user.role', 'manager');
    }

    public function test_login_with_a_wrong_password_is_rejected(): void
    {
        User::factory()->create(['email' => 'chef@freshtrack.test']);

        $this->postJson('/api/login', ['email' => 'chef@freshtrack.test', 'password' => 'mauvais'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }

    public function test_protected_routes_require_a_token(): void
    {
        $this->getJson('/api/me')->assertUnauthorized();
    }

    public function test_me_returns_the_signed_in_user(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('web')->plainTextToken;

        $this->withToken($token)->getJson('/api/me')->assertOk()->assertJsonPath('data.email', $user->email);
    }

    public function test_logout_revokes_the_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('web')->plainTextToken;

        $this->withToken($token)->postJson('/api/logout')->assertNoContent();
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_employee_can_log_batches_but_not_manage_the_catalogue(): void
    {
        $employe = User::factory()->create();
        $manager = User::factory()->manager()->create();
        $lot = Lot::factory()->create();

        $this->assertTrue(Gate::forUser($employe)->allows('create', Lot::class));
        $this->assertTrue(Gate::forUser($employe)->allows('changerStatut', $lot));
        $this->assertFalse(Gate::forUser($employe)->allows('delete', $lot));
        $this->assertFalse(Gate::forUser($employe)->allows('create', Categorie::class));
        $this->assertTrue(Gate::forUser($manager)->allows('create', Categorie::class));
        $this->assertTrue(Gate::forUser($manager)->allows('delete', $lot));
    }
}
