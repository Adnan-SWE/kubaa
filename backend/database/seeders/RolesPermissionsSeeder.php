<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

/**
 * RolesPermissionsSeeder
 * 
 * Simplified for KUBAA Alumni Management System
 * Only two roles: Admin and Manager
 * 
 * ─────────────────────────────────────────────────────────────────────────────
 *  Role     │ Permissions                                      │ Access Level
 * ─────────────────────────────────────────────────────────────────────────────
 *  Admin    │ All permissions (full system access)             │ Complete Control
 *  Manager  │ Content management + view system info           │ Full Content, Read-Only System
 * ─────────────────────────────────────────────────────────────────────────────
 */
class RolesPermissionsSeeder extends Seeder
{
    // ─── Permission catalogue ────────────────────────────────────────────────────

    /**
     * All CRUD modules
     * Format: 'module' → generates module.view / .create / .edit / .delete
     */
    private const CRUD_MODULES = [
        // Member Management
        'members',
        'member_details',
        'member_publications',
        
        // Payment & Membership
        'payments',
        'membership_status',
        'ssl_transactions',
        
        // Content Management
        'activities',
        'events',
        'schedules',
        'albums',
        'album_types',
        'gallery_images',
        'videos',
        
        // Donation
        'donations',
        
        // System
        'users',
        'roles',
        'permissions',
        
        // Reports
        'reports',
    ];

    /**
     * View-only modules
     */
    private const VIEW_ONLY_MODULES = [
        'dashboard',
        'member_logs',
        'password_recovery',
        'otp_validation',
    ];

    // ─── Role permission matrices ────────────────────────────────────────────────

    /**
     * ADMIN - Full system access
     * Has all permissions including system management
     */
    private const ADMIN_PERMISSIONS = [
        // Dashboard
        'dashboard.view',
        
        // Member Management - Full CRUD
        'members.view', 'members.create', 'members.edit', 'members.delete',
        'member_details.view', 'member_details.create', 'member_details.edit', 'member_details.delete',
        'member_publications.view', 'member_publications.create', 'member_publications.edit', 'member_publications.delete',
        'member_logs.view',
        
        // Payment & Membership - Full CRUD
        'payments.view', 'payments.create', 'payments.edit', 'payments.delete',
        'membership_status.view', 'membership_status.create', 'membership_status.edit', 'membership_status.delete',
        'ssl_transactions.view', 'ssl_transactions.create', 'ssl_transactions.edit', 'ssl_transactions.delete',
        
        // Content Management - Full CRUD
        'activities.view', 'activities.create', 'activities.edit', 'activities.delete',
        'events.view', 'events.create', 'events.edit', 'events.delete',
        'schedules.view', 'schedules.create', 'schedules.edit', 'schedules.delete',
        'albums.view', 'albums.create', 'albums.edit', 'albums.delete',
        'album_types.view', 'album_types.create', 'album_types.edit', 'album_types.delete',
        'gallery_images.view', 'gallery_images.create', 'gallery_images.edit', 'gallery_images.delete',
        'videos.view', 'videos.create', 'videos.edit', 'videos.delete',
        
        // Donation - Full CRUD
        'donations.view', 'donations.create', 'donations.edit', 'donations.delete',
        
        // System - Full Access
        'users.view', 'users.create', 'users.edit', 'users.delete',
        'roles.view', 'roles.create', 'roles.edit', 'roles.delete',
        'permissions.view', 'permissions.create', 'permissions.edit', 'permissions.delete',
        
        // Reports
        'reports.view', 'reports.create', 'reports.export',
        
        // Utilities
        'password_recovery.view',
        'otp_validation.view',
    ];

    /**
     * MANAGER - Full content management, read-only system
     */
    private const MANAGER_PERMISSIONS = [
        // Dashboard
        'dashboard.view',
        
        // Member Management - Full CRUD (except delete)
        'members.view', 'members.create', 'members.edit',
        'member_details.view', 'member_details.create', 'member_details.edit',
        'member_publications.view', 'member_publications.create', 'member_publications.edit',
        'member_logs.view',
        
        // Payment & Membership - View only
        'payments.view',
        'membership_status.view',
        'ssl_transactions.view',
        
        // Content Management - Full CRUD
        'activities.view', 'activities.create', 'activities.edit', 'activities.delete',
        'events.view', 'events.create', 'events.edit', 'events.delete',
        'schedules.view', 'schedules.create', 'schedules.edit', 'schedules.delete',
        'albums.view', 'albums.create', 'albums.edit', 'albums.delete',
        'album_types.view', 'album_types.create', 'album_types.edit', 'album_types.delete',
        'gallery_images.view', 'gallery_images.create', 'gallery_images.edit', 'gallery_images.delete',
        'videos.view', 'videos.create', 'videos.edit', 'videos.delete',
        
        // Donation - View only
        'donations.view',
        
        // System - Read only
        'users.view',
        'roles.view',
        'permissions.view',
        
        // Reports - View only
        'reports.view',
        
        // Utilities
        'password_recovery.view',
        'otp_validation.view',
    ];

    // ─── Entry point ─────────────────────────────────────────────────────────────

    public function run(): void
    {
        app()[\Spatie\Permission\PermissionRegistrar::class]->forgetCachedPermissions();

        $guard = 'api';

        // 1. Build & persist all permissions
        $allPermissions = $this->buildPermissionList();
        $this->seedPermissions($allPermissions, $guard);

        // 2. Build & persist roles, assign permissions
        $roles = $this->seedRoles($guard);
        $this->assignPermissionsToRoles($roles, $allPermissions);

        // 3. Seed demo users
        $this->seedUsers($roles);

        // 4. Print summary
        $this->printSummary();
    }

