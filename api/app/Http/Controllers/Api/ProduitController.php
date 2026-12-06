<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProduitRequest;
use App\Http\Resources\ProduitResource;
use App\Models\Produit;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class ProduitController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Produit::class);

        return ProduitResource::collection(Produit::with('categorie')->withCount(['lots', 'lots as lots_actifs_count' => fn ($q) => $q->where('statut', 'actif')])->orderBy('nom')->get());
    }

    public function store(ProduitRequest $request): ProduitResource
    {
        Gate::authorize('create', Produit::class);

        return new ProduitResource(Produit::create($request->validated())->load('categorie'));
    }

    public function update(ProduitRequest $request, Produit $produit): ProduitResource
    {
        Gate::authorize('update', $produit);
        $produit->update($request->validated());

        return new ProduitResource($produit->load('categorie'));
    }

    public function destroy(Produit $produit): Response
    {
        Gate::authorize('delete', $produit);
        $produit->delete();

        return response()->noContent();
    }
}
