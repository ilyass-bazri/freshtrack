<?php

use Illuminate\Database\QueryException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        //
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Deleting a row still referenced by a restrictOnDelete foreign key: answer 409 instead of 500.
        $exceptions->render(function (QueryException $e, Request $request) {
            if ($request->isMethod('delete') && $request->expectsJson() && $e->getCode() === '23000') {
                return response()->json(['message' => 'Suppression impossible : cet élément est encore utilisé.'], 409);
            }
        });
    })->create();