    // ─── Permission helpers ──────────────────────────────────────────────────────

    /** Build the full canonical permission list from the module constants. */
    private function buildPermissionList(): array
    {
        $permissions = [];

        foreach (self::VIEW_ONLY_MODULES as $module) {
            $permissions[] = "{$module}.view";
        }

        foreach (self::CRUD_MODULES as $module) {
            foreach (['view', 'create', 'edit', 'delete'] as $action) {
                $permissions[] = "{$module}.{$action}";
            }
        }

        // Add export permission for reports
        $permissions[] = 'reports.export';

        return array_unique($permissions);
    }

    /** Persist permissions to the database (idempotent). */
    private function seedPermissions(array $permissions, string $guard): void
    {
        foreach ($permissions as $name) {
            Permission::firstOrCreate([
                'name' => $name,
                'guard_name' => $guard
            ]);
        }

        $this->command->info('✅ Permissions seeded: ' . count($permissions) . ' total.');
    }

    // ─── Role helpers ────────────────────────────────────────────────────────────

    /**
     * Create roles and return them keyed by slug.
     *
     * @return array<string, \Spatie\Permission\Models\Role>
     */
    private function seedRoles(string $guard): array
    {
        $definitions = [
            'admin'   => 'Admin',
            'manager' => 'Manager',
        ];

        $roles = [];
        foreach ($definitions as $slug => $label) {
            $roles[$slug] = Role::firstOrCreate([
                'name' => $slug,
                'guard_name' => $guard
            ]);
        }

        $this->command->info('✅ Roles seeded: ' . count($roles) . ' total.');
        return $roles;
    }

    /** Sync permission sets to each role. */
    private function assignPermissionsToRoles(array $roles, array $allPermissions): void
    {
        // Admin - All permissions (full system access)
        $roles['admin']->syncPermissions($allPermissions);

        // Manager - Content management + read-only system
        $roles['manager']->syncPermissions(self::MANAGER_PERMISSIONS);

        $this->command->info('✅ Permissions assigned to all roles.');
    }

    // ─── User helpers ────────────────────────────────────────────────────────────

    private function seedUsers(array $roles): void
    {
        $users = [
            [
                'email'    => 'info@kubaa.org',
                'name'     => 'kubaasupadmin',
                'password' => Hash::make('kubaa_admin@24'),
                'role'     => 'admin',
                'position' => 'System Administrator',
                'is_approved' => 1,
                'is_active' => 1,
            ],
            [
                'email'    => 'manager@kubaa.org',
                'name'     => 'Manager',
                'password' => Hash::make('Manager@123'),
                'role'     => 'manager',
                'position' => 'Content Manager',
                'is_approved' => 1,
                'is_active' => 1,
            ],
        ];

        foreach ($users as $data) {
            $user = User::firstOrCreate(
                ['email' => $data['email']],
                [
                    'name' => $data['name'],
                    'password' => $data['password'],
                    'position' => $data['position'],
                    'is_approved' => $data['is_approved'],
                    'is_active' => $data['is_active'],
                ]
            );
            $user->syncRoles([$roles[$data['role']]]);
        }

        $this->command->info('✅ Demo users seeded.');
        $this->command->warn('⚠️  Please change default passwords immediately!');
    }

    // ─── Summary output ──────────────────────────────────────────────────────────

    private function printSummary(): void
    {
        $this->command->newLine();
        $this->command->info('═══════════════════════════════════════════════════════════');
        $this->command->info('  Roles & Permissions Seeder — Complete');
        $this->command->info('═══════════════════════════════════════════════════════════');

        $this->command->table(
            ['Email', 'Password', 'Role', 'Access Level', 'Permissions'],
            [
                [
                    'info@kubaa.org',
                    'kubaa_admin@24',
                    'Admin',
                    '🔴 Full System Access',
                    'All permissions (view, create, edit, delete)'
                ],
                [
                    'manager@kubaa.org',
                    'Manager@123',
                    'Manager',
                    '🟡 Content Management + Read-Only System',
                    'Full content CRUD, view-only system info'
                ],
            ]
        );

        $this->command->newLine();
        $this->command->info('📋 Permission Summary:');
        $this->command->info('───────────────────────────────────────────────────────────');
        
        $permissionCount = Permission::count();
        $this->command->info('  Total Permissions: ' . $permissionCount);
        
        $moduleCount = count(self::CRUD_MODULES) + count(self::VIEW_ONLY_MODULES);
        $this->command->info('  Total Modules: ' . $moduleCount);
        
        $this->command->newLine();
        $this->command->info('📁 Module Groups:');
        $this->command->info('  • Member Management: members, member_details, member_publications');
        $this->command->info('  • Payment & Membership: payments, membership_status, ssl_transactions');
        $this->command->info('  • Content Management: activities, events, schedules, albums, videos');
        $this->command->info('  • Donation: donations');
        $this->command->info('  • System: users, roles, permissions');
        $this->command->info('  • Reports: reports');
        $this->command->info('  • Utilities: dashboard, member_logs, password_recovery, otp_validation');
        
        $this->command->newLine();
        $this->command->info('📝 Permission Naming Convention:  <module>.<action>');
        $this->command->info('  Actions: view | create | edit | delete');
        $this->command->info('  Example: members.view, events.create, roles.delete');
        
        $this->command->newLine();
        $this->command->warn('⚠️  SECURITY: Change default passwords after first login!');
        $this->command->info('═══════════════════════════════════════════════════════════');
        $this->command->newLine();
    }
}