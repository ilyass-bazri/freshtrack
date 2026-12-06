<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<\App\Models\Lot>
 */
class LotFactory extends Factory
{
    public function definition(): array
    {
        return [
            'produit_id' => \App\Models\Produit::factory(),
            'quantite' => 5,
            'prepare_le' => now(),
            'statut' => 'actif',
        ];
    }
}
