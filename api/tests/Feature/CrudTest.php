<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Lot;
use App\Models\Perte;
use App\Models\Produit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CrudTest extends TestCase
{
    use RefreshDatabase;

    private User $manager;

    private User $employe;

    protected function setUp(): void
    {
        parent::setUp();
        $this->manager = User::factory()->manager()->create();
        $this->employe = User::factory()->create();
    }

    public function test_employee_creates_a_batch_and_the_api_computes_its_expiry(): void
    {
        $produit = Produit::factory()->create(['duree_conservation_heures' => 48]);

        $this->actingAs($this->employe)
            ->postJson('/api/lots', ['produit_id' => $produit->id, 'quantite' => 3, 'prepare_le' => '2026-12-06T08:00:00Z'])
            ->assertCreated()
            ->assertJsonPath('data.produit', $produit->nom)
            ->assertJsonPath('data.statut', 'actif');

        $lot = Lot::sole();
        $this->assertSame('2026-12-08 08:00:00', $lot->expire_le->format('Y-m-d H:i:s'));
        $this->assertSame($this->employe->id, $lot->user_id);
    }

    public function test_changing_the_product_recomputes_the_expiry(): void
    {
        $lot = Lot::factory()->create(['prepare_le' => '2026-12-06 08:00:00']);
        $autre = Produit::factory()->create(['duree_conservation_heures' => 24]);

        $this->actingAs($this->manager)
            ->putJson("/api/lots/{$lot->id}", ['produit_id' => $autre->id, 'quantite' => 5, 'prepare_le' => '2026-12-06T08:00:00Z'])
            ->assertOk();

        $this->assertSame('2026-12-07 08:00:00', $lot->fresh()->expire_le->format('Y-m-d H:i:s'));
    }

    public function test_batch_list_exposes_state_and_remaining_quantity(): void
    {
        $lot = Lot::factory()->create(['quantite' => 5, 'prepare_le' => now()->subHours(70)]); // 72h product: ~2h left
        Perte::factory()->create(['lot_id' => $lot->id, 'quantite' => 1.5]);

        $this->actingAs($this->employe)->getJson('/api/lots')
            ->assertOk()
            ->assertJsonPath('data.0.etat', 'bientot')
            ->assertJsonPath('data.0.quantite_restante', 3.5);
    }

    public function test_one_batch_can_be_read_for_its_label(): void
    {
        $lot = Lot::factory()->create(['quantite' => 5, 'prepare_le' => now()->subHour()]);
        Perte::factory()->create(['lot_id' => $lot->id, 'quantite' => 1]);

        $this->actingAs($this->employe)->getJson("/api/lots/{$lot->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $lot->id)
            ->assertJsonPath('data.quantite_restante', 4)
            ->assertJsonPath('data.expire_le', $lot->expire_le->toJSON());
        $this->getJson('/api/lots/9999')->assertNotFound();
    }

    public function test_products_show_how_many_batches_are_in_the_kitchen(): void
    {
        $produit = Produit::factory()->create();
        Lot::factory()->count(2)->create(['produit_id' => $produit->id]);
        Lot::factory()->create(['produit_id' => $produit->id, 'statut' => 'consomme']);

        $this->actingAs($this->employe)->getJson('/api/produits')
            ->assertJsonPath('data.0.lots_count', 3)
            ->assertJsonPath('data.0.lots_actifs', 2);
    }

    public function test_employee_cannot_manage_the_catalogue_or_delete(): void
    {
        $categorie = Categorie::factory()->create();
        $lot = Lot::factory()->create();

        $this->actingAs($this->employe)->postJson('/api/categories', ['nom' => 'Épices'])->assertForbidden();
        $this->actingAs($this->employe)->deleteJson("/api/categories/{$categorie->id}")->assertForbidden();
        $this->actingAs($this->employe)->deleteJson("/api/lots/{$lot->id}")->assertForbidden();
    }

    public function test_employee_can_mark_a_batch_as_used(): void
    {
        $lot = Lot::factory()->create();

        $this->actingAs($this->employe)->patchJson("/api/lots/{$lot->id}/statut", ['statut' => 'consomme'])
            ->assertOk()
            ->assertJsonPath('data.statut', 'consomme')
            ->assertJsonPath('data.etat', null);
    }

    public function test_deleting_a_category_still_used_by_products_returns_409(): void
    {
        $produit = Produit::factory()->create();

        $this->actingAs($this->manager)->deleteJson("/api/categories/{$produit->categorie_id}")
            ->assertStatus(409)
            ->assertJsonPath('message', 'Suppression impossible : cet élément est encore utilisé.');
        $this->assertDatabaseHas('categories', ['id' => $produit->categorie_id]);
    }

    public function test_manager_deletes_an_unused_category(): void
    {
        $categorie = Categorie::factory()->create();

        $this->actingAs($this->manager)->deleteJson("/api/categories/{$categorie->id}")->assertNoContent();
        $this->assertDatabaseMissing('categories', ['id' => $categorie->id]);
    }

    public function test_category_names_are_unique(): void
    {
        Categorie::factory()->create(['nom' => 'Sauces']);

        $this->actingAs($this->manager)->postJson('/api/categories', ['nom' => 'Sauces'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('nom');
    }

    public function test_a_loss_cannot_exceed_the_remaining_quantity(): void
    {
        $lot = Lot::factory()->create(['quantite' => 2]);
        Perte::factory()->create(['lot_id' => $lot->id, 'quantite' => 1.5]);

        $this->actingAs($this->employe)
            ->postJson('/api/pertes', ['lot_id' => $lot->id, 'quantite' => 1, 'motif' => 'erreur'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('quantite');
    }

    public function test_losing_the_whole_batch_marks_it_thrown_away_and_deleting_the_loss_restores_it(): void
    {
        $lot = Lot::factory()->create(['quantite' => 2]);

        $this->actingAs($this->employe)
            ->postJson('/api/pertes', ['lot_id' => $lot->id, 'quantite' => 2, 'motif' => 'contamine'])
            ->assertCreated();
        $this->assertSame('jete', $lot->fresh()->statut);

        $this->actingAs($this->employe)
            ->postJson('/api/pertes', ['lot_id' => $lot->id, 'quantite' => 0.5, 'motif' => 'erreur'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('lot_id');

        $this->actingAs($this->manager)->deleteJson('/api/pertes/'.Perte::sole()->id)->assertNoContent();
        $this->assertSame('actif', $lot->fresh()->statut);
    }

    public function test_batch_quantity_cannot_drop_below_recorded_losses(): void
    {
        $lot = Lot::factory()->create(['quantite' => 5]);
        Perte::factory()->create(['lot_id' => $lot->id, 'quantite' => 3]);

        $this->actingAs($this->manager)
            ->putJson("/api/lots/{$lot->id}", ['produit_id' => $lot->produit_id, 'quantite' => 2, 'prepare_le' => now()->toIso8601String()])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('quantite');
    }
}
