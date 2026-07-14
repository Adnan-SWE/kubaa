<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Direct structural copy of the `newsletters` tracking columns and the
 * `newsletter_email_logs` table — same column names, same semantics,
 * adapted to Event's primary key (`event_id`, not the default `id`).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('events', function (Blueprint $table) {
            $table->timestamp('last_sent_at')->nullable();
            $table->unsignedBigInteger('last_sent_by')->nullable();
            $table->unsignedInteger('total_sent')->default(0);
            $table->string('send_status')->nullable(); // sending | completed | completed_with_errors | failed
        });

        Schema::create('event_email_logs', function (Blueprint $table) {
            $table->id();
            // Must match events.event_id exactly: `mediumint NOT NULL AUTO_INCREMENT`
            // (signed, not unsigned) — MySQL rejects a FK if the column types
            // don't match bit-for-bit, hence plain mediumInteger() here, not
            // unsignedBigInteger().
            $table->mediumInteger('event_id');
            $table->unsignedBigInteger('member_id')->nullable();
            $table->string('recipient_name')->nullable();
            $table->string('recipient_email');
            $table->string('batch_id')->nullable();
            $table->string('status')->default('pending'); // pending | sent | failed
            $table->text('error_message')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();

            $table->foreign('event_id')->references('event_id')->on('events')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('event_email_logs');

        Schema::table('events', function (Blueprint $table) {
            $table->dropColumn(['last_sent_at', 'last_sent_by', 'total_sent', 'send_status']);
        });
    }
};