<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

/** Read-only chatbot: answers questions about the kitchen from the dashboard data, through Google Gemini. */
class AssistantController extends Controller
{
    private const CONSIGNE = <<<'TXT'
Tu es l'assistant de FreshTrack, une application de suivi des dates de conservation en cuisine de restaurant.
Réponds en français, court et pratique. Forme : une phrase d'introduction, puis, s'il y a plusieurs éléments,
une liste à puces (une ligne par élément, commençant par « - », 6 lignes maximum). Pas de gras, pas de titres, pas d'astérisques. Nombres à la française (2,5 kg).
Pour les questions sur la cuisine, utilise uniquement les données ci-dessous ; si l'information n'y est pas, dis-le.
Tu ne peux rien modifier : pour agir, indique la page de l'application à utiliser.
Pages : Tableau de bord ; Contrôle du matin (Bon, Consommé, Jeter le reste, Perte, jeter tous les lots expirés) ;
Lots (Nouveau lot ou touche N, Consommé, Refaire, Imprimer l'étiquette) ; Pertes (Déclarer une perte avec un motif) ;
Produits et Catégories (gérant) ; Statistiques (gérant).
États : expiré (date limite dépassée), à utiliser vite (expire dans les 6 heures), frais.
TXT;

    public function __invoke(Request $request, DashboardController $dashboard): JsonResponse
    {
        $request->validate(['message' => ['required', 'string', 'max:500']]);

        $cle = config('services.gemini.key');
        if (! $cle) {
            return $this->erreur('L’assistant n’est pas configuré : la clé Gemini manque dans le fichier .env.');
        }

        $donnees = $dashboard()->getData(true);
        $donnees['a_surveiller'] = collect($donnees['a_surveiller'])->map(fn ($l) => [
            'produit' => $l['produit'], 'reste' => $l['quantite_restante'].' '.$l['unite'], 'limite' => $l['expire_le'], 'etat' => $l['etat'],
        ]);
        $contexte = 'Date et heure : '.now()->format('Y-m-d H:i')."\nRôle de l'utilisateur : "
            .($request->user()->isManager() ? 'gérant' : 'employé')."\nDonnées : ".json_encode($donnees, JSON_UNESCAPED_UNICODE);

        try {
            // Stays under PHP's 60 s limit; Flash-Lite usually answers in about a second.
            $reponse = Http::timeout(30)->withHeaders(['x-goog-api-key' => $cle])
                ->post('https://generativelanguage.googleapis.com/v1beta/models/'.config('services.gemini.model').':generateContent', [
                    'systemInstruction' => ['parts' => [['text' => self::CONSIGNE."\n\n".$contexte]]],
                    'contents' => [['role' => 'user', 'parts' => [['text' => $request->input('message')]]]],
                ]);
        } catch (ConnectionException $e) {
            return $this->erreur(str_contains($e->getMessage(), 'cURL error 28')
                ? 'Gemini met trop de temps à répondre. Réessayez dans un instant.'
                : 'Impossible de joindre Gemini. Vérifiez la connexion Internet puis réessayez.');
        }

        if ($reponse->status() === 429) {
            return $this->erreur('La limite gratuite de Gemini est atteinte. Réessayez dans quelques minutes ou demain.');
        }
        $texte = $reponse->json('candidates.0.content.parts.0.text');
        if ($reponse->failed() || ! $texte) {
            return $this->erreur('Gemini n’a pas pu répondre (erreur '.$reponse->status().'). Réessayez plus tard.');
        }

        return response()->json(['reponse' => trim($texte)]);
    }

    private function erreur(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 503);
    }
}
