<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreEventRequest;
use App\Http\Requests\UpdateEventRequest;
use App\Jobs\SendEventEmailJob;
use App\Models\Event;
use App\Models\EventEmailLog;
use App\Models\Member;
use Illuminate\Bus\Batch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Validator;

class EventController extends Controller
{
    /**
     * GET /events
     * Supports: search, status=upcoming|past, homepage=1, sort_field, sort_order, per_page.
     */
    public function index(Request $request)
    {
        $query = Event::with('schedules');

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('event_title', 'like', "%{$search}%")
                  ->orWhere('event_location', 'like', "%{$search}%");
            });
        }

        if ($request->query('status') === 'upcoming') {
            $query->upcoming();
        } elseif ($request->query('status') === 'past') {
            $query->past();
        }

        if ($request->boolean('homepage')) {
            $query->homepage();
        }

        $sortable = ['event_title', 'event_date', 'event_location', 'add_date'];
        $sortField = in_array($request->query('sort_field'), $sortable, true)
            ? $request->query('sort_field')
            : 'event_date';
        $sortOrder = $request->query('sort_order') === 'asc' ? 'asc' : 'desc';

        $query->orderBy($sortField, $sortOrder);

        $perPage = (int) $request->query('per_page', 15);
        $perPage = $perPage > 0 ? $perPage : 15;

        return response()->json($query->paginate($perPage));
    }

    /**
     * GET /events/{id}
     */
    public function show($id)
    {
        $event = Event::with('schedules')->findOrFail($id);

        return response()->json(['data' => $event]);
    }

    /**
     * POST /events
     *
     * Wrapped in a DB transaction: the Event row and its Schedule (agenda)
     * rows are created together, or not at all.
     */
    public function store(StoreEventRequest $request)
    {
        $validated = $request->validated();
        $data      = $validated;
        unset($data['schedules']);

        $data['event_detail']   = $data['event_detail']   ?? '';
        $data['event_location'] = $data['event_location'] ?? '';

        if ($request->hasFile('event_image')) {
            $data['event_image'] = $this->storeImage($request->file('event_image'));
        }

        $data['add_by']   = $request->user()->id;
        $data['update_by']   = $request->user()->id;
        $data['add_date'] = now();

        $event = DB::transaction(function () use ($data, $validated, $request) {
            $event = Event::create($data);

            foreach ($validated['schedules'] ?? [] as $row) {
                $event->schedules()->create([
                    'schedule_title'   => $row['schedule_title'],
                    // Stored as JSON in the existing schedule_time column via
                    // the Schedule model's `array` cast — no json_encode needed.
                    'schedule_time'    => [
                        'start_time' => $row['start_time'],
                        'end_time'   => $row['end_time'],
                    ],
                    'schedule_details' => $row['schedule_details'] ?? '',
                    'add_by'           => $request->user()->id,
                    'add_date'         => now(),
                ]);
            }

            return $event;
        });

        return response()->json([
            'message' => 'Event created successfully',
            'data'    => $event->load('schedules'),
        ], 201);
    }

    public function update(UpdateEventRequest $request, $id)
    {
        $event     = Event::findOrFail($id);
        $validated = $request->validated();
        $data      = $validated;
        unset($data['remove_image'], $data['schedules']);

        if ($request->boolean('remove_image') && $event->event_image) {
            $this->deleteImage($event->event_image);
            $data['event_image'] = null;
        }

        if ($request->hasFile('event_image')) {
            if ($event->event_image) {
                $this->deleteImage($event->event_image);
            }
            $data['event_image'] = $this->storeImage($request->file('event_image'));
        }

        // Normalise nullable text fields that must not be NULL in the DB.
        if (array_key_exists('event_detail', $data)) {
            $data['event_detail']   = $data['event_detail']   ?? '';
        }
        if (array_key_exists('event_location', $data)) {
            $data['event_location'] = $data['event_location'] ?? '';
        }

        $data['update_by']   = $request->user()->id;
        $data['update_date'] = now();

        DB::transaction(function () use ($event, $data, $validated, $request) {
            $event->update($data);

            if (array_key_exists('schedules', $validated)) {
                $incoming = collect($validated['schedules'] ?? []);
                $keepIds  = $incoming->pluck('schedule_id')->filter()->all();

                $event->schedules()
                    ->whereNotIn('schedule_id', $keepIds ?: [0])
                    ->delete();

                foreach ($incoming as $row) {
                    $payload = [
                        'schedule_title'   => $row['schedule_title'],
                        // Stored as JSON in the existing schedule_time column
                        // via the Schedule model's `array` cast.
                        'schedule_time'    => [
                            'start_time' => $row['start_time'],
                            'end_time'   => $row['end_time'],
                        ],
                        'schedule_details' => $row['schedule_details'] ?? '',
                    ];

                    if (! empty($row['schedule_id'])) {
                        $payload['update_by']   = $request->user()->id;
                        $payload['update_date'] = now();
                        $event->schedules()
                            ->where('schedule_id', $row['schedule_id'])
                            ->update($payload);
                    } else {
                        $payload['add_by']   = $request->user()->id;
                        $payload['add_date'] = now();
                        $event->schedules()->create($payload);
                    }
                }
            }
        });

        return response()->json([
            'message' => 'Event updated successfully',
            'data'    => $event->fresh('schedules'),
        ]);
    }

    /**
     * DELETE /events/{id}
     */
    public function destroy($id)
    {
        $event = Event::findOrFail($id);

        DB::transaction(function () use ($event) {
            $event->schedules()->delete();

            if ($event->event_image) {
                $this->deleteImage($event->event_image);
            }

            $event->delete();
        });

        return response()->json(['message' => 'Event deleted successfully']);
    }

    /**
     * Move an uploaded event image into public/uploads/events and return
     * the bare filename to store on the model.
     *
     * No Storage facade / disk / symlink involved — the file is moved
     * straight into the public webroot, so it is reachable immediately.
     */
    private function storeImage($file): string
    {
        $directory = public_path('uploads/events');

        // Auto-create the upload directory the first time it's needed.
        if (! File::isDirectory($directory)) {
            File::makeDirectory($directory, 0755, true, true);
        }

        $fileName = uniqid() . time() . '.' . $file->getClientOriginalExtension();

        $file->move($directory, $fileName);

        return $fileName;
    }

    /**
     * Delete a stored event image from public/uploads/events.
     *
     * @param  string $filename  The bare filename stored in the DB column.
     */
    private function deleteImage(string $filename): void
    {
        $path = public_path('uploads/events/' . $filename);

        if (File::exists($path)) {
            File::delete($path);
        }
    }

    // ═════════════════════════════════════════════════════════════════════════
    // Email distribution
    // ═════════════════════════════════════════════════════════════════════════

    /**
     * POST /events/{id}/send
     *
     * Mirrors NewsletterController::send() — validates recipients + content,
     * creates one pending log row per valid recipient, then dispatches a
     * queued batch (one job per recipient). Nothing is sent synchronously.
     *
     * Unlike the newsletter version, there is no "does this have a file"
     * guard — an event always has enough content to email (title/date/
     * location at minimum).
     */
    public function send(Request $request, $id)
    {
        $event = Event::findOrFail($id);

        // Same UX as the newsletter "quick send": default recipient_type to
        // 'all' so a bare { } body from a simple confirm button still works.
        if (! $request->filled('recipient_type')) {
            $request->merge(['recipient_type' => 'all']);
        }

        $validator = Validator::make($request->all(), [
            'recipient_type' => ['required', 'in:all,selected,single'],
            'member_ids'     => ['required_if:recipient_type,selected', 'array', 'min:1'],
            'member_ids.*'   => ['integer'],
            'member_id'      => ['required_if:recipient_type,single', 'integer'],
            'subject'        => ['nullable', 'string', 'max:255'],
            'message'        => ['nullable', 'string', 'max:5000'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // Duplicate-send guard: refuse a new send while one is still in flight.
        if ($event->send_status === 'sending') {
            return response()->json(['message' => 'A send for this event is already in progress.'], 409);
        }

        $recipients      = $this->resolveEventRecipients($request);
        $validRecipients = $recipients['valid'];
        $skippedCount    = $recipients['skipped'];

        if ($validRecipients->isEmpty()) {
            return response()->json([
                'message' => 'No recipients with a valid email address were found.',
                'skipped' => $skippedCount,
            ], 422);
        }

        $subject = $request->input('subject') ?: "New Event: {$event->event_title}";
        $message = $request->input('message') ?: 'We\'d love to see you there — details below. Thank you for being a valued KUBAA member.';

        // Create pending log rows up front so history/progress can be read
        // immediately, even before any job has run.
        $logs = $validRecipients->map(function (Member $member) use ($event) {
            return EventEmailLog::create([
                'event_id'        => $event->event_id,
                'member_id'       => $member->member_id,
                'recipient_name'  => $member->member_name,
                'recipient_email' => $member->member_email,
                'status'          => 'pending',
            ]);
        });

        $jobs = $logs->map(function (EventEmailLog $log) use ($event, $subject, $message) {
            return new SendEventEmailJob(
                eventId: $event->event_id,
                logId: $log->id,
                recipientEmail: $log->recipient_email,
                recipientName: $log->recipient_name ?? 'Member',
                emailSubject: $subject,
                customMessage: $message,
            );
        })->all();

        $eventId = $event->event_id;
        $sentBy  = optional($request->user())->id;

        $batch = Bus::batch($jobs)
            ->name("event-{$eventId}-send")
            ->allowFailures()
            ->then(function (Batch $batch) use ($eventId, $sentBy) {
                Event::where('event_id', $eventId)->update([
                    'send_status'  => $batch->hasFailures() ? 'completed_with_errors' : 'completed',
                    'last_sent_at' => now(),
                    'last_sent_by' => $sentBy,
                    'total_sent'   => $batch->processedJobs() - $batch->failedJobs,
                ]);
            })
            ->catch(function (Batch $batch) use ($eventId) {
                Event::where('event_id', $eventId)->update(['send_status' => 'failed']);
            })
            ->dispatch();

        EventEmailLog::whereIn('id', $logs->pluck('id'))->update(['batch_id' => $batch->id]);
        // NEW: send_started_at lets the stale-send watchdog (see
        // events:reconcile-stale-sends) tell "just started" apart from
        // "been sitting here for 40 minutes" without guessing.
        $event->update(['send_status' => 'sending', 'send_started_at' => now()]);

        return response()->json([
            'message'    => 'Event send has been queued.',
            'batch_id'   => $batch->id,
            'recipients' => $validRecipients->count(),
            'skipped'    => $skippedCount,
        ], 202);
    }

    /**
     * GET /events/members-for-selection
     *
     * Independent implementation for the Events module (kept separate from
     * NewsletterController::membersForSelection() per team preference,
     * rather than sharing a trait or the newsletter endpoint). Same
     * searchable member list for the "Selected Members" / "Single Member"
     * picker: every active+approved member, with `has_email` flagging
     * members who can't actually receive mail rather than hiding them.
     */
    public function membersForSelection(Request $request)
    {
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
            // getCollection()->map()->values() gives a plain array. Using
            // $members->through(...) here (my original mistake) returns the
            // *whole paginator object* under 'data' — which itself has its
            // own nested current_page/data/last_page/etc — so the frontend
            // would receive an object where it expected an array, and
            // members.find()/members.map() would fail with "not a function".
            'data' => $members->getCollection()->map(fn (Member $m) => [
                'member_id'  => $m->member_id,
                'name'       => $m->member_name,
                'student_id' => $m->member_studentid,
                'email'      => $m->member_email,
                'batch'      => $m->member_batch,
                'has_email'  => filled($m->member_email),
            ])->values(),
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
    }

    /**
     * GET /events/{id}/send-history
     */
    public function sendHistory($id)
    {
        $event = Event::findOrFail($id);

        $logs = $event->emailLogs()->orderByDesc('created_at')->paginate(25);

        // NEW: full per-status breakdown (was previously only
        // sent/failed/pending) plus a completion percentage, so the admin
        // panel can show real progress instead of a binary "Sending…" /
        // done. Existing keys (total/sent/failed/pending/last_sent_at) are
        // left untouched — this is purely additive, so nothing that already
        // reads this response breaks.
        $counts = $event->emailLogs()
            ->selectRaw('status, count(*) as c')
            ->groupBy('status')
            ->pluck('c', 'status');

        $total = (int) $counts->sum();
        $sent = (int) $counts->get('sent', 0);
        $failed = (int) $counts->get('failed', 0);
        $pending = (int) $counts->get('pending', 0);
        $processing = (int) $counts->get('processing', 0);
        $skipped = (int) $counts->get('skipped', 0);
        $resolved = $sent + $failed + $skipped;

        return response()->json([
            'data' => $logs->through(fn (EventEmailLog $log) => [
                'id'              => $log->id,
                'recipient_name'  => $log->recipient_name,
                'recipient_email' => $log->recipient_email,
                'status'          => $log->status,
                'error_message'   => $log->error_message,
                'failure_reason'  => $log->failure_reason,
                'retry_count'     => $log->retry_count,
                'sent_at'         => $log->sent_at?->toISOString(),
                'created_at'      => $log->created_at?->toISOString(),
            ]),
            'summary' => [
                'total'        => $total,
                'sent'         => $sent,
                'failed'       => $failed,
                'pending'      => $pending,
                'processing'   => $processing,
                'skipped'      => $skipped,
                'completion_percent' => $total > 0 ? (int) round(($resolved / $total) * 100) : 0,
                'last_sent_at' => $event->last_sent_at?->toISOString(),
                'send_status'  => $event->send_status,
            ],
        ]);
    }

    /**
     * POST /event-email-logs/{logId}/retry
     * Re-queues a single failed delivery.
     */
    public function retryFailedLog($logId)
    {
        $log = EventEmailLog::findOrFail($logId);

        if ($log->status !== 'failed') {
            return response()->json(['message' => 'Only failed deliveries can be retried.'], 422);
        }

        $event = Event::findOrFail($log->event_id);

        $log->update(['status' => 'pending', 'error_message' => null]);

        SendEventEmailJob::dispatch(
            eventId: $event->event_id,
            logId: $log->id,
            recipientEmail: $log->recipient_email,
            recipientName: $log->recipient_name ?? 'Member',
            emailSubject: "New Event: {$event->event_title}",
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
    private function resolveEventRecipients(Request $request): array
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
}