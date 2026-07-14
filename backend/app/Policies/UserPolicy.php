<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function viewAny(User $authUser): bool
    {
        return $authUser->hasPermissionTo('team.view', 'api');
    }

    public function view(User $authUser, User $user): bool
    {
        return $authUser->hasPermissionTo('team.view', 'api');
    }

    public function create(User $authUser): bool
    {
        return $authUser->hasPermissionTo('team.create', 'api');
    }

    public function update(User $authUser, User $user): bool
    {
        return $authUser->hasPermissionTo('team.edit', 'api');
    }

    public function delete(User $authUser, User $user): bool
    {
        return $authUser->hasPermissionTo('team.delete', 'api')
            && $authUser->id !== $user->id;
    }
}