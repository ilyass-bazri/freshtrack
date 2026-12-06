<?php

namespace Database\Factories;

use App\Models\Lot;
use App\Models\Produit;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Lot>
 */
class LotFactory extends Factory
{
    public function definition(): array
    {
        return [
            'produit_id' => Produit::factory(),
            'quantite' => 5,
            'prepare_le' => now(),
            'statut' => 'actif',
        ];
    }
}
