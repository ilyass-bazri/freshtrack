<?php

use App\Http\Controllers\Api\AssistantController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategorieController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\LotController;
use App\Http\Controllers\Api\PerteController;
use App\Http\Controllers\Api\ProduitController;
use App\Http\Controllers\Api\StatistiqueController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:6,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/dashboard', DashboardController::class);
    Route::get('/statistiques', StatistiqueController::class);
    Route::post('/assistant', AssistantController::class)->middleware('throttle:10,1');

    Route::apiResource('categories', CategorieController::class)->parameters(['categories' => 'categorie'])->except('show');
    Route::apiResource('produits', ProduitController::class)->except('show');
    Route::post('/lots/jeter-expires', [LotController::class, 'jeterExpires']);
    Route::apiResource('lots', LotController::class);
    Route::patch('/lots/{lot}/statut', [LotController::class, 'changerStatut']);
    Route::apiResource('pertes', PerteController::class)->except('show');
});
