<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Adds distribution-tracking fields only. The existing newsletters
     * table and its CRUD behaviour are left untouched.
     */
    public function up(): void
    {
        Schema::table('newsletters', function (Blueprint $table) {
            $table->timestamp('last_sent_at')->nullable()->after('file');
            $table->unsignedBigInteger('last_sent_by')->nullable()->after('last_sent_at');
            $table->unsignedInteger('total_sent')->default(0)->after('last_sent_by');
            // idle | queued | sending | completed | completed_with_errors | failed
            $table->string('send_status', 30)->default('idle')->after('total_sent');

            $table->foreign('last_sent_by')
                ->references('id')->on('users')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('newsletters', function (Blueprint $table) {
            $table->dropForeign(['last_sent_by']);
            $table->dropColumn(['last_sent_at', 'last_sent_by', 'total_sent', 'send_status']);
        });
    }
};