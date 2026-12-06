<?php

namespace Tests\Feature;

use App\Models\Lot;
use App\Models\Perte;
use App\Models\Produit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_counts_batches_by_state_and_sums_recent_losses(): void
    {
        $produit = Produit::factory()->create(['nom' => 'Poulet cuit', 'duree_conservation_heures' => 72]);
        $lot = fn (int $heuresEcoulees, string $statut = 'actif') => Lot::factory()->create([
            'produit_id' => $produit->id, 'quantite' => 5, 'prepare_le' => now()->subHours($heuresEcoulees), 'statut' => $statut,
        ]);

        $lot(1);                    // frais (71h left)
        $lot(68);                   // bientot (4h left)
        $expire = $lot(80);         // expire (8h ago)
        $lot(80, 'consomme');       // not active: ignored

        Perte::factory()->create(['lot_id' => $expire->id, 'quantite' => 2]);
        $ancienne = Perte::factory()->create(['lot_id' => $expire->id, 'quantite' => 1]);
        $ancienne->forceFill(['created_at' => now()->subDays(40)])->save(); // outside the 30-day window

        $this->actingAs(User::factory()->create())->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('compteurs', ['expire' => 1, 'bientot' => 1, 'frais' => 1])
            ->assertJsonCount(2, 'a_surveiller')                       // expired + expiring within 24h
            ->assertJsonPath('a_surveiller.0.id', $expire->id)         // most urgent first
            ->assertJsonPath('pertes_30_jours', [['produit' => 'Poulet cuit', 'unite' => $produit->unite, 'quantite' => 2]]);
    }

    public function test_dashboard_requires_a_login(): void
    {
        $this->getJson('/api/dashboard')->assertUnauthorized();
    }
}
