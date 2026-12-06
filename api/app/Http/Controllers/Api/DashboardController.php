<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\LotResource;
use App\Models\Lot;
use App\Models\Produit;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class DashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        Gate::authorize('viewAny', Lot::class);

        $maintenant = now();
        $bientot = $maintenant->copy()->addHours(Lot::BIENTOT_HEURES);
        $actifs = Lot::where('statut', 'actif');

        // Active batches already expired or expiring within 24h, most urgent first.
        $aSurveiller = (clone $actifs)->where('expire_le', '<=', $maintenant->copy()->addDay())
            ->with(['produit', 'user'])->withSum('pertes', 'quantite')
            ->orderBy('expire_le')->get();

        $pertesParProduit = Produit::withSum(
            ['pertes as quantite_perdue' => fn ($q) => $q->where('pertes.created_at', '>=', $maintenant->copy()->subDays(30))],
            'quantite'
        )->get()
            ->filter(fn (Produit $p) => $p->quantite_perdue > 0)
            ->sortByDesc('quantite_perdue')
            ->map(fn (Produit $p) => ['produit' => $p->nom, 'unite' => $p->unite, 'quantite' => (float) $p->quantite_perdue])
            ->values();

        return response()->json([
            'compteurs' => [
                'expire' => (clone $actifs)->where('expire_le', '<', $maintenant)->count(),
                'bientot' => (clone $actifs)->whereBetween('expire_le', [$maintenant, $bientot])->count(),
                'frais' => (clone $actifs)->where('expire_le', '>', $bientot)->count(),
            ],
            'a_surveiller' => LotResource::collection($aSurveiller),
            'pertes_30_jours' => $pertesParProduit,
        ]);
    }
}
