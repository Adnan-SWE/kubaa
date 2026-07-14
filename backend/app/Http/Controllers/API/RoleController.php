<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Services\RoleService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Spatie\Permission\Models\Role;

class RoleController extends Controller
{
    use ApiResponse;

    public function __construct(private RoleService $roleService) {}

    /**
     * List all roles with their permissions eager-loaded.
     * Without `with('permissions')` the frontend receives roles that have an
     * empty (or missing) permissions array, which is the root cause of the
     * "0 permissions" display bug and broken pre-selection in the edit modal.
     */
    public function index(): JsonResponse
    {
        abort_unless(auth()->user()->hasPermissionTo('roles.view', 'api'), 403, 'Forbidden');

        // FIX: eager-load permissions so the frontend receives them on first load.
        $roles = Role::with('permissions:id,name')
            ->where('guard_name', 'api')
            ->orderBy('name')
            ->get(['id', 'name']);

        return $this->success($roles);
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless(auth()->user()->hasPermissionTo('roles.create', 'api'), 403, 'Forbidden');

        $request->validate(['name' => 'required|string|unique:roles,name']);
        $role = $this->roleService->create($request->name);

        // Return the new role with its (empty) permissions so the frontend
        // stays consistent with the index shape.
        return $this->success($role->load('permissions'), 'Role created successfully', 201);
    }

    public function show(Role $role): JsonResponse
    {
        abort_unless(auth()->user()->hasPermissionTo('roles.view', 'api'), 403, 'Forbidden');

        // Always include permissions on single-role fetch (used by the
        // permissions modal to pre-select the role's current permissions).
        $role->load('permissions:id,name');
        return $this->success($role);
    }

    public function update(Request $request, Role $role): JsonResponse
    {
        abort_unless(auth()->user()->hasPermissionTo('roles.edit', 'api'), 403, 'Forbidden');

        $request->validate(['name' => 'required|string|unique:roles,name,' . $role->id]);
        $role = $this->roleService->update($role, $request->name);

        return $this->success($role->load('permissions'), 'Role updated successfully');
    }

    public function destroy(Role $role): JsonResponse
    {
        abort_unless(auth()->user()->hasPermissionTo('roles.delete', 'api'), 403, 'Forbidden');

        if ($role->name === 'admin') {
            return $this->error('The admin role cannot be deleted.', 403);
        }

        $this->roleService->delete($role);
        return $this->success(null, 'Role deleted successfully');
    }

    /**
     * Sync a role's permissions.
     *
     * Expects: { "permissions": ["blog.create", "blog.view", ...] }
     * Returns the updated role with its full permission list so the frontend
     * can refresh without a separate GET request.
     */
    public function assignPermissions(Request $request, Role $role): JsonResponse
    {
        abort_unless(auth()->user()->hasPermissionTo('roles.edit', 'api'), 403, 'Forbidden');

        $request->validate([
            'permissions'   => 'required|array',
            'permissions.*' => 'string|exists:permissions,name',
        ]);

        $role->syncPermissions($request->permissions);

        return $this->success(
            $role->load('permissions:id,name'),
            'Permissions assigned successfully'
        );
    }
}