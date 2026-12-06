<?php

namespace Tests\Feature;

use App\Models\Lot;
use App\Models\Perte;
use App\Models\Produit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ControleTest extends TestCase
{
    use RefreshDatabase;

    public function test_morning_check_throws_away_the_rest_of_every_expired_batch_only(): void
    {
        $produit = Produit::factory()->create(['duree_conservation_heures' => 24]);
        $entame = Lot::factory()->create(['produit_id' => $produit->id, 'quantite' => 4, 'prepare_le' => now()->subHours(30)]);
        Perte::factory()->create(['lot_id' => $entame->id, 'quantite' => 1]);
        $expire = Lot::factory()->create(['produit_id' => $produit->id, 'quantite' => 2, 'prepare_le' => now()->subHours(26)]);
        $frais = Lot::factory()->create(['produit_id' => $produit->id, 'prepare_le' => now()->subHour()]);
        $consomme = Lot::factory()->create(['produit_id' => $produit->id, 'prepare_le' => now()->subHours(40), 'statut' => 'consomme']);
        $employe = User::factory()->create();

        $this->actingAs($employe)->postJson('/api/lots/jeter-expires')
            ->assertOk()
            ->assertJsonPath('jetes', 2);

        $this->assertSame('jete', $entame->fresh()->statut);
        $this->assertSame('jete', $expire->fresh()->statut);
        $this->assertSame('actif', $frais->fresh()->statut);
        $this->assertSame('consomme', $consomme->fresh()->statut);
        $this->assertDatabaseHas('pertes', ['lot_id' => $entame->id, 'quantite' => 3, 'motif' => 'expire', 'user_id' => $employe->id]);
        $this->assertDatabaseHas('pertes', ['lot_id' => $expire->id, 'quantite' => 2, 'motif' => 'expire']);

        $this->postJson('/api/lots/jeter-expires')->assertJsonPath('jetes', 0); // nothing left to throw away
    }

    public function test_morning_check_requires_a_token(): void
    {
        $this->postJson('/api/lots/jeter-expires')->assertUnauthorized();
    }
}
