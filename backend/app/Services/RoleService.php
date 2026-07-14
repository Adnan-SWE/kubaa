<?php

namespace App\Services;

use Spatie\Permission\Models\Role;

class RoleService
{
    public function getAll(): \Illuminate\Database\Eloquent\Collection
    {
        return Role::where('guard_name', 'api')
            ->with('permissions:id,name')
            ->orderBy('name')
            ->get(['id', 'name']);
    }

    public function create(string $name): Role
    {
        return Role::create(['name' => $name, 'guard_name' => 'api']);
    }

    public function update(Role $role, string $name): Role
    {
        $role->update(['name' => $name]);
        return $role;
    }

    public function delete(Role $role): void
    {
        $role->delete();
    }
}
