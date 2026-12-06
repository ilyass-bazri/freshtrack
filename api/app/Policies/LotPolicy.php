<?php

namespace App\Policies;

use App\Models\User;

class LotPolicy extends ManagerWritesPolicy
{
    /** Kitchen staff log the batches they prepare. */
    public function create(User $user): bool
    {
        return true;
    }

    /** Kitchen staff mark a batch as used ("consommé"). */
    public function changerStatut(User $user): bool
    {
        return true;
    }
}
