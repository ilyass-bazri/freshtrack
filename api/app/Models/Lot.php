<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Lot extends Model
{
    use HasFactory;

    /** A batch is "bientot" (expiring soon) when it expires within this many hours. */
    public const BIENTOT_HEURES = 6;

    // expire_le is not fillable: it is always computed from the product's shelf life.
    protected $fillable = ['produit_id', 'user_id', 'quantite', 'prepare_le', 'statut'];

    protected function casts(): array
    {
        return [
            'quantite' => 'decimal:2',
            'prepare_le' => 'datetime',
            'expire_le' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (Lot $lot) {
            if ($lot->isDirty(['produit_id', 'prepare_le']) || ! $lot->expire_le) {
                $heures = Produit::findOrFail($lot->produit_id)->duree_conservation_heures;
                $lot->expire_le = $lot->prepare_le->copy()->addHours($heures);
            }
        });
    }

    /** frais | bientot | expire for active batches, null once used or thrown away. */
    protected function etat(): Attribute
    {
        return Attribute::get(function () {
            if ($this->statut !== 'actif') {
                return null;
            }
            if ($this->expire_le->isPast()) {
                return 'expire';
            }

            return $this->expire_le->lte(now()->addHours(self::BIENTOT_HEURES)) ? 'bientot' : 'frais';
        });
    }

    public function produit(): BelongsTo
    {
        return $this->belongsTo(Produit::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function pertes(): HasMany
    {
        return $this->hasMany(Perte::class);
    }
}
