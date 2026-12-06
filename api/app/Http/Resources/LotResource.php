<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LotResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'produit_id' => $this->produit_id,
            'produit' => $this->whenLoaded('produit', fn () => $this->produit->nom),
            'unite' => $this->whenLoaded('produit', fn () => $this->produit->unite),
            'prepare_par' => $this->whenLoaded('user', fn () => $this->user?->name),
            'quantite' => (float) $this->quantite,
            'quantite_restante' => $this->quantiteRestante(),
            'prepare_le' => $this->prepare_le,
            'expire_le' => $this->expire_le,
            'statut' => $this->statut,
            'etat' => $this->etat,
        ];
    }
}
