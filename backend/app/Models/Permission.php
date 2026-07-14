<?php
namespace App\Models;
use Spatie\Permission\Models\Permission as SpatiePermission;

class Permission extends SpatiePermission
{
    protected static function booted(): void
    {
        static::addGlobalScope('api_guard', fn($q) => $q->where('guard_name', 'api'));
    }
}