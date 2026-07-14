<?php
// database/migrations/2026_07_04_000000_create_member_password_resets_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Dedicated table for Member password reset tokens.
     * Kept separate from Laravel's default `password_reset_tokens`
     * (which is wired to the `users` guard) and from the existing
     * `passrecov` OTP table, so nothing else that reads those tables
     * is affected.
     */
    public function up(): void
    {
        Schema::create('member_password_resets', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token'); // bcrypt hash of the raw token, never stored in plain text
            $table->timestamp('created_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('member_password_resets');
    }
};