<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('committee_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('committee_session_id')
                  ->constrained('committee_sessions')
                  ->cascadeOnDelete();

            // Core member fields (reused from team table)
            $table->string('member_name');
            $table->string('designation');
            $table->string('photo')->nullable();
            $table->string('email')->nullable();
            $table->string('phone')->nullable();
            $table->integer('display_order')->default(0);
            $table->text('bio')->nullable();

            // Social links (JSON column; easily extensible)
            $table->json('social_links')->nullable();
            // e.g. {"facebook":"...","linkedin":"...","twitter":"..."}

            $table->boolean('is_published')->default(true);
            $table->timestamps();
            $table->softDeletes();

            // No duplicate member name+designation within the same session
            $table->unique(
                ['committee_session_id', 'member_name', 'designation'],
                'uniq_session_member_designation'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('committee_members');
    }
};