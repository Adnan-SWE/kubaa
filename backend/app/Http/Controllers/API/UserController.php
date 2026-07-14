<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Http\Requests\User\StoreUserRequest;
use App\Http\Requests\User\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\UserService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    use ApiResponse;

    public function __construct(private UserService $userService) {}

    /**
     * List all users (Team module) — requires team.view
     */
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', User::class);

        $paginator = $this->userService->getAll($request->all());

        return response()->json([
            'data' => UserResource::collection($paginator->items()),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page'    => $paginator->lastPage(),
                'per_page'     => $paginator->perPage(),
                'total'        => $paginator->total(),
            ],
        ]);
    }

    /**
     * Create a new team member — requires team.create
     */
    public function store(StoreUserRequest $request): JsonResponse
    {
        $this->authorize('create', User::class);

        $user = $this->userService->create($request->validated());
        return $this->success(new UserResource($user), 'Team member created successfully', 201);
    }

    /**
     * Show a single team member — requires team.view
     */
    public function show(User $user): JsonResponse
    {
        $this->authorize('view', $user);

        $user->load('roles.permissions');
        return $this->success(new UserResource($user));
    }

    /**
     * Update a team member — requires team.edit
     */
    public function update(UpdateUserRequest $request, User $user): JsonResponse
    {
        $this->authorize('update', $user);

        $user = $this->userService->update($user, $request->validated());
        return $this->success(new UserResource($user), 'Team member updated successfully');
    }

    /**
     * Delete a team member — requires team.delete
     */
    public function destroy(User $user): JsonResponse
    {
        $this->authorize('delete', $user);

        // Prevent self-deletion
        if ($user->id === auth()->id()) {
            return $this->error('You cannot delete your own account.', 403);
        }

        $this->userService->delete($user);
        return $this->success(null, 'Team member deleted successfully');
    }

    /**
     * Assign a role to a team member — requires team.edit
     */
    public function assignRole(Request $request, User $user): JsonResponse
    {
        $this->authorize('update', $user);

        $request->validate(['role' => 'required|string|exists:roles,name']);
        $user->syncRoles([$request->role]);

        return $this->success(
            new UserResource($user->load('roles')),
            'Role assigned successfully'
        );
    }

    /**
     * Toggle user active status — requires team.edit
     */
    public function toggleStatus(User $user): JsonResponse
    {
        $this->authorize('update', $user);

        if ($user->id === auth()->id()) {
            return $this->error('You cannot deactivate your own account.', 403);
        }

        $user->update(['is_active' => !$user->is_active]);
        $status = $user->is_active ? 'activated' : 'deactivated';

        return $this->success(
            new UserResource($user->load('roles')),
            "User {$status} successfully"
        );
    }
}