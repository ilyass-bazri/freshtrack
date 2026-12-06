<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class LotRequest extends FormRequest
{
    // Authorization is checked with policies in the controllers.
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'produit_id' => ['required', 'integer', 'exists:produits,id'],
            'quantite' => ['required', 'numeric', 'gt:0', 'max:9999'],
            'prepare_le' => ['required', 'date'],
        ];
    }

    /** On update, the quantity cannot drop below what was already recorded as lost. */
    public function after(): array
    {
        return [function (Validator $validator) {
            $lot = $this->route('lot');
            if ($lot && ! $validator->errors()->has('quantite') && (float) $this->input('quantite') < (float) $lot->pertes()->sum('quantite')) {
                $validator->errors()->add('quantite', 'La quantité ne peut pas être inférieure aux pertes déjà enregistrées.');
            }
        }];
    }
}
