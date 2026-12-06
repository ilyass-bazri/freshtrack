<?php

namespace Database\Factories;

use App\Models\Lot;
use App\Models\Perte;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Perte>
 */
class PerteFactory extends Factory
{
    public function definition(): array
    {
        return [
            'lot_id' => Lot::factory(),
            'quantite' => 1,
            'motif' => 'erreur',
        ];
    }
}
