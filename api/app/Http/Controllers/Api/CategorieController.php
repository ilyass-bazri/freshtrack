<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CategorieRequest;
use App\Http\Resources\CategorieResource;
use App\Models\Categorie;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class CategorieController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Categorie::class);

        return CategorieResource::collection(Categorie::withCount('produits')->orderBy('nom')->get());
    }

    public function store(CategorieRequest $request): CategorieResource
    {
        Gate::authorize('create', Categorie::class);

        return new CategorieResource(Categorie::create($request->validated()));
    }

    public function update(CategorieRequest $request, Categorie $categorie): CategorieResource
    {
        Gate::authorize('update', $categorie);
        $categorie->update($request->validated());

        return new CategorieResource($categorie);
    }

    public function destroy(Categorie $categorie): Response
    {
        Gate::authorize('delete', $categorie);
        $categorie->delete();

        return response()->noContent();
    }
}
