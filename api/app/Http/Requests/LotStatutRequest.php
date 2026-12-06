<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LotStatutRequest extends FormRequest
{
    // Authorization is checked with policies in the controllers.
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        // "jete" is never set by hand: it follows from the recorded losses.
        return ['statut' => ['required', Rule::in(['actif', 'consomme'])]];
    }
}
