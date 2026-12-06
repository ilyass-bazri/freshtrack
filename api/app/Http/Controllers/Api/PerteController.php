<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PerteRequest;
use App\Http\Resources\PerteResource;
use App\Models\Perte;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class PerteController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Perte::class);

        return PerteResource::collection(Perte::with(['lot.produit', 'user'])->latest()->get());
    }

    public function store(PerteRequest $request): PerteResource
    {
        Gate::authorize('create', Perte::class);
        $perte = $request->user()->pertes()->create($request->validated());

        return new PerteResource($perte->load(['lot.produit', 'user']));
    }

    public function update(PerteRequest $request, Perte $perte): PerteResource
    {
        Gate::authorize('update', $perte);
        $perte->update($request->validated());

        return new PerteResource($perte->load(['lot.produit', 'user']));
    }

    public function destroy(Perte $perte): Response
    {
        Gate::authorize('delete', $perte);
        $perte->delete();

        return response()->noContent();
    }
}
