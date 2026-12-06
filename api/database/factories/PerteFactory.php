<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<\App\Models\Perte>
 */
class PerteFactory extends Factory
{
    public function definition(): array
    {
        return [
            'lot_id' => \App\Models\Lot::factory(),
            'quantite' => 1,
            'motif' => 'erreur',
        ];
    }
}
