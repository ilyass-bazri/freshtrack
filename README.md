# FreshTrack

Shelf-life tracking for restaurant ingredients: Laravel REST API + React SPA.

> Work in progress. This README is completed at the end of the project.

## Structure
- `api/`: Laravel 12 REST API
- `web/`: React (Vite) single-page app

## Run locally (development)
```powershell
cd api
php artisan serve
```
```powershell
cd web
npm install
npm run dev
```
Open http://localhost:5173. Vite forwards `/api` to Laravel on port 8000.

Note: the npm scripts call `node node_modules/vite/bin/vite.js` directly because npm's Windows launchers break when the folder path contains `&`.
