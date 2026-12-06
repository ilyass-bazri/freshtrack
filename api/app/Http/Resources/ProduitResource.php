<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProduitResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'categorie_id' => $this->categorie_id,
            'categorie' => $this->whenLoaded('categorie', fn () => $this->categorie->nom),
            'nom' => $this->nom,
            'unite' => $this->unite,
            'duree_conservation_heures' => $this->duree_conservation_heures,
            'lots_count' => $this->whenCounted('lots'),
            'lots_actifs' => $this->whenCounted('lots_actifs'),
        ];
    }
}
