<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('member_login_otps', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('member_id');
            $table->string('email', 50);
            $table->string('otp_code'); // hashed, never stored in plain text
            $table->string('purpose', 30)->default('login'); // login, password_reset, email_verification, ...
            $table->string('reference', 64)->unique(); // opaque token given to the frontend instead of member_id
            $table->timestamp('expires_at');
            $table->timestamp('verified_at')->nullable();
            $table->unsignedTinyInteger('attempts')->default(0);
            $table->unsignedTinyInteger('max_attempts')->default(5);
            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent', 255)->nullable();
            $table->timestamps();


            $table->index(['member_id', 'purpose']);
            $table->index('expires_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('member_login_otps');
    }
};