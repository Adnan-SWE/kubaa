<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('newsletter_email_logs', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('newsletter_id');
            // Nullable: members table has no FK-friendly guarantees here (member_id,
            // no timestamps on `member`), so we store the id loosely + a denormalised
            // snapshot of name/email so history reads correctly even if a member
            // record later changes or is removed.
            $table->unsignedBigInteger('member_id')->nullable();
            $table->string('recipient_name')->nullable();
            $table->string('recipient_email');
            $table->string('batch_id')->nullable()->index(); // Laravel queue batch id (uuid)
            $table->enum('status', ['pending', 'sent', 'failed'])->default('pending');
            $table->text('error_message')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();

            $table->foreign('newsletter_id')
                ->references('id')->on('newsletters')
                ->cascadeOnDelete();

            $table->index(['newsletter_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('newsletter_email_logs');
    }
};