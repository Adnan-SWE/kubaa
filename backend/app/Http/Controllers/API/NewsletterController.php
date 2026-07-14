<?php
// app/Http/Controllers/API/NewsletterController.php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Jobs\SendNewsletterEmailJob;
use App\Mail\NewsletterMail;
use App\Models\Member;
use App\Models\Newsletter;
use App\Models\NewsletterEmailLog;
use Illuminate\Bus\Batch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Validator;

class NewsletterController extends Controller
{
    /**
     * GET /public/newsletters  |  GET /newsletters
     * Supports: search, sort_field, sort_order, per_page, page.
     */
    public function index(Request $request)
    {
        $query = Newsletter::query();

        if ($search = $request->query('search')) {
            $query->where('name', 'like', "%{$search}%");
        }

        $sortable  = ['name', 'created_at', 'updated_at'];
        $sortField = in_array($request->query('sort_field'), $sortable, true)
            ? $request->query('sort_field')
            : 'created_at';
        $sortOrder = $request->query('sort_order') === 'asc' ? 'asc' : 'desc';

        $query->orderBy($sortField, $sortOrder);

        $perPage = max(1, (int) $request->query('per_page', 15));

        $paginated = $query->paginate($perPage);

        return response()->json([
            'data' => $this->formatCollection($paginated->items()),
            'meta' => [
                'current_page' => $paginated->currentPage(),
                'last_page'    => $paginated->lastPage(),
                'per_page'     => $paginated->perPage(),
                'total'        => $paginated->total(),
            ],
        ]);
    }

    /**
     * GET /public/newsletters/{id}  |  GET /newsletters/{id}
     */
    public function show($id)
    {
        $newsletter = Newsletter::findOrFail($id);

        return response()->json(['data' => $this->format($newsletter)]);
    }

