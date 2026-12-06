<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Lot;
use App\Models\Perte;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/**
 * Waste statistics for the manager. Quantities are never summed across products
 * (units differ: kg, litre, piece, bac), so global figures are counts.
 */
class StatistiqueController extends Controller
{
    /** A product losing at least this share of what was prepared gets the "prepare less" advice. */
    public const SEUIL_GASPILLAGE = 20;

    public function __invoke(Request $request): JsonResponse
    {
        Gate::authorize('voir-statistiques');
        $jours = (int) ($request->validate(['jours' => 'sometimes|in:7,30,90'])['jours'] ?? 30);
        $debut = now()->subDays($jours)->startOfDay();

        // shortcut: aggregated in PHP (portable between MySQL and SQLite tests); move to SQL GROUP BY if history reaches tens of thousands of rows.
        $lots = Lot::with('produit')->withSum('pertes', 'quantite')->where('prepare_le', '>=', $debut)->get();
        $pertes = Perte::where('created_at', '>=', $debut)->get(['motif', 'created_at']);

        $termines = $lots->whereIn('statut', ['consomme', 'jete']);
        $jetes = $lots->where('statut', 'jete')->count();
        // Same length of time just before, to say whether waste goes up or down.
        $precedents = Lot::whereIn('statut', ['consomme', 'jete'])
            ->where('prepare_le', '>=', $debut->copy()->subDays($jours))->where('prepare_le', '<', $debut)->get(['statut']);

        return response()->json([
            'periode' => ['jours' => $jours, 'debut' => $debut->toDateString()],
            'indicateurs' => [
                'lots_prepares' => $lots->count(),
                'lots_termines' => $termines->count(),
                'lots_jetes' => $jetes,
                'taux_lots_jetes' => $this->taux($jetes, $termines->count()),
                'pertes_declarees' => $pertes->count(),
            ],
            'periode_precedente' => [
                'lots_termines' => $precedents->count(),
                'taux_lots_jetes' => $this->taux($precedents->where('statut', 'jete')->count(), $precedents->count()),
            ],
            'pertes_par_jour' => $this->parJour($pertes, $debut, $jours),
            'pertes_par_motif' => collect(['expire', 'contamine', 'erreur', 'autre'])
                ->map(fn ($m) => ['motif' => $m, 'nombre' => $pertes->where('motif', $m)->count()])
                ->sortByDesc('nombre')->values(),
            'produits' => $lots->groupBy('produit_id')->map(function ($lotsProduit) use ($jours) {
                $prepare = (float) $lotsProduit->sum('quantite');
                $perdu = (float) $lotsProduit->sum('pertes_sum_quantite');
                // Actually used = what consumed batches held minus what was lost from them.
                $consomme = $lotsProduit->where('statut', 'consomme')->sum(fn (Lot $l) => $l->quantiteRestante());
                $taux = $prepare > 0 ? round($perdu / $prepare * 100, 1) : 0;

                return [
                    'produit' => $lotsProduit->first()->produit->nom,
                    'unite' => $lotsProduit->first()->produit->unite,
                    'prepare' => round($prepare, 2),
                    'perdu' => round($perdu, 2),
                    'taux_perte' => $taux,
                    'consomme_par_jour' => round($consomme / $jours, 1),
                    'conseil' => $taux >= self::SEUIL_GASPILLAGE ? 'reduire' : null,
                ];
            })->sortByDesc('taux_perte')->values(),
        ]);
    }

    private function taux(int $jetes, int $termines): float|int
    {
        return $termines ? round($jetes / $termines * 100, 1) : 0;
    }

    /** One entry per calendar day of the period, zero when nothing was lost that day. */
    private function parJour($pertes, $debut, int $jours): array
    {
        $compte = $pertes->countBy(fn (Perte $p) => $p->created_at->toDateString());

        return collect(range(0, $jours))
            ->map(fn ($i) => $debut->copy()->addDays($i)->toDateString())
            ->map(fn ($date) => ['date' => $date, 'nombre' => $compte[$date] ?? 0])
            ->all();
    }
}
