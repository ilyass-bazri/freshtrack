<?php

namespace Tests\Feature;

use App\Models\Lot;
use App\Models\Produit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AssistantTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.gemini.key' => 'cle-de-test', 'services.gemini.model' => 'modele-test']);
    }

    public function test_assistant_answers_with_the_kitchen_data_sent_to_gemini(): void
    {
        $produit = Produit::factory()->create(['nom' => 'Poulet cuit', 'duree_conservation_heures' => 72]);
        Lot::factory()->create(['produit_id' => $produit->id, 'prepare_le' => now()->subHours(80)]); // expired
        Http::fake(['*' => Http::response(['candidates' => [['content' => ['parts' => [['text' => 'Le poulet cuit est expiré.']]]]]])]);

        $this->actingAs(User::factory()->create())->postJson('/api/assistant', ['message' => 'Qu’est-ce qui est expiré ?'])
            ->assertOk()->assertJsonPath('reponse', 'Le poulet cuit est expiré.');

        Http::assertSent(fn (Request $r) => str_contains($r->url(), 'models/modele-test:generateContent')
            && $r->header('x-goog-api-key') === ['cle-de-test']
            && str_contains($r['systemInstruction']['parts'][0]['text'], 'Poulet cuit')
            && $r['contents'][0]['parts'][0]['text'] === 'Qu’est-ce qui est expiré ?');
    }

    public function test_assistant_explains_in_french_when_gemini_limit_is_reached_or_key_is_missing(): void
    {
        $user = User::factory()->create();
        Http::fake(['*' => Http::response(['error' => ['status' => 'RESOURCE_EXHAUSTED']], 429)]);
        $this->actingAs($user)->postJson('/api/assistant', ['message' => 'Bonjour'])
            ->assertStatus(503)->assertJsonPath('message', 'La limite gratuite de Gemini est atteinte. Réessayez dans quelques minutes ou demain.');

        config(['services.gemini.key' => null]);
        $this->actingAs($user)->postJson('/api/assistant', ['message' => 'Bonjour'])
            ->assertStatus(503)->assertJsonPath('message', 'L’assistant n’est pas configuré : la clé Gemini manque dans le fichier .env.');
    }

    public function test_assistant_requires_a_login_and_a_message(): void
    {
        $this->postJson('/api/assistant', ['message' => 'Bonjour'])->assertUnauthorized();
        $this->actingAs(User::factory()->create())->postJson('/api/assistant', ['message' => ''])->assertUnprocessable();
    }
}
