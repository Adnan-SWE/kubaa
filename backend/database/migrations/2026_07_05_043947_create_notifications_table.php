<?php
// database/migrations/2026_07_05_000003_create_notifications_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Generic, reusable notification table.
 *
 * This is intentionally NOT scoped to member registrations — the
 * `type` / `reference_type` / `reference_id` columns let the same
 * table back notifications for registrations, donations, payments,
 * messages, approvals, newsletters, and any future feature, without
 * further schema changes.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notifications', function (Blueprint $table) {
            $table->id();

            // e.g. member_registration, member_approved, member_blocked,
            // donation_received, payment_completed, newsletter_sent, ...
            $table->string('type', 100)->index();

            $table->string('title', 255);
            $table->text('message');

            // What this notification is about, e.g. reference_type = 'member',
            // reference_id = 123. Nullable so purely informational
            // notifications (e.g. newsletters) don't need a reference.
            $table->string('reference_type', 100)->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();

            // Who should see it. 'admin' notifications with a null
            // recipient_id are broadcast to all admins.
            $table->enum('recipient_type', ['admin', 'member']);
            $table->unsignedBigInteger('recipient_id')->nullable();

            $table->boolean('is_read')->default(false);

            // Polymorphic-ish "created by" — nullable since system/automated
            // events (e.g. self-registration) have no acting user.
            $table->unsignedBigInteger('created_by')->nullable();

            $table->timestamps();

            $table->index(['recipient_type', 'recipient_id']);
            $table->index(['reference_type', 'reference_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notifications');
    }
};