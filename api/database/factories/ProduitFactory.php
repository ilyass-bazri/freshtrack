<?php

namespace Database\Factories;

use App\Models\Categorie;
use App\Models\Produit;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Produit>
 */
class ProduitFactory extends Factory
{
    public function definition(): array
    {
        return [
            'categorie_id' => Categorie::factory(),
            'nom' => fake()->unique()->words(2, true),
            'unite' => fake()->randomElement(['kg', 'litre', 'piece', 'bac']),
            'duree_conservation_heures' => 72,
        ];
    }
}
