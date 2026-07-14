<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Adds the fields needed to repurpose the existing Activity feature into
 * the KUBAA Podcast feature, WITHOUT touching or removing any existing
 * activities columns. No new table is created — podcast data lives in
 * the same `activities` table for backward compatibility.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('activities', function (Blueprint $table) {
            $table->string('youtube_link')->nullable()->after('activities_image');
            $table->string('thumbnail')->nullable()->after('youtube_link');
            $table->string('sub_title')->nullable()->after('thumbnail');
            $table->string('tag')->nullable()->after('sub_title');
            $table->unsignedInteger('sort_order')->default(0)->after('tag');
        });
    }

    public function down(): void
    {
        Schema::table('activities', function (Blueprint $table) {
            $table->dropColumn(['youtube_link', 'thumbnail', 'sub_title', 'tag', 'sort_order']);
        });
    }
};
