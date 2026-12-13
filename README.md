# FreshTrack

Suivi des durées de conservation des préparations en cuisine de restaurant, pour réduire le gaspillage. L'équipe enregistre chaque lot préparé et imprime son étiquette, le serveur calcule la date limite, et le gérant voit ce qu'il faut utiliser ou jeter maintenant et quels produits sont le plus gaspillés.

**Projet académique** de fin de module « Framework de développement web » (ISMAGI, cycle d'ingénieur), réalisé seul. Inspiré de mon expérience en cuisine de restaurant, où les dates limites sont souvent écrites à la main. API REST **Laravel 12** + application **React 19**. Interface en français.

<!-- SCREENSHOT : image principale, déjà dans le dépôt -->
![Tableau de bord](docs/screenshots/tableau-de-bord.png)

## Le problème
Les dates limites écrites à la main sur les étiquettes provoquent des erreurs de calcul, des produits périmés oubliés et aucune visibilité sur le gaspillage. FreshTrack remplace ce suivi papier et donne des chiffres de pertes pour mieux préparer.

## Fonctionnalités
- **Connexion par token (Sanctum)** et deux rôles : gérant et employé. Les droits sont vérifiés **dans l'API** (Policies → 403). Connexion limitée à 6 essais par minute.
- **Catalogue** : catégories et produits, avec unité et durée de conservation en heures (gérant seulement).
- **Lots** : la date limite est **calculée par le serveur**. État frais / bientôt (moins de 6 h) / expiré. « Consommé » avec annulation, « Refaire », raccourci clavier **N**, recherche, filtres avec compteurs, **pagination côté serveur** (20 par page).
- **Contrôle du matin** : tous les lots groupés par urgence, une action par lot, et **« jeter tous les lots expirés » en une seule transaction**.
- **Pertes** : motif en un clic. Une perte ne peut pas dépasser la quantité restante (422). Un lot entièrement perdu passe automatiquement à « jeté ».
- **Suppressions sûres** : supprimer une catégorie ou un produit utilisé renvoie **409** avec un message clair.
- **Tableau de bord** rafraîchi chaque minute, alerte sur les lots expirés, pertes par produit sur 30 jours.
- **Statistiques (gérant)** : taux de gaspillage sur 7 / 30 / 90 jours comparé à la période précédente, pertes par jour et par motif, taux par produit, conseil « préparer moins » (≥ 20 % de pertes), **export CSV**.
- **Étiquette imprimable 100 × 62 mm** depuis le navigateur, plusieurs exemplaires possibles.
- **Assistant (chatbot IA)** : un bouton flottant « Assistant » sur toutes les pages. On pose une question en français (« Qu'est-ce qui expire aujourd'hui ? ») et **Google Gemini** répond à partir des données du tableau de bord, avec une phrase d'introduction puis une liste à puces. Lecture seule, 10 questions/min, message clair en français si Gemini ne répond pas ou si la limite gratuite est atteinte.
- États de chargement / vide / erreur partout, messages de validation en français, responsive dès 375 px.

## Technologies
| Couche | Outils |
|---|---|
| API | PHP 8.2, Laravel 12, Sanctum, Eloquent, Form Requests, API Resources, Policies |
| Base de données | MySQL / MariaDB (XAMPP) ; SQLite en mémoire pour les tests |
| Frontend | React 19 (JSX), Vite 8, React Router 7, Tailwind CSS 4 |
| Assistant | API Google Gemini (modèle Flash-Lite, offre gratuite), appelée par Laravel avec le client `Http` |
| Tests | 34 tests PHPUnit (API), 6 tests Vitest + Testing Library (composants), oxlint |

## Architecture
```mermaid
flowchart LR
    B[Navigateur] -->|localhost:5173| W[SPA React<br/>api/client.js ajoute le token Bearer]
    W -->|/api/* via le proxy Vite| A[API Laravel<br/>auth:sanctum → contrôleurs → Form Requests / Policies]
    A --> M[Modèles Eloquent<br/>règles métier]
    M --> D[(MySQL)]
    A -->|POST /api/assistant| G[API Google Gemini]
```
- Contrôleurs légers : validation dans les Form Requests, autorisations dans les Policies, format JSON dans les API Resources.
- Règles métier dans les modèles : `Lot` calcule sa date limite à l'enregistrement, les événements de `Perte` gardent le statut du lot à jour.
- Relations chargées à l'avance (`with`, `withCount`, `withSum`) pour éviter les requêtes N+1.

### Modèle de données
![Modèle de données](docs/diagrams/erd.png)

## API
Toutes les routes sont sous `/api` et renvoient du JSON. Envoyer `Accept: application/json` et, sauf pour la connexion, `Authorization: Bearer <token>`.

| Méthode | Route | Qui |
|---|---|---|
| POST | `/login` (6 essais/min) | public |
| GET | `/me` · POST `/logout` | connecté |
| GET | `/dashboard` | connecté |
| POST | `/assistant` (10 questions/min) | connecté |
| GET | `/statistiques?jours=7\|30\|90` | gérant |
| GET | `/categories`, `/produits`, `/lots/{id}` · `/lots?filtre=…&q=&page=` · `/pertes?q=&page=` | connecté |
| POST | `/lots`, `/pertes`, `/lots/jeter-expires` · PATCH `/lots/{id}/statut` | gérant + employé |
| POST / PUT / DELETE | `/categories`, `/produits` | gérant |
| PUT / DELETE | `/lots/{id}`, `/pertes/{id}` | gérant |

Codes d'erreur : `401` non connecté, `403` mauvais rôle, `404`, `409` suppression d'un élément utilisé, `422` validation, `429` trop d'essais, `503` assistant indisponible.
Collection Postman : [`docs/FreshTrack.postman_collection.json`](docs/FreshTrack.postman_collection.json) (lancer **Login** d'abord, il enregistre le token).

## Lancer en local (Windows + XAMPP)
Prérequis : PHP 8.2+, Composer, Node 20.19+, XAMPP (MySQL).

1. Démarrer MySQL dans XAMPP et créer une base vide `freshtrack` (phpMyAdmin).
2. API :
   ```powershell
   cd api
   composer install
   copy .env.example .env
   php artisan key:generate
   php artisan migrate --seed
   php artisan serve
   ```
   Pour l'assistant : coller une clé Gemini gratuite (https://aistudio.google.com/apikey) dans `api/.env`, ligne `GEMINI_API_KEY=`. Le modèle se change avec `GEMINI_MODEL`. Sans clé, l'application marche, seul l'assistant affiche un message.
3. Frontend, dans un second terminal :
   ```powershell
   cd web
   npm install
   npm run dev
   ```
4. Ouvrir http://localhost:5173. Vite redirige `/api` vers Laravel (port 8000).

Le seeder crée deux comptes de démonstration (gérant et employé) et huit semaines de données de démo. Les identifiants sont dans `api/database/seeders/DatabaseSeeder.php`. `php artisan migrate:fresh --seed` remet les données à zéro.

> Les scripts npm appellent `node node_modules/vite/bin/vite.js` directement, car les lanceurs npm de Windows échouent quand le chemin du dossier contient `&`.

## Tests
```powershell
cd api
php artisan test
```
34 tests : connexion, 401/403 selon le rôle, CRUD avec validation, calcul de la date limite, limite des pertes, 409, chiffres du tableau de bord et des statistiques, pagination, filtres, recherche, « jeter les expirés », assistant (réponse de Gemini simulée, aucune clé nécessaire).

```powershell
cd web
npm test
npm run lint
```

## Captures d'écran
<!-- SCREENSHOTS : toutes déjà dans docs/screenshots/ (données de démo uniquement) -->
| Statistiques | Pertes par produit et conseil de préparation |
|---|---|
| ![Statistiques](docs/screenshots/statistiques.png) | ![Pertes par produit](docs/screenshots/statistiques-produits.png) |
| **Contrôle du matin** | **Étiquette imprimable** |
| ![Contrôle du matin](docs/screenshots/controle.png) | ![Étiquette](docs/screenshots/etiquette.png) |
| **Lots** | **Nouveau lot** |
| ![Lots](docs/screenshots/lots.png) | ![Nouveau lot](docs/screenshots/lots-nouveau.png) |
| **Assistant (chatbot)** | **Mobile (employé)** |
| ![Assistant](docs/screenshots/assistant.png) | <img src="docs/screenshots/mobile-tableau-de-bord.png" alt="Tableau de bord mobile" width="260"> |

Cahier des charges (en français) : [`docs/cahier-des-charges.pdf`](docs/cahier-des-charges.pdf).

## Limites
- Fonctionne en local uniquement : pas de déploiement, pas de Docker, pas de CI.
- Pas d'utilisateurs réels : données de démonstration.
- Le token est stocké dans `localStorage` ; un vrai déploiement devrait passer à l'authentification SPA par cookie de Sanctum.
- Pas d'écran de gestion des utilisateurs : les comptes viennent du seeder.
- L'assistant a besoin d'Internet et d'une clé Gemini ; l'offre gratuite limite le nombre de questions par jour et Google peut utiliser les questions pour améliorer ses modèles (données de démo uniquement). Pas d'historique de conversation.
- Pas de spécification OpenAPI ; l'API est documentée par le tableau ci-dessus et la collection Postman.

## Auteur
Ilyass Bazri — [LinkedIn](https://www.linkedin.com/in/ilyass-bazri) · bazriilyass717@gmail.com
