<?php

// French messages for the validation rules this API uses (Laravel falls back to English for any other rule).
return [
    'date' => 'Le champ :attribute doit être une date valide.',
    'email' => 'Le champ :attribute doit être une adresse email valide.',
    'exists' => 'Le champ :attribute sélectionné est invalide.',
    'gt' => [
        'numeric' => 'Le champ :attribute doit être supérieur à :value.',
    ],
    'in' => 'Le champ :attribute sélectionné est invalide.',
    'integer' => 'Le champ :attribute doit être un nombre entier.',
    'max' => [
        'numeric' => 'Le champ :attribute ne peut pas dépasser :max.',
        'string' => 'Le champ :attribute ne peut pas dépasser :max caractères.',
    ],
    'min' => [
        'numeric' => 'Le champ :attribute doit être au moins :min.',
    ],
    'numeric' => 'Le champ :attribute doit être un nombre.',
    'required' => 'Le champ :attribute est obligatoire.',
    'string' => 'Le champ :attribute doit être un texte.',
    'unique' => 'Ce :attribute existe déjà.',

    'attributes' => [
        'categorie_id' => 'catégorie',
        'duree_conservation_heures' => 'durée de conservation',
        'email' => 'email',
        'lot_id' => 'lot',
        'motif' => 'motif',
        'nom' => 'nom',
        'note' => 'note',
        'password' => 'mot de passe',
        'prepare_le' => 'date de préparation',
        'produit_id' => 'produit',
        'quantite' => 'quantité',
        'statut' => 'statut',
        'unite' => 'unité',
    ],
];
