<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProduitRequest extends FormRequest
{
    // Authorization is checked with policies in the controllers.
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'categorie_id' => ['required', 'integer', 'exists:categories,id'],
            'nom' => ['required', 'string', 'max:100', Rule::unique('produits', 'nom')->ignore($this->route('produit'))],
            'unite' => ['required', Rule::in(['kg', 'litre', 'piece', 'bac'])],
            'duree_conservation_heures' => ['required', 'integer', 'min:1', 'max:8760'],
        ];
    }
}
