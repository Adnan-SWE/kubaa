<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('committee_sessions', function (Blueprint $table) {
            $table->id();
            $table->string('title');                          // "Executive Committee 2025–2026"
            $table->string('session_name')->unique();         // "2025–2026"
            $table->date('start_date');
            $table->date('end_date');
            // 'upcoming' | 'active' | 'expired' — auto-computed but overridable
            $table->enum('status', ['upcoming', 'active', 'expired'])->default('upcoming');
            $table->boolean('status_override')->default(false); // true = admin locked status
            $table->text('description')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('committee_sessions');
    }
};