<?php

namespace App\Policies;

use App\Models\User;

class PertePolicy extends ManagerWritesPolicy
{
    /** Kitchen staff record losses themselves. */
    public function create(User $user): bool
    {
        return true;
    }
}
