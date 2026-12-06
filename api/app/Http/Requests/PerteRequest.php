<?php

namespace App\Http\Requests;

use App\Models\Lot;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class PerteRequest extends FormRequest
{
    // Authorization is checked with policies in the controllers.
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
            'quantite' => ['required', 'numeric', 'gt:0'],
            'motif' => ['required', Rule::in(['expire', 'contamine', 'erreur', 'autre'])],
            'note' => ['nullable', 'string', 'max:255'],
        ];

        // A loss stays attached to its batch: lot_id is only accepted on creation.
        return $this->route('perte') ? $rules : ['lot_id' => ['required', 'integer', 'exists:lots,id']] + $rules;
    }

    /** A loss cannot exceed what is left of the batch, and new losses only go on active batches. */
    public function after(): array
    {
        return [function (Validator $validator) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }
            $perte = $this->route('perte');
            $lot = $perte ? $perte->lot : Lot::find($this->input('lot_id'));

            if (! $perte && $lot->statut !== 'actif') {
                $validator->errors()->add('lot_id', 'Ce lot n\'est plus actif.');

                return;
            }
            $disponible = $lot->quantiteRestante() + ($perte ? (float) $perte->quantite : 0);
            if ((float) $this->input('quantite') > $disponible) {
                $validator->errors()->add('quantite', "La perte dépasse la quantité restante du lot ($disponible).");
            }
        }];
    }
}
