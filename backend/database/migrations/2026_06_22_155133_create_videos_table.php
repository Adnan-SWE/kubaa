<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('videos', function (Blueprint $table) {
            $table->bigIncrements('video_id');

            $table->string('thumbnail')->nullable();      // stored filename only
            $table->string('link');                        // YouTube / Vimeo URL
            $table->string('title');
            $table->string('sub_title')->nullable();
            $table->string('tag')->nullable();
            $table->string('duration')->nullable();         // e.g. "5:30"
            $table->date('date')->nullable();
            $table->integer('sort_order')->default(0);

            // ── Audit fields (kept consistent with the rest of the project) ──
            $table->unsignedBigInteger('add_by')->nullable();
            $table->timestamp('add_date')->nullable();
            $table->unsignedBigInteger('update_by')->nullable();
            $table->timestamp('update_date')->nullable();

            $table->timestamps();

            $table->index('tag');
            $table->index('sort_order');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('videos');
    }
};