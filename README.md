# FreshTrack

Shelf-life tracking for restaurant ingredients, built to cut food waste. Kitchen staff log each prepared batch and print its label, the API computes when it expires, and the manager sees what must be used or thrown away now, which products are wasted most, and how much is actually used per day.

Laravel 12 REST API + React 19 single-page app, built as the end-of-module project for the "Framework de développement web" course (ISMAGI). The interface is in French.

![Dashboard](docs/screenshots/tableau-de-bord.png)

## Features
- **Login with Sanctum tokens** and two roles: `manager` (gérant) and `employee` (employé).
- **Catalogue:** categories and products, each product with a unit and a shelf life in hours (manager only). The product list shows how many batches of each are in the kitchen right now.
- **Batches (lots):** any user logs a prepared batch; the server computes `expire_le = prepare_le + shelf life`. Each active batch is shown as *frais*, *bientôt* (expires within 6 h) or *expiré*. One click marks a batch as consumed, with an "Annuler" (undo) button in the confirmation. "Refaire" opens a new batch prefilled from an old one, and after saving, the confirmation offers to print its label. Press **N** anywhere to log a new batch.
- **Morning check (contrôle du matin):** every batch still in the kitchen on one screen, grouped expired / expiring soon / fresh. Each one is ticked as still good, marked as used, or thrown away in one click (the loss is declared for what is left). All expired batches can be thrown away at once, in a single database transaction.
- **Long lists stay fast:** batches and losses are paginated on the server (20 per page), with a product-name search and per-view counts computed in SQL.
- **Losses (pertes):** any user declares a loss on an active batch, picking the reason with one tap. A loss can't exceed what is left in the batch; when nothing is left, the batch is marked *jeté* automatically.
- **Dashboard:** refreshes every minute (it stays open on the kitchen PC), warns when expired batches are still in the kitchen, and shows batch counts by state, the batches expired or expiring in the next 24 h (most urgent first), and losses per product over the last 30 days.
- **Statistics (manager only):** share of finished batches that ended in the bin, losses per day and by reason, and a per-product waste rate (lost ÷ prepared) over 7, 30 or 90 days, compared with the period just before. The per-product table exports to CSV for Excel.
- **Prep suggestion:** for each product, the average quantity actually used per day (prepared − lost, on consumed batches). Products losing 20 % or more get the advice to prepare smaller batches more often.
- **Printable prep label:** one 100 × 62 mm label per batch (product, use-by date, prepared at, quantity, author) from the browser print dialog, replacing hand-written stickers. Several copies at once when a batch is split into several containers.
- **Safe deletes:** deleting a category or product still in use returns `409 Conflict` with a readable message instead of a database error.
- Every screen has loading, empty and error states; forms show validation messages in French next to each field. Responsive from 375 px.

## Stack
| Layer | Tools |
|---|---|
| API | PHP 8.2, Laravel 12, Sanctum, Eloquent, Form Requests, API Resources, Policies |
| Database | MySQL / MariaDB (XAMPP); SQLite in memory for tests |
| Frontend | React 19 (JSX), Vite 8, react-router 7, Tailwind CSS 4 |
| Tests | PHPUnit feature tests (31), Vitest + Testing Library component tests (5), a self-check for the date/quantity formatters, oxlint |

## Architecture
```mermaid
flowchart LR
    B[Browser] -->|localhost:5173| W[React SPA<br/>api/client.js adds the Bearer token]
    W -->|/api/* via Vite proxy| A[Laravel API<br/>auth:sanctum → controllers → Form Requests / Policies]
    A --> M[Eloquent models<br/>business rules]
    M --> D[(MySQL)]
```

- Controllers stay thin: validation lives in Form Requests, authorization in Policies, JSON shape in API Resources.
- Business rules live in the models: `Lot` computes its expiry on `saving` and exposes the `etat` accessor; `Perte` events keep the batch status in sync.
- Lists eager-load their relations (`with`, `withCount`, `withSum`) to avoid N+1 queries.

## Data model
![Data model](docs/diagrams/erd.png)

## API
All routes are under `/api` and return JSON. Send `Accept: application/json` and, except for login, `Authorization: Bearer <token>`.

| Method | Route | Who |
|---|---|---|
| POST | `/login` (rate limited: 6/min) | public |
| GET | `/me` · POST `/logout` | logged in |
| GET | `/dashboard` | logged in |
| GET | `/statistiques?jours=7|30|90` | manager |
| GET | `/categories`, `/produits`, `/lots/{id}` · `/lots?filtre=actifs|expire|bientot|frais|consomme|jete&q=&page=&per_page=` · `/pertes?q=&page=` (paginated) | logged in |
| POST | `/lots`, `/pertes`, `/lots/jeter-expires` · PATCH `/lots/{id}/statut` | manager + employee |
| POST / PUT / DELETE | `/categories`, `/produits` | manager |
| PUT / DELETE | `/lots/{id}`, `/pertes/{id}` | manager |

Errors: `401` not logged in, `403` wrong role, `404`, `409` delete of a used item, `422` validation (French messages), `429` too many login attempts.

A Postman collection is in [`docs/FreshTrack.postman_collection.json`](docs/FreshTrack.postman_collection.json): run **Login** first, it stores the token for the other requests.

## Run locally (Windows + XAMPP)
Requirements: PHP 8.2+, Composer, Node 20.19+, XAMPP (MySQL).

1. Start MySQL in the XAMPP control panel and create an empty database named `freshtrack` (phpMyAdmin).
2. API:
   ```powershell
   cd api
   composer install
   copy .env.example .env
   php artisan key:generate
   php artisan migrate --seed
   php artisan serve
   ```
3. Frontend, in a second terminal:
   ```powershell
   cd web
   npm install
   npm run dev
   ```
4. Open http://localhost:5173. Vite forwards `/api` to Laravel on port 8000.

Demo accounts created by the seeder (password `password`, demo only):

| Role | Email |
|---|---|
| Manager | `manager@freshtrack.test` |
| Employee | `employe@freshtrack.test` |

`php artisan migrate:fresh --seed` resets the demo data, including eight weeks of finished batches and losses for the statistics page. Expiry dates are relative to the moment you seed, so re-seed before a demo.

> The npm scripts call `node node_modules/vite/bin/vite.js` directly because npm's Windows launchers break when the folder path contains `&`.

## Tests
```powershell
cd api
php artisan test
```
31 feature tests: login/logout, 401/403 by role, CRUD with validation, expiry computation, loss limits, the 409 on a used parent, the dashboard figures, the statistics (figures on known data, previous-period comparison, period filter, manager-only access), the per-product batch counts, server-side pagination, filters and search, and the morning-check bulk discard.

```powershell
cd web
npm test
npm run check
npm run lint
```

## Screenshots
| Statistics | Waste per product and prep suggestion |
|---|---|
| ![Statistics](docs/screenshots/statistiques.png) | ![Waste per product](docs/screenshots/statistiques-produits.png) |

| Morning check | |
|---|---|
| ![Morning check](docs/screenshots/controle.png) | |

| Batches | New batch |
|---|---|
| ![Batches](docs/screenshots/lots.png) | ![New batch](docs/screenshots/lots-nouveau.png) |
| **Losses** | **Products** |
| ![Losses](docs/screenshots/pertes.png) | ![Products](docs/screenshots/produits.png) |
| **Printable label** | **Login** |
| ![Printable label](docs/screenshots/etiquette.png) | ![Login](docs/screenshots/connexion.png) |
| **Mobile (employee)** | |
| <img src="docs/screenshots/mobile-tableau-de-bord.png" alt="Mobile dashboard" width="260"> | |

The functional specification (cahier des charges, in French) is in [`docs/cahier-des-charges.pdf`](docs/cahier-des-charges.pdf).

## Limitations
- Runs locally only: no deployment, no Docker.
- The token is kept in `localStorage`; a real deployment should switch to Sanctum's cookie-based SPA authentication.
- No user-management screen: accounts come from the seeder.
- Frontend tests cover the key flows only (toast undo, morning check, server-side list paging and search); no end-to-end browser tests yet.
- No OpenAPI/Swagger spec; the API is documented by the table above and the Postman collection.
- Labels print through the browser dialog (sized for a 100 × 62 mm label roll); there is no direct thermal-printer driver.
- "Still good" ticks on the morning check live in the page only; no history of checks is stored.
- Statistics are aggregated in PHP, which is fine for one restaurant; a long history would need SQL aggregation.
