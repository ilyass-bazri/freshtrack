<?php

namespace Tests\Feature;

use App\Models\Lot;
use App\Models\Perte;
use App\Models\Produit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StatistiqueTest extends TestCase
{
    use RefreshDatabase;

    private Produit $produit;

    protected function setUp(): void
    {
        parent::setUp();
        $this->produit = Produit::factory()->create(['nom' => 'Poulet cuit', 'unite' => 'kg', 'duree_conservation_heures' => 72]);
        $lot = fn (int $joursEcoules, float $quantite, string $statut) => Lot::factory()->create([
            'produit_id' => $this->produit->id, 'quantite' => $quantite,
            'prepare_le' => now()->subDays($joursEcoules), 'statut' => $statut,
        ]);

        $utilise = $lot(2, 4, 'consomme');                                              // 4 kg, 1 kg lost -> 3 kg used
        Perte::factory()->create(['lot_id' => $utilise->id, 'quantite' => 1, 'motif' => 'erreur']);
        $jete = $lot(3, 2, 'actif');                                                    // fully lost -> "jete"
        Perte::factory()->create(['lot_id' => $jete->id, 'quantite' => 2, 'motif' => 'expire']);
        $lot(40, 5, 'consomme');                                                        // outside the 30-day window
    }

    public function test_manager_gets_waste_figures_for_the_last_30_days(): void
    {
        $this->actingAs(User::factory()->manager()->create())->getJson('/api/statistiques')
            ->assertOk()
            ->assertJsonPath('periode.jours', 30)
            ->assertJsonPath('indicateurs', [
                'lots_prepares' => 2, 'lots_termines' => 2, 'lots_jetes' => 1, 'taux_lots_jetes' => 50, 'pertes_declarees' => 2,
            ])
            ->assertJsonPath('periode_precedente', ['lots_termines' => 1, 'taux_lots_jetes' => 0]) // the 40-day-old batch
            ->assertJsonCount(31, 'pertes_par_jour')                                    // every day of the period, zero-filled
            ->assertJsonPath('pertes_par_motif.0.nombre', 1)
            ->assertJsonPath('produits', [[
                'produit' => 'Poulet cuit', 'unite' => 'kg', 'prepare' => 6, 'perdu' => 3,
                'taux_perte' => 50, 'consomme_par_jour' => 0.1, 'conseil' => 'reduire',
            ]]);
    }

    public function test_the_period_can_be_widened_to_90_days(): void
    {
        $this->actingAs(User::factory()->manager()->create())->getJson('/api/statistiques?jours=90')
            ->assertOk()
            ->assertJsonPath('indicateurs.lots_prepares', 3)
            ->assertJsonPath('produits.0.consomme_par_jour', 0.1)                       // (3 + 5) kg / 90 days
            ->assertJsonCount(91, 'pertes_par_jour');
    }

    public function test_only_7_30_or_90_days_are_accepted(): void
    {
        $this->actingAs(User::factory()->manager()->create())->getJson('/api/statistiques?jours=12')
            ->assertUnprocessable()->assertJsonValidationErrors('jours');
    }

    public function test_statistics_are_for_managers_only(): void
    {
        $this->actingAs(User::factory()->create())->getJson('/api/statistiques')->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/statistiques')->assertUnauthorized();
    }
}
