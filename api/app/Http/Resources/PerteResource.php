<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PerteResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'lot_id' => $this->lot_id,
            'produit' => $this->whenLoaded('lot', fn () => $this->lot->produit->nom),
            'unite' => $this->whenLoaded('lot', fn () => $this->lot->produit->unite),
            'declare_par' => $this->whenLoaded('user', fn () => $this->user?->name),
            'quantite' => (float) $this->quantite,
            'motif' => $this->motif,
            'note' => $this->note,
            'declare_le' => $this->created_at,
        ];
    }
}