    /**
     * POST /newsletters
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'max:255'],
            'file' => ['required', 'file', 'mimes:pdf', 'max:20480'], // 20 MB
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $newsletter = Newsletter::create([
            'name' => $request->input('name'),
            'file' => $this->storePdf($request->file('file')),
        ]);

        return response()->json(['message' => 'Newsletter created successfully', 'data' => $this->format($newsletter)], 201);
    }

    /**
     * POST /newsletters/{id}/update
     *
     * Uses POST (not PUT/PATCH) so PHP correctly populates $_FILES —
     * same convention as Videos and Albums in this project.
     */
    public function update(Request $request, $id)
    {
        $newsletter = Newsletter::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'file' => ['nullable', 'file', 'mimes:pdf', 'max:20480'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $data = [];

        if ($request->filled('name')) {
            $data['name'] = $request->input('name');
        }

        if ($request->hasFile('file')) {
            $this->deletePdf($newsletter->file);
            $data['file'] = $this->storePdf($request->file('file'));
        }

        $newsletter->update($data);

        return response()->json(['message' => 'Newsletter updated successfully', 'data' => $this->format($newsletter->fresh())]);
    }

    /**
     * DELETE /newsletters/{id}
     */
    public function destroy($id)
    {
        $newsletter = Newsletter::findOrFail($id);

        $this->deletePdf($newsletter->file);
        $newsletter->delete();

        return response()->json(['message' => 'Newsletter deleted successfully']);
    }

    // ═════════════════════════════════════════════════════════════════════════
    // Email distribution
    // ═════════════════════════════════════════════════════════════════════════

    /**
     * POST /newsletters/{id}/send
     *
     * Validates recipients + content, creates one pending log row per valid
     * recipient, then dispatches a queued batch — one job per recipient.
     * Nothing is sent synchronously.
     */
    public function send(Request $request, $id)
    {
        $newsletter = Newsletter::findOrFail($id);

        // The current UI only ever sends { recipient_type: 'all' } — no
        // subject/message fields, no recipient picker. recipient_type
        // defaults to 'all' and subject/message are optional so the simple
        // "Send Email" confirm button works with an empty/near-empty body.
        // selected/single are still validated/supported server-side in case
        // a future UI adds them back.
        if (! $request->filled('recipient_type')) {
            $request->merge(['recipient_type' => 'all']);
        }

        $validator = Validator::make($request->all(), [
            'recipient_type'   => ['required', 'in:all,selected,single'],
            'member_ids'       => ['required_if:recipient_type,selected', 'array', 'min:1'],
            'member_ids.*'     => ['integer'],
            'member_id'        => ['required_if:recipient_type,single', 'integer'],
            'subject'          => ['nullable', 'string', 'max:255'],
            'message'          => ['nullable', 'string', 'max:5000'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        if (! $newsletter->file) {
            return response()->json(['message' => 'This newsletter has no PDF file to send.'], 422);
        }

        // Duplicate-send guard: refuse a new send while one is still in flight.
        if ($newsletter->send_status === 'sending') {
            return response()->json(['message' => 'A send for this newsletter is already in progress.'], 409);
        }

        $recipients = $this->resolveRecipients($request);
        $validRecipients = $recipients['valid'];
        $skippedCount    = $recipients['skipped'];

        if ($validRecipients->isEmpty()) {
            return response()->json([
                'message' => 'No recipients with a valid email address were found.',
                'skipped' => $skippedCount,
            ], 422);
        }

        $subject = $request->input('subject') ?: "New Newsletter: {$newsletter->name}";
        $message = $request->input('message') ?: 'Please find our latest newsletter attached. Thank you for being a valued KUBAA member.';

        // Create pending log rows up front so history/progress can be read
        // immediately, even before any job has run.
        $logs = $validRecipients->map(function (Member $member) use ($newsletter) {
            return NewsletterEmailLog::create([
                'newsletter_id'   => $newsletter->id,
                'member_id'       => $member->member_id,
                'recipient_name'  => $member->member_name,
                'recipient_email' => $member->member_email,
                'status'          => 'pending',
            ]);
        });

        $jobs = $logs->map(function (NewsletterEmailLog $log) use ($newsletter, $subject, $message) {
            return new SendNewsletterEmailJob(
                newsletterId: $newsletter->id,
                logId: $log->id,
                recipientEmail: $log->recipient_email,
                recipientName: $log->recipient_name ?? 'Member',
                emailSubject: $subject,
                customMessage: $message,
            );
        })->all();

        $newsletterId = $newsletter->id;
        $sentBy       = optional($request->user())->id;

        $batch = Bus::batch($jobs)
            ->name("newsletter-{$newsletterId}-send")
            ->allowFailures()
            ->then(function (Batch $batch) use ($newsletterId, $sentBy) {
                Newsletter::whereKey($newsletterId)->update([
                    'send_status'  => $batch->hasFailures() ? 'completed_with_errors' : 'completed',
                    'last_sent_at' => now(),
                    'last_sent_by' => $sentBy,
                    'total_sent'   => $batch->processedJobs() - $batch->failedJobs,
                ]);
            })
            ->catch(function (Batch $batch) use ($newsletterId) {
                Newsletter::whereKey($newsletterId)->update(['send_status' => 'failed']);
            })
            ->dispatch();

        NewsletterEmailLog::whereIn('id', $logs->pluck('id'))->update(['batch_id' => $batch->id]);
        $newsletter->update(['send_status' => 'sending']);

        return response()->json([
            'message'      => 'Newsletter send has been queued.',
            'batch_id'     => $batch->id,
            'recipients'   => $validRecipients->count(),
            'skipped'      => $skippedCount,
        ], 202);
    }

    /**
     * GET /newsletters/members-for-selection
     *
     * Searchable member list for the "Selected Members" / "Single Member"
     * picker. Returns EVERY active+approved member (not just ones with a
     * usable email) so the picker's totals are accurate and nobody is
     * silently missing from the list — members without an email are flagged
     * via `has_email: false` so the UI can show/disable them instead of
     * hiding them. `summary` reflects the full eligible set under the
     * current search/batch filter, independent of pagination.
     */
    public function membersForSelection(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'search'   => ['nullable', 'string', 'max:255'],
            'batch'    => ['nullable', 'string', 'max:50'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page'     => ['nullable', 'integer', 'min:1'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        try {
            $eligible = Member::query()->active()->approved();

            if ($search = $request->query('search')) {
                $search = strtolower(trim($search));
                $eligible->where(function ($q) use ($search) {
                    $q->whereRaw('LOWER(member_name) LIKE ?', ["%{$search}%"])
                        ->orWhereRaw('LOWER(member_studentid) LIKE ?', ["%{$search}%"])
                        ->orWhereRaw('LOWER(member_email) LIKE ?', ["%{$search}%"])
                        ->orWhereRaw('LOWER(member_batch) LIKE ?', ["%{$search}%"]);
                });
            }

            if ($batch = $request->query('batch')) {
                $eligible->where('member_batch', $batch);
            }

            // Summary counts over the full filtered set (not just the current page).
            $totalEligible = (clone $eligible)->count();
            $withEmail = (clone $eligible)
                ->whereNotNull('member_email')
                ->where('member_email', '!=', '')
                ->count();

            $perPage = max(1, min(100, (int) $request->query('per_page', 30)));
            $members = $eligible->orderBy('member_name')->paginate($perPage);

            return response()->json([
                'success' => true,
                'data' => $members->through(fn (Member $m) => [
                    'member_id'  => $m->member_id,
                    'name'       => $m->member_name,
                    'student_id' => $m->member_studentid,
                    'email'      => $m->member_email,
                    'batch'      => $m->member_batch,
                    'has_email'  => filled($m->member_email),
                ]),
                'meta' => [
                    'current_page' => $members->currentPage(),
                    'last_page'    => $members->lastPage(),
                    'per_page'     => $members->perPage(),
                    'total'        => $members->total(),
                ],
                'summary' => [
                    'total'         => $totalEligible,
                    'with_email'    => $withEmail,
                    'without_email' => $totalEligible - $withEmail,
                ],
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'Unable to load members for selection.',
            ], 500);
        }
    }

    /**
     * GET /newsletters/{id}/send-history
     */
    public function sendHistory($id)
    {
        $newsletter = Newsletter::findOrFail($id);

        $logs = $newsletter->emailLogs()->orderByDesc('created_at')->paginate(25);

        return response()->json([
            'data' => $logs->through(fn (NewsletterEmailLog $log) => [
                'id'              => $log->id,
                'recipient_name'  => $log->recipient_name,
                'recipient_email' => $log->recipient_email,
                'status'          => $log->status,
                'error_message'   => $log->error_message,
                'sent_at'         => $log->sent_at?->toISOString(),
                'created_at'      => $log->created_at?->toISOString(),
            ]),
            'summary' => [
                'total'   => $newsletter->emailLogs()->count(),
                'sent'    => $newsletter->emailLogs()->where('status', 'sent')->count(),
                'failed'  => $newsletter->emailLogs()->where('status', 'failed')->count(),
                'pending' => $newsletter->emailLogs()->where('status', 'pending')->count(),
                'last_sent_at' => $newsletter->last_sent_at?->toISOString(),
            ],
        ]);
    }

    /**
     * POST /newsletter-email-logs/{logId}/retry
     * Re-queues a single failed delivery.
     */
    public function retryFailedLog($logId)
    {
        $log = NewsletterEmailLog::findOrFail($logId);

        if ($log->status !== 'failed') {
            return response()->json(['message' => 'Only failed deliveries can be retried.'], 422);
        }

        $newsletter = Newsletter::findOrFail($log->newsletter_id);

        $log->update(['status' => 'pending', 'error_message' => null]);

        SendNewsletterEmailJob::dispatch(
            newsletterId: $newsletter->id,
            logId: $log->id,
            recipientEmail: $log->recipient_email,
            recipientName: $log->recipient_name ?? 'Member',
            emailSubject: $newsletter->name,
            customMessage: null,
        );

        return response()->json(['message' => 'Retry queued.']);
    }

    /**
     * Resolves the Member collection for a send request based on
     * recipient_type, and counts explicitly-selected members that had to be
     * skipped for lacking a usable email address.
     *
     * @return array{valid: \Illuminate\Support\Collection, skipped: int}
     */
    private function resolveRecipients(Request $request): array
    {
        $base = Member::query()->active()->approved();

        if ($request->input('recipient_type') === 'all') {
            $valid = (clone $base)
                ->whereNotNull('member_email')
                ->where('member_email', '!=', '')
                ->get();

            return ['valid' => $valid, 'skipped' => 0];
        }

        $ids = $request->input('recipient_type') === 'single'
            ? [$request->input('member_id')]
            : $request->input('member_ids', []);

        $requested = (clone $base)->whereIn('member_id', $ids)->get();

        $valid   = $requested->filter(fn (Member $m) => filled($m->member_email));
        $skipped = $requested->count() - $valid->count();

        return ['valid' => $valid->values(), 'skipped' => $skipped];
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Response shape helpers  (replaces the separate NewsletterResource)
    // ─────────────────────────────────────────────────────────────────────────

    private function format(Newsletter $n): array
    {
        return [
            'id'         => $n->id,
            'name'       => $n->name,
            'file'       => $n->file,
            'file_url'   => $n->file ? asset('uploads/newsletters/' . $n->file) : null,
            'created_at' => $n->created_at?->toISOString(),
            'updated_at' => $n->updated_at?->toISOString(),
            'last_sent_at' => $n->last_sent_at?->toISOString(),
            'total_sent'   => $n->total_sent,
            'send_status'  => $n->send_status,
        ];
    }

    private function formatCollection(array $items): array
    {
        return array_map(fn ($n) => $this->format($n), $items);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // File helpers  (same pattern as EventController::storeImage / deleteImage)
    // ─────────────────────────────────────────────────────────────────────────

    private function storePdf($file): string
    {
        $directory = public_path('uploads/newsletters');

        if (! File::isDirectory($directory)) {
            File::makeDirectory($directory, 0755, true, true);
        }

        $fileName = uniqid() . time() . '.pdf';
        $file->move($directory, $fileName);

        return $fileName;
    }

    private function deletePdf(?string $filename): void
    {
        if (! $filename) {
            return;
        }

        $path = public_path('uploads/newsletters/' . $filename);

        if (File::exists($path)) {
            File::delete($path);
        }
    }
}