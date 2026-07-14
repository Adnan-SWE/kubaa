<?php
// database/migrations/2026_06_21_000000_add_slug_to_news_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Adds a `slug` column to `news`, backfills it for every existing row
     * (including soft-deleted ones, since the unique index applies to the
     * whole table regardless of `deleted_at`), then locks it down to
     * NOT NULL + UNIQUE once every row has a value.
     */
    public function up(): void
    {
        // 1) Add the column as nullable first so the backfill step can run
        //    against a table that may already contain rows.
        Schema::table('news', function (Blueprint $table) {
            $table->string('slug')->nullable()->after('title');
        });

        $this->backfillSlugs();

        // 2) Now that every row has a value, enforce NOT NULL + UNIQUE.
        //    A unique index already gives us a lookup index "for free",
        //    so no separate plain index is needed alongside it.
        Schema::table('news', function (Blueprint $table) {
            $table->string('slug')->nullable(false)->change();
            $table->unique('slug', 'news_slug_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('news', function (Blueprint $table) {
            $table->dropUnique('news_slug_unique');
            $table->dropColumn('slug');
        });
    }

    /**
     * Generate a unique slug for every existing news row from its title,
     * mirroring the same "title-2", "title-3"... collision strategy used
     * by App\Models\News::generateUniqueSlug() at runtime.
     */
    private function backfillSlugs(): void
    {
        // include_trashed: SoftDeletes only hides rows from normal queries,
        // it doesn't exclude them from a raw DB::table() select, so this
        // naturally covers soft-deleted rows too.
        $rows = DB::table('news')->select('id', 'title')->orderBy('id')->get();

        $usedSlugs = [];

        foreach ($rows as $row) {
            $base = Str::slug($row->title);
            if ($base === '') {
                $base = 'news-' . $row->id;
            }

            $slug = $base;
            $suffix = 1;

            while (
                in_array($slug, $usedSlugs, true)
                || DB::table('news')->where('slug', $slug)->exists()
            ) {
                $slug = "{$base}-{$suffix}";
                $suffix++;
            }

            $usedSlugs[] = $slug;

            DB::table('news')->where('id', $row->id)->update(['slug' => $slug]);
        }
    }
};