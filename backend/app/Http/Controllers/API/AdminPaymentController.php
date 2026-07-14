<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MemberPayment;
use App\Models\Member;
use Illuminate\Http\Request;
use Barryvdh\DomPDF\Facade\Pdf;

class AdminPaymentController extends Controller
{
    /**
     * Get all payments with filters and pagination
     * GET /api/admin/payments
     */
    public function index(Request $request)
    {
        $query = MemberPayment::with('member');

        $this->applyPaymentFilters($query, $request);

        $sortField = $this->resolvePaymentSortField($request->get('sort', 'memberpayment_id'));
        $sortOrder = $request->get('order', 'desc') === 'asc' ? 'asc' : 'desc';
        $query->orderBy($sortField, $sortOrder);

        $perPage  = $request->get('per_page', 20);
        $payments = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data'    => $payments->through(function ($payment) {
                return $this->formatPaymentData($payment);
            }),
            'filters' => [
                'years'    => MemberPayment::distinct()->pluck('memberpayment_foryear')->sort()->values(),
                'types'    => MemberPayment::distinct()->pluck('memberpayment_type')->sort()->values(),
                'methods'  => MemberPayment::distinct()->pluck('memberpayment_method')->sort()->values(),
                'statuses' => MemberPayment::distinct()->pluck('memberpayment_status')->sort()->values(),
            ],
        ]);
    }

    /**
     * Get single payment details
     * GET /api/admin/payments/{id}
     */
    public function show($id)
    {
        $payment = MemberPayment::with('member', 'sslTransaction', 'membershipLog')
            ->find($id);

        if (!$payment) {
            return response()->json([
                'success' => false,
                'message' => 'Payment not found',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data'    => $this->formatPaymentData($payment, true),
        ]);
    }

    /**
     * Update payment status
     * PUT /api/admin/payments/{id}/status
     */
    public function updateStatus(Request $request, $id)
    {
        $payment = MemberPayment::find($id);

        if (!$payment) {
            return response()->json([
                'success' => false,
                'message' => 'Payment not found',
            ], 404);
        }

        $request->validate([
            'status' => 'required|integer|in:0,1,2,3,4',
            'note'   => 'nullable|string|max:500',
        ]);

        $payment->update([
            'memberpayment_status'    => $request->status,
            'memberpayment_adminnote' => $request->note,
        ]);

        \Log::info('Payment status updated', [
            'payment_id' => $payment->memberpayment_id,
            'status'     => $request->status,
            'note'       => $request->note,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Payment status updated successfully',
            'data'    => $this->formatPaymentData($payment->fresh()),
        ]);
    }

    /**
     * Get payment statistics
     * GET /api/admin/payments/stats
     */
    public function stats(Request $request)
    {
        $query = MemberPayment::query();

        $this->applyPaymentFilters($query, $request);

        $total      = $query->count();
        $pending    = (clone $query)->where('memberpayment_status', MemberPayment::STATUS_PENDING)->count();
        $processing = (clone $query)->where('memberpayment_status', MemberPayment::STATUS_PROCESSING)->count();
        $completed  = (clone $query)->where('memberpayment_status', MemberPayment::STATUS_COMPLETED)->count();
        $failed     = (clone $query)->where('memberpayment_status', MemberPayment::STATUS_FAILED)->count();
        $cancelled  = (clone $query)->where('memberpayment_status', MemberPayment::STATUS_CANCELLED)->count();

        $totalAmount = (clone $query)
            ->where('memberpayment_status', MemberPayment::STATUS_COMPLETED)
            ->sum('memberpayment_paidamount');

        $yearlyStats = (clone $query)
            ->where('memberpayment_status', MemberPayment::STATUS_COMPLETED)
            ->selectRaw('YEAR(memberpayment_date) as year, COUNT(*) as count, SUM(memberpayment_paidamount) as total')
            ->groupBy('year')
            ->orderBy('year', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'data'    => [
                'total'        => $total,
                'pending'      => $pending,
                'processing'   => $processing,
                'completed'    => $completed,
                'failed'       => $failed,
                'cancelled'    => $cancelled,
                'total_amount' => $totalAmount,
                'yearly_stats' => $yearlyStats,
            ],
        ]);
    }

    /**
     * Export payments to CSV
     * GET /api/admin/payments/export
     */
    public function export(Request $request)
    {
        $query = MemberPayment::with('member');

        $this->applyPaymentFilters($query, $request);

        $sortField = $this->resolvePaymentSortField($request->get('sort', 'memberpayment_date'));
        $sortOrder = $request->get('order', 'desc') === 'asc' ? 'asc' : 'desc';
        $payments  = $query->orderBy($sortField, $sortOrder)->get();

        $filename = 'payments_export_' . date('Y-m-d_H-i-s') . '.csv';
        $handle   = fopen('php://temp', 'w+');

        fputcsv($handle, [
            'Payment ID', 'Member', 'Student ID', 'Email',
            'Amount', 'Type', 'Method', 'Status',
            'Membership Type', 'Year', 'Date',
        ]);

        foreach ($payments as $payment) {
            fputcsv($handle, [
                $payment->memberpayment_id,
                $payment->member->member_name        ?? 'N/A',
                $payment->member->member_studentid   ?? 'N/A',
                $payment->member->member_email       ?? 'N/A',
                $payment->memberpayment_paidamount,
                $payment->type_label,
                $payment->method_label,
                $payment->status_label,
                $payment->membership_type_label,
                $payment->memberpayment_foryear,
                $payment->memberpayment_date,
            ]);
        }

        rewind($handle);
        $csv = stream_get_contents($handle);
        fclose($handle);

        return response($csv, 200)
            ->header('Content-Type', 'text/csv')
            ->header('Content-Disposition', 'attachment; filename="' . $filename . '"');
    }

    /**
     * Export payments list to PDF.
     * GET /api/admin/payments/export-pdf
     *
     * ─── Root cause: PHP Fatal Error — memory exhausted inside dompdf ────────
     *
     * The error log shows:
     *   Allowed memory size of 134217728 bytes exhausted
     *   at dompdf/src/FontMetrics.php:374
     *   at dompdf/src/Css/Style.php:2286
     *
     * WAMP sets PHP's default memory_limit to 128 MB. dompdf needs more than
     * that just to:
     *   (a) load the DejaVu Sans Unicode font glyph table into memory, and
     *   (b) cascade CSS styles across every <td> in a multi-row table.
     *
     * This is a known dompdf behaviour on Windows/WAMP. The fix has three parts
     * that must ALL be applied together:
     *
     * FIX A — Raise memory_limit for this request only.
     *   ini_set('memory_limit', '256M') before calling Pdf::loadView().
     *   This is safe: the limit resets at the end of the PHP process.
     *   256 MB handles ~200–300 rows comfortably; use 512 M for larger exports.
     *
     * FIX B — Lower the row guard from 5 000 to a safe limit for the current
     *   memory budget. At 256 MB dompdf can process roughly 500 rows before
     *   approaching the limit again. Set the guard to 500 and show the user
     *   a clear message to filter first.
     *
     * FIX C — Remove :nth-child(even) from the Blade template.
     *   dompdf's CSS engine resolves :nth-child() by walking the entire DOM
     *   for every cell it styles. On a 100-row × 9-column table that is
     *   900 style-cascade passes each scanning up to 100 siblings — O(n²)
     *   memory growth. Replacing it with inline background on every other
     *   row (set in the controller) eliminates the CSS overhead entirely.
     */
    public function exportPdf(Request $request)
    {
        try {
            // ── FIX A: raise memory limit for this request only ───────────
            // 256 MB is enough for up to ~300 rows with dompdf + DejaVu Sans.
            // The original 128 MB WAMP default is exhausted just loading fonts.
            ini_set('memory_limit', '256M');

            $query = MemberPayment::with('member');

            $this->applyPaymentFilters($query, $request);

            $sortField = $this->resolvePaymentSortField($request->get('sort', 'memberpayment_id'));
            $sortOrder = $request->get('order', 'desc') === 'asc' ? 'asc' : 'desc';
            $query->orderBy($sortField, $sortOrder);

            $total = $query->count();

            // ── FIX B: lower the row guard to a safe limit ────────────────
            // dompdf's CSS engine has O(n²) memory growth with :nth-child and
            // large tables. At 256 MB, ~500 rows is the safe ceiling.
            // The guard keeps the export fast AND prevents OOM crashes.
            $maxExportRows = 500;
            if ($total > $maxExportRows) {
                return response()->json([
                    'success' => false,
                    'message' => "The current filters match {$total} payments. PDF export is limited to {$maxExportRows} rows to prevent timeouts — please narrow your filters (by date range, status, or type) and try again. Use CSV export for large datasets.",
                ], 422);
            }

            $payments = $query->get();

            $rows    = collect();
            $sumPaid = 0;

            foreach ($payments as $index => $payment) {
                $sumPaid += (float) $payment->memberpayment_paidamount;
                $rows->push([
                    'serial'      => $index + 1,
                    'id'          => $payment->memberpayment_id,
                    'member_name' => $payment->member->member_name      ?? 'N/A',
                    'student_id'  => $payment->member->member_studentid ?? 'N/A',
                    'amount'      => number_format((float) $payment->memberpayment_paidamount, 2),
                    'type'        => $payment->type_label,
                    'method'      => $payment->method_label,
                    'status'      => $payment->status_label,
                    'date'        => $payment->memberpayment_date?->format('Y-m-d'),
                    // ── FIX C: pre-compute stripe colour in PHP ───────────
                    // Eliminates :nth-child(even) from the Blade template.
                    // dompdf resolves :nth-child by scanning all siblings for
                    // every cell — O(n²) memory growth on large tables.
                    // A plain inline background costs zero extra memory.
                    'row_bg'      => ($index % 2 === 1) ? '#fafbfb' : 'transparent',
                ]);
            }

            $pdf = Pdf::loadView('admin.payments.export', [
                'payments'      => $rows,
                'total'         => $rows->count(),
                'totalAmount'   => number_format($sumPaid, 2),
                'generatedAt'   => now()->format('M d, Y \a\t h:i A'),
                'filterSummary' => $this->describePaymentFilters($request),
                'logoPath'      => $this->resolveLogoPath(),
                // ── Branding / report-header data (additive, optional) ──
                'orgInfo'       => $this->resolveOrgInfo(),
                'reportTitle'   => 'Payment Report',
                'sortLabel'     => $this->describePaymentSortLabel($sortField, $sortOrder),
                'exportedBy'    => optional($request->user())->name
                    ?? optional($request->user())->member_name
                    ?? null,
            ])
                ->setPaper('a4', 'landscape')
                // Same dompdf chroot fix as AdminMemberController::exportPdf() —
                // grants read access to the directories that actually hold the
                // logo, regardless of what config/dompdf.php has published.
                ->setOptions([
                    'chroot' => [public_path(), storage_path('app/public')],
                ]);

            $filename = 'kubaa-payments-' . now()->format('Y-m-d-His') . '.pdf';

            if (ob_get_level()) {
                ob_end_clean();
            }

            return $pdf->download($filename);

        } catch (\Exception $e) {
            \Log::error('Payment PDF export failed', [
                'error'   => $e->getMessage(),
                'trace'   => $e->getTraceAsString(),
                'filters' => $request->all(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'PDF generation failed. Please try again or contact support.',
                'debug'   => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }

    /**
     * Download an individual payment invoice as PDF.
     * GET /api/admin/payments/{id}/invoice
     *
     * Same memory fix as exportPdf() — dompdf exhausts 128 MB loading
     * DejaVu Sans even for a single-page invoice.
     */
    public function invoicePdf($id)
    {
        try {
            // ── FIX A (invoice): raise memory limit for this request only ─
            ini_set('memory_limit', '256M');

            $payment = MemberPayment::with(['member', 'sslTransaction', 'membershipLog'])
                ->find($id);

            if (!$payment) {
                return response()->json([
                    'success' => false,
                    'message' => 'Payment not found',
                ], 404);
            }

            $invoiceNumber = 'KUBAA-INV-' . str_pad($payment->memberpayment_id, 6, '0', STR_PAD_LEFT);

            $data = [
                'invoiceNumber'  => $invoiceNumber,
                'generatedAt'    => now()->format('M d, Y \a\t h:i A'),
                'logoPath'       => $this->resolveLogoPath(),
                'orgInfo'        => $this->resolveOrgInfo(),

                'memberName'     => $payment->member->member_name      ?? 'N/A',
                'studentId'      => $payment->member->member_studentid ?? 'N/A',
                'email'          => $payment->member->member_email     ?? 'N/A',
                'phone'          => $payment->member->member_mobile    ?? 'N/A',
                'batch'          => $payment->member->member_batch     ?? 'N/A',
                'degree'         => $payment->member->member_degree    ?? 'N/A',

                'paymentId'      => $payment->memberpayment_id,
                'transactionId'  => $payment->memberpayment_code       ?? 'N/A',
                'paymentDate'    => $payment->memberpayment_date?->format('M d, Y') ?? 'N/A',
                'paymentType'    => $payment->type_label,
                'paymentMethod'  => $payment->method_label,
                'paymentStatus'  => $payment->status_label,
                'membershipType' => $payment->membership_type_label,
                'membershipYear' => $payment->memberpayment_foryear,
                'billAmount'     => number_format((float) $payment->memberpayment_billamount, 2),
                'paidAmount'     => number_format((float) $payment->memberpayment_paidamount, 2),
                'adminNote'      => $payment->memberpayment_adminnote ?? '',
                'systemMsg'      => $payment->memberpayment_systemmsg ?? '',
                'sslKey'         => $payment->memberpayment_sslkey    ?? null,
            ];

            $pdf = Pdf::loadView('admin.payments.invoice', $data)
                ->setPaper('a4', 'portrait')
                // Same dompdf chroot fix as exportPdf()/AdminMemberController —
                // without this the logo can silently fail to render even when
                // resolveLogoPath() returns a path that genuinely exists.
                ->setOptions([
                    'chroot' => [public_path(), storage_path('app/public')],
                ]);

            $filename = 'kubaa-invoice-' . $invoiceNumber . '-' . now()->format('Y-m-d') . '.pdf';

            if (ob_get_level()) {
                ob_end_clean();
            }

            return $pdf->download($filename);

        } catch (\Exception $e) {
            \Log::error('Payment invoice PDF generation failed', [
                'payment_id' => $id,
                'error'      => $e->getMessage(),
                'trace'      => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Invoice generation failed. Please try again.',
                'debug'   => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    //  Private helpers
    // ─────────────────────────────────────────────────────────────────────────

    private function applyPaymentFilters($query, Request $request)
    {
        if ($request->filled('search')) {
            $search = $request->search;
            $query->whereHas('member', function ($q) use ($search) {
                $q->where('member_name', 'LIKE', "%{$search}%")
                  ->orWhere('member_studentid', 'LIKE', "%{$search}%")
                  ->orWhere('member_email', 'LIKE', "%{$search}%");
            });
        }

        if ($request->has('status') && $request->status != '') {
            $query->where('memberpayment_status', $request->status);
        }

        if ($request->has('type') && $request->type != '') {
            $query->where('memberpayment_type', $request->type);
        }

        if ($request->has('method') && $request->method != '') {
            $query->where('memberpayment_method', $request->method);
        }

        if ($request->has('membership_type') && $request->membership_type != '') {
            $query->where('memberpayment_membershiptype', $request->membership_type);
        }

        if ($request->has('year') && $request->year != '') {
            $query->where('memberpayment_foryear', $request->year);
        }

        if ($request->has('date_from') && $request->date_from) {
            $query->where('memberpayment_date', '>=', $request->date_from);
        }

        if ($request->has('date_to') && $request->date_to) {
            $query->where('memberpayment_date', '<=', $request->date_to);
        }

        if ($request->has('min_amount') && $request->min_amount) {
            $query->where('memberpayment_paidamount', '>=', $request->min_amount);
        }

        if ($request->has('max_amount') && $request->max_amount) {
            $query->where('memberpayment_paidamount', '<=', $request->max_amount);
        }

        return $query;
    }

    private function resolvePaymentSortField($field)
    {
        $allowed = [
            'memberpayment_id',
            'memberpayment_date',
            'memberpayment_paidamount',
            'memberpayment_foryear',
            'memberpayment_status',
        ];

        return in_array($field, $allowed) ? $field : 'memberpayment_id';
    }

    private function describePaymentFilters(Request $request)
    {
        $labels = [];

        if ($request->filled('search')) {
            $labels[] = 'Search: "' . $request->search . '"';
        }
        if ($request->has('status') && $request->status != '') {
            $labels[] = 'Status: ' . match ((string) $request->status) {
                '0' => 'Pending',
                '1' => 'Processing',
                '2' => 'Completed',
                '3' => 'Failed',
                '4' => 'Cancelled',
                default => $request->status,
            };
        }
        if ($request->has('type') && $request->type != '') {
            $labels[] = 'Type: ' . ($request->type == '1' ? 'Upgrade' : 'Renew');
        }
        if ($request->has('method') && $request->method != '') {
            $labels[] = 'Method: ' . ($request->method == '1' ? 'Online' : 'Offline');
        }
        if ($request->has('membership_type') && $request->membership_type != '') {
            $labels[] = 'Membership: ' . ($request->membership_type == '99' ? 'Yearly' : 'Lifetime');
        }
        if ($request->filled('year')) {
            $labels[] = 'Year: ' . $request->year;
        }
        if ($request->filled('date_from')) {
            $labels[] = 'From: ' . $request->date_from;
        }
        if ($request->filled('date_to')) {
            $labels[] = 'To: ' . $request->date_to;
        }
        if ($request->filled('min_amount')) {
            $labels[] = 'Min Amount: ' . $request->min_amount;
        }
        if ($request->filled('max_amount')) {
            $labels[] = 'Max Amount: ' . $request->max_amount;
        }

        return $labels;
    }

    /**
     * Resolve an absolute filesystem path to the KUBAA logo for embedding in
     * PDFs — same candidate locations/extensions as
     * AdminMemberController::resolveLogoPath(), kept in sync deliberately so
     * every exported PDF (member list, payment report, invoice) resolves the
     * logo identically instead of drifting out of sync with separate
     * hardcoded paths.
     */
    private function resolveLogoPath()
    {
        $candidateDirs = [
            public_path('storage'),
            storage_path('app/public/branding'),
        ];

        $candidateNames = ['kubaa-logo', 'logo'];
        $extensions = ['png', 'jpg', 'jpeg'];

        foreach ($candidateDirs as $dir) {
            foreach ($candidateNames as $name) {
                foreach ($extensions as $ext) {
                    $path = $dir . DIRECTORY_SEPARATOR . $name . '.' . $ext;

                    if (is_file($path) && is_readable($path)) {
                        return $path;
                    }
                }
            }
        }

        \Log::warning(
            'KUBAA payment export: logo file not found in any candidate location.',
            ['checked_dirs' => $candidateDirs]
        );

        return null;
    }

    /**
     * Organization branding shown in the payment report / invoice headers —
     * same shape and values as AdminMemberController::resolveOrgInfo() so
     * every PDF in the app shows identical org identity.
     */
    private function resolveOrgInfo()
    {
        return [
            'name' => 'KUBAA',
            'full_title' => 'Khulna University Biotechnology & Genetic Engineering Alumni Association',
            'tagline' => 'A Community of Excellence',
            'address' => null,   // e.g. 'Khulna University, Khulna-9208, Bangladesh'
            'website' => null,   // e.g. 'www.kubaa.org'
            'email' => null,     // e.g. 'info@kubaa.org'
            'phone' => null,     // e.g. '+880-XXX-XXXXXX'
        ];
    }

    /**
     * Human-readable "Field (Direction)" label for the payment report's
     * report-info bar, mirroring resolvePaymentSortField()'s whitelist.
     */
    private function describePaymentSortLabel($field, $order)
    {
        $labels = [
            'memberpayment_id' => 'Payment ID',
            'memberpayment_date' => 'Date',
            'memberpayment_paidamount' => 'Amount Paid',
            'memberpayment_foryear' => 'Year',
            'memberpayment_status' => 'Status',
        ];

        $label = $labels[$field] ?? 'Payment ID';
        $direction = strtolower($order) === 'asc' ? 'Ascending' : 'Descending';

        return "{$label} ({$direction})";
    }

    private function formatPaymentData($payment, $withDetail = false)
    {
        $data = [
            'id'                   => $payment->memberpayment_id,
            'member_id'            => $payment->member_id,
            'member_name'          => $payment->member->member_name          ?? 'N/A',
            'student_id'           => $payment->member->member_studentid     ?? 'N/A',
            'email'                => $payment->member->member_email         ?? 'N/A',
            'mobile'               => $payment->member->member_mobile        ?? 'N/A',
            'code'                 => $payment->memberpayment_code,
            'type'                 => $payment->type_label,
            'type_code'            => $payment->memberpayment_type,
            'method'               => $payment->method_label,
            'method_code'          => $payment->memberpayment_method,
            'status'               => $payment->status_label,
            'status_code'          => $payment->memberpayment_status,
            'membership_type'      => $payment->membership_type_label,
            'membership_type_code' => $payment->memberpayment_membershiptype,
            'year'                 => $payment->memberpayment_foryear,
            'bill_amount'          => $payment->memberpayment_billamount,
            'paid_amount'          => $payment->memberpayment_paidamount,
            'amount_received'      => $payment->memberpayment_amountreceived,
            'date'                 => $payment->memberpayment_date?->format('Y-m-d'),
            'system_message'       => $payment->memberpayment_systemmsg,
            'admin_note'           => $payment->memberpayment_adminnote,
        ];

        if ($withDetail) {
            $data['ssl_key']         = $payment->memberpayment_sslkey;
            $data['ssl_response']    = $payment->memberpayment_sslresponse;
            $data['ssl_transaction'] = $payment->sslTransaction;
            $data['membership_log']  = $payment->membershipLog;
            $data['member_detail']   = $payment->member ? [
                'name'       => $payment->member->member_name,
                'student_id' => $payment->member->member_studentid,
                'email'      => $payment->member->member_email,
                'mobile'     => $payment->member->member_mobile,
                'batch'      => $payment->member->member_batch,
                'degree'     => $payment->member->member_degree,
            ] : null;
        }

        return $data;
    }
}