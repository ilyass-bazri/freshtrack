<?php

namespace Tests\Feature;

use App\Models\Lot;
use App\Models\Perte;
use App\Models\Produit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ListeTest extends TestCase
{
    use RefreshDatabase;

    public function test_batches_are_paginated_and_filtered_on_the_server_with_counts_per_view(): void
    {
        $produit = Produit::factory()->create(['nom' => 'Poulet cuit', 'duree_conservation_heures' => 24]);
        Lot::factory()->count(22)->create(['produit_id' => $produit->id, 'prepare_le' => now()->subHour()]); // frais
        Lot::factory()->create(['produit_id' => $produit->id, 'prepare_le' => now()->subHours(20)]);         // bientot
        Lot::factory()->create(['produit_id' => $produit->id, 'prepare_le' => now()->subHours(30)]);         // expire
        Lot::factory()->create(['produit_id' => $produit->id, 'statut' => 'consomme']);

        $this->actingAs(User::factory()->create())->getJson('/api/lots?filtre=actifs&page=2')
            ->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('meta.total', 24)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('compteurs', ['actifs' => 24, 'expire' => 1, 'bientot' => 1, 'frais' => 22, 'consomme' => 1, 'jete' => 0]);

        $this->getJson('/api/lots?filtre=expire')->assertJsonCount(1, 'data')->assertJsonPath('data.0.etat', 'expire');
        $this->getJson('/api/lots?filtre=bientot')->assertJsonCount(1, 'data')->assertJsonPath('data.0.etat', 'bientot');
        $this->getJson('/api/lots?filtre=inconnu')->assertUnprocessable()->assertJsonValidationErrors('filtre');
        $this->getJson('/api/lots?per_page=500')->assertUnprocessable()->assertJsonValidationErrors('per_page');
    }

    public function test_search_matches_the_product_name_for_batches_and_losses(): void
    {
        $poulet = Lot::factory()->create(['produit_id' => Produit::factory()->create(['nom' => 'Poulet cuit'])->id]);
        $sauce = Lot::factory()->create(['produit_id' => Produit::factory()->create(['nom' => 'Sauce tomate'])->id]);
        Perte::factory()->create(['lot_id' => $poulet->id, 'quantite' => 0.5]);
        Perte::factory()->create(['lot_id' => $sauce->id, 'quantite' => 0.5]);

        $this->actingAs(User::factory()->create())->getJson('/api/lots?q=poul')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.produit', 'Poulet cuit')
            ->assertJsonPath('compteurs.actifs', 1);

        $this->getJson('/api/pertes?q=tomate')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.produit', 'Sauce tomate')
            ->assertJsonPath('meta.total', 1);
    }
}
