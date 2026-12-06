<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LotRequest;
use App\Http\Requests\LotStatutRequest;
use App\Http\Resources\LotResource;
use App\Models\Lot;
use App\Models\Perte;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class LotController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Lot::class);
        $params = $request->validate([
            'filtre' => ['sometimes', Rule::in(Lot::FILTRES)],
            'q' => 'sometimes|nullable|string|max:100',
            'per_page' => 'sometimes|integer|min:1|max:100',
        ]);
        $filtre = $params['filtre'] ?? null;
        $recherche = Lot::query()->recherche($params['q'] ?? null);

        // One count per view, for the filter buttons (they follow the search, not the page).
        $compteurs = collect(Lot::FILTRES)->mapWithKeys(fn (string $f) => [$f => $recherche->clone()->filtre($f)->count()]);

        $lots = $recherche->clone()->filtre($filtre)->with(['produit', 'user'])->withSum('pertes', 'quantite')
            ->orderBy('expire_le', in_array($filtre, ['consomme', 'jete']) ? 'desc' : 'asc')->orderBy('id')
            ->paginate($params['per_page'] ?? 20)->withQueryString();

        return LotResource::collection($lots)->additional(['compteurs' => $compteurs]);
    }

    /** Morning check: throws away what is left of every active batch past its date, as one "expire" loss each. */
    public function jeterExpires(Request $request): JsonResponse
    {
        Gate::authorize('create', Perte::class);
        $lots = Lot::filtre('expire')->withSum('pertes', 'quantite')->get();

        DB::transaction(fn () => $lots->each(fn (Lot $lot) => $request->user()->pertes()->create([
            'lot_id' => $lot->id, 'quantite' => $lot->quantiteRestante(), 'motif' => 'expire', 'note' => 'Contrôle du matin',
        ])));

        return response()->json(['jetes' => $lots->count()]);
    }

    public function store(LotRequest $request): LotResource
    {
        Gate::authorize('create', Lot::class);
        $lot = $request->user()->lots()->create($request->validated());

        return new LotResource($lot->load(['produit', 'user']));
    }

    /** One batch, used by the printable prep label. */
    public function show(Lot $lot): LotResource
    {
        Gate::authorize('view', $lot);

        return new LotResource($lot->load(['produit', 'user'])->loadSum('pertes', 'quantite'));
    }

    public function update(LotRequest $request, Lot $lot): LotResource
    {
        Gate::authorize('update', $lot);
        $lot->update($request->validated());
        $lot->synchroniserStatut();

        return new LotResource($lot->load(['produit', 'user']));
    }

    public function changerStatut(LotStatutRequest $request, Lot $lot): LotResource
    {
        Gate::authorize('changerStatut', $lot);
        $lot->update($request->validated());

        return new LotResource($lot->load(['produit', 'user']));
    }

    public function destroy(Lot $lot): Response
    {
        Gate::authorize('delete', $lot);
        $lot->delete();

        return response()->noContent();
    }
}
