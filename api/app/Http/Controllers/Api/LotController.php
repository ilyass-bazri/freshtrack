<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LotRequest;
use App\Http\Requests\LotStatutRequest;
use App\Http\Resources\LotResource;
use App\Models\Lot;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class LotController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Lot::class);

        // shortcut: no pagination, fine for one restaurant's volume; paginate if lists grow past a few hundred rows.
        $lots = Lot::with(['produit', 'user'])->withSum('pertes', 'quantite')->orderBy('expire_le')->get();

        return LotResource::collection($lots);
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
