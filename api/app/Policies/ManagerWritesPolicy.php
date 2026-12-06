<?php

namespace App\Policies;

use App\Models\User;

/** Every signed-in user can read; only a manager can create, update or delete. */
abstract class ManagerWritesPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user): bool
    {
        return true;
    }

    public function create(User $user): bool
    {
        return $user->isManager();
    }

    public function update(User $user): bool
    {
        return $user->isManager();
    }

    public function delete(User $user): bool
    {
        return $user->isManager();
    }
}
