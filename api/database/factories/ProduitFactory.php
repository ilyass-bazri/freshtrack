<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<\App\Models\Produit>
 */
class ProduitFactory extends Factory
{
    public function definition(): array
    {
        return [
            'categorie_id' => \App\Models\Categorie::factory(),
            'nom' => fake()->unique()->words(2, true),
            'unite' => fake()->randomElement(['kg', 'litre', 'piece', 'bac']),
            'duree_conservation_heures' => 72,
        ];
    }
}
