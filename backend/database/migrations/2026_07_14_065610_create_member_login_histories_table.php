<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('member_login_history', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('member_id')->nullable(); // nullable: failed attempts may not resolve to a member
            $table->timestamp('login_time')->nullable();
            $table->timestamp('logout_time')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent', 255)->nullable();
            $table->string('browser', 100)->nullable();
            $table->string('platform', 100)->nullable();
            $table->string('country', 100)->nullable();
            $table->string('status', 20); // success, failed
            $table->string('failure_reason', 255)->nullable();
            $table->timestamps();

            $table->foreign('member_id')->references('member_id')->on('member')->onDelete('set null');
            $table->index(['member_id', 'status']);
            $table->index('login_time');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('member_login_history');
    }
};