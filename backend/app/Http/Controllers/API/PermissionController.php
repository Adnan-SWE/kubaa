<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class PermissionController extends Controller
{
    use ApiResponse;

    /**
     * Default role to assign the new permission to.
     * Can be changed or read from .env.
     */
    protected $defaultRole = 'admin';

    /**
     * List all permissions (api guard only).
     */
    public function index(): JsonResponse
    {
        $permissions = Permission::where('guard_name', 'api')
            ->orderBy('name')
            ->get(['id', 'name']);

        return $this->success($permissions);
    }

    /**
     * Create a new permission and automatically assign it to all users
     * who have the specified role (default: admin).
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'name' => 'required|string|unique:permissions,name',
            // Optional role parameter, uses default if omitted
            'role' => 'sometimes|string|exists:roles,name',
        ]);

        // 1. Create the permission
        $permission = Permission::create([
            'name'       => $request->name,
            'guard_name' => 'api',
        ]);

        // 2. Determine the target role
        $roleName = $request->input('role', $this->defaultRole);

        // 3. Get all users with that role and assign the new permission
        $users = User::role($roleName)->get();
        foreach ($users as $user) {
            // givePermissionTo avoids duplicates automatically
            $user->givePermissionTo($permission);
        }

        return $this->success($permission, 'Permission created and assigned to role "' . $roleName . '" users', 201);
    }

    /**
     * Display a single permission.
     */
    public function show(Permission $permission): JsonResponse
    {
        return $this->success($permission);
    }

    /**
     * Update the permission name (existing assignments remain intact).
     */
    public function update(Request $request, Permission $permission): JsonResponse
    {
        $request->validate([
            'name' => 'required|string|unique:permissions,name,' . $permission->id,
        ]);

        $permission->update(['name' => $request->name]);

        return $this->success($permission, 'Permission updated successfully');
    }

    /**
     * Delete a permission (cascade or events remove user assignments).
     */
    public function destroy(Permission $permission): JsonResponse
    {
        $permission->delete();
        return $this->success(null, 'Permission deleted successfully');
    }
}