<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class ProfileController extends Controller
{
    use ApiResponse;

    /**
     * GET /api/admin/profile
     */
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return $this->error('Unauthenticated.', 401);
        }

        return $this->success(new UserResource($user->load('roles.permissions')));
    }

    /**
     * POST /api/admin/profile/update
     * PUT  /api/profile               (legacy alias used by MainLayout modals)
     */
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return $this->error('Unauthenticated.', 401);
        }

        $validated = $request->validate([
            'name'  => ['required', 'string', 'max:255'],
            // Rule::unique() fluent form — safe, no string interpolation of $user->id
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
        ]);

        $user->update($validated);

        return $this->success(
            new UserResource($user->fresh()->load('roles')),
            'Profile updated successfully'
        );
    }

    /**
     * POST /api/admin/profile/change-password
     * PUT  /api/profile/password       (legacy alias used by MainLayout modals)
     */
    public function changePassword(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return $this->error('Unauthenticated.', 401);
        }

        $request->validate([
            'current_password'      => ['required', 'string'],
            'password'              => ['required', 'confirmed', Password::min(8)->mixedCase()->numbers()],
            'password_confirmation' => ['required', 'string'],
        ]);

        if (! Hash::check($request->current_password, $user->password)) {
            return $this->error(
                'The current password you entered is incorrect.',
                422,
                ['current_password' => ['The current password you entered is incorrect.']]
            );
        }

        $user->update(['password' => Hash::make($request->password)]);

        return $this->success(null, 'Password changed successfully');
    }
}