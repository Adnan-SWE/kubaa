<?php

namespace App\Http\Requests\User;

use Illuminate\Foundation\Http\FormRequest;

class UpdateUserRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        $userId = $this->route('user')->id;

        return [
            'name'     => 'required|string|max:100',
            'email'    => 'required|email|unique:users,email,' . $userId,
            'password' => 'nullable|string|min:6',
            'role'     => 'nullable|string|exists:roles,name',
        ];
    }
}
