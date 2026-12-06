<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Perte extends Model
{
    use HasFactory;

    protected $fillable = ['lot_id', 'user_id', 'quantite', 'motif', 'note'];

    protected function casts(): array
    {
        return ['quantite' => 'decimal:2'];
    }

    public function lot(): BelongsTo
    {
        return $this->belongsTo(Lot::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
