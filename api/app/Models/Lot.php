<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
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

    /** List views of the batches page, also accepted by GET /api/lots?filtre=. */
    public const FILTRES = ['actifs', 'expire', 'bientot', 'frais', 'consomme', 'jete'];

    // expire_le is not fillable: it is always computed from the product's shelf life.
    protected $fillable = ['produit_id', 'user_id', 'quantite', 'prepare_le', 'statut'];

    // Mirrors the column default so a freshly created batch is serialized as "actif".
    protected $attributes = ['statut' => 'actif'];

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

    /** Quantity left after the recorded losses (uses withSum when it was loaded). */
    public function quantiteRestante(): float
    {
        $pertes = $this->pertes_sum_quantite ?? $this->pertes()->sum('quantite');

        return round((float) $this->quantite - (float) $pertes, 2);
    }

    /** A batch with nothing left is thrown away ("jete"); it becomes active again if a loss is corrected. */
    public function synchroniserStatut(): void
    {
        $reste = $this->quantiteRestante();

        if ($reste <= 0 && $this->statut === 'actif') {
            $this->update(['statut' => 'jete']);
        } elseif ($reste > 0 && $this->statut === 'jete') {
            $this->update(['statut' => 'actif']);
        }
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

    /** Same rules as the etat accessor, in SQL, so lists can be filtered and counted before pagination. */
    public function scopeFiltre(Builder $query, ?string $filtre): void
    {
        $maintenant = now();
        $bientot = $maintenant->copy()->addHours(self::BIENTOT_HEURES);

        match ($filtre) {
            'actifs' => $query->where('statut', 'actif'),
            'expire' => $query->where('statut', 'actif')->where('expire_le', '<', $maintenant),
            'bientot' => $query->where('statut', 'actif')->whereBetween('expire_le', [$maintenant, $bientot]),
            'frais' => $query->where('statut', 'actif')->where('expire_le', '>', $bientot),
            'consomme', 'jete' => $query->where('statut', $filtre),
            default => null,
        };
    }

    /** Batches whose product name contains the text. */
    public function scopeRecherche(Builder $query, ?string $texte): void
    {
        if ($texte) {
            $query->whereHas('produit', fn (Builder $p) => $p->where('nom', 'like', "%{$texte}%"));
        }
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
