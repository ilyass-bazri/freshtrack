<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class Produit extends Model
{
    use HasFactory;

    protected $fillable = ['categorie_id', 'nom', 'unite', 'duree_conservation_heures'];

    protected function casts(): array
    {
        return ['duree_conservation_heures' => 'integer'];
    }

    public function categorie(): BelongsTo
    {
        return $this->belongsTo(Categorie::class);
    }

    public function lots(): HasMany
    {
        return $this->hasMany(Lot::class);
    }

    public function pertes(): HasManyThrough
    {
        return $this->hasManyThrough(Perte::class, Lot::class);
    }
}
