<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Member;
use App\Models\MemberDetail;
use App\Models\MemberLog;
use App\Models\MemberPublication;
use App\Models\MembershipStatus;
use App\Models\Notification;
use App\Mail\MemberApprovedMail;
use App\Mail\MemberBlockedMail;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Barryvdh\DomPDF\Facade\Pdf;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

class AdminMemberController extends Controller
{
    /**
     * Get all members with filters and pagination
     * GET /api/admin/members
     */
    public function index(Request $request)
    {
        $query = Member::with('detail', 'membershipStatus');

        // ─── Filters (shared with exportPdf) ───────────────────────────────
        $this->applyMemberFilters($query, $request);

        // ─── Sorting ──────────────────────────────────────────────────────

        $sortField = $this->resolveSortField($request->get('sort', 'member_id'));
        $sortOrder = $request->get('order', 'desc') === 'asc' ? 'asc' : 'desc';
        $query->orderBy($sortField, $sortOrder);

        // ─── Pagination ────────────────────────────────────────────────────

        $perPage = $request->get('per_page', 20);
        $members = $query->paginate($perPage);

        // ─── Format Response ─────────────────────────────────────────────

        return response()->json([
            'success' => true,
            'data' => $members->through(function ($member) {
                return $this->formatMemberData($member);
            }),
            'filters' => [
                'batches' => Member::distinct()->pluck('member_batch')->sort()->values(),
                'degrees' => Member::distinct()->pluck('member_degree')->sort()->values(),
            ],
        ]);
    }

    /**
     * Export the member list as a PDF, honoring whatever filters/search/sort
     * are currently applied on the listing page (GET /api/admin/members).
     *
     * GET /api/admin/members/export
     */
    public function exportPdf(Request $request)
    {
        $query = Member::query();

        // Same filter chain as index() — single source of truth, no
        // duplicated WHERE clauses to keep in sync.
        $this->applyMemberFilters($query, $request);

        $sortField = $this->resolveSortField($request->get('sort', 'member_id'));
        $sortOrder = $request->get('order', 'desc') === 'asc' ? 'asc' : 'desc';
        $query->orderBy($sortField, $sortOrder);

        $total = $query->count();

        // Guardrail: a multi-thousand-row PDF can stall the request/worker.
        // Ask the admin to narrow filters instead of silently truncating data.
        $maxExportRows = 5000;
        if ($total > $maxExportRows) {
            return response()->json([
                'success' => false,
                'message' => "This export would contain {$total} members, which exceeds the {$maxExportRows} row limit. Please narrow your filters and try again.",
            ], 422);
        }

        // Lazily stream rows from the DB with a single query instead of
        // loading everything via paginate()/get() at once.
        $rows = collect();
        foreach ($query->cursor() as $member) {
            $rows->push([
                'serial' => $rows->count() + 1,
                'student_id' => $member->member_studentid,
                'name' => $member->member_name,
                'type' => $member->membership_type_label,
                'degree' => $member->member_degree,
                'email' => $member->member_email,
                'mobile' => $member->member_mobile,
                'status' => $this->exportStatusLabel($member),
            ]);
        }

        $pdf = Pdf::loadView('admin.members.export', [
            'members' => $rows,
            'total' => $rows->count(),
            'generatedAt' => now()->format('M d, Y \a\t h:i A'),
            'filterSummary' => $this->describeAppliedFilters($request),
            'logoPath' => $this->resolveLogoPath(),
            // ── Branding / report-header data (additive, optional) ──────
            'orgInfo' => $this->resolveOrgInfo(),
            'reportTitle' => 'Member Directory',
            'sortLabel' => $this->describeSortLabel($sortField, $sortOrder),
            'exportedBy' => optional($request->user())->name
                ?? optional($request->user())->member_name
                ?? null,
        ])
            ->setPaper('a4', 'landscape')
            ->setOptions([
                'chroot' => [public_path(), storage_path('app/public')],
            ]);

        $filename = 'kubaa-members-' . now()->format('Y-m-d-His') . '.pdf';

        return $pdf->download($filename);
    }

    /**
     * Export the member list as an Excel (.xlsx) file, honoring whatever
     * filters/search/sort are currently applied on the listing page —
     * same filter chain and guardrail as exportPdf(), just a different
     * output format.
     *
     * GET /api/admin/members/export-excel
     */
    public function exportExcel(Request $request)
    {
        $query = Member::query();

        // Same filter chain as index()/exportPdf() — single source of
        // truth, no duplicated WHERE clauses to keep in sync.
        $this->applyMemberFilters($query, $request);

        $sortField = $this->resolveSortField($request->get('sort', 'member_id'));
        $sortOrder = $request->get('order', 'desc') === 'asc' ? 'asc' : 'desc';
        $query->orderBy($sortField, $sortOrder);

        $total = $query->count();

        // Same guardrail as exportPdf() — a huge sheet is slow to build
        // and slow for the admin to open; ask them to narrow filters.
        $maxExportRows = 5000;
        if ($total > $maxExportRows) {
            return response()->json([
                'success' => false,
                'message' => "This export would contain {$total} members, which exceeds the {$maxExportRows} row limit. Please narrow your filters and try again.",
            ], 422);
        }

        $headings = [
            'Member ID', 'Student ID', 'Name', 'Email', 'Phone',
            'Batch', 'Degree', 'Membership Type', 'Membership Status',
            'Registration Date', 'Expiry Date', 'Approved', 'Active',
            'Blocked', 'Registration Paid', 'Payment Complete',
        ];

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Members');

        $sheet->fromArray($headings, null, 'A1');

        $headerRange = 'A1:' . $sheet->getHighestColumn() . '1';
        $sheet->getStyle($headerRange)->getFont()->setBold(true);
        $sheet->getStyle($headerRange)->getFont()->getColor()->setRGB('FFFFFF');
        $sheet->getStyle($headerRange)->getFill()
            ->setFillType(Fill::FILL_SOLID)
            ->getStartColor()->setRGB('0F1F17');
        $sheet->freezePane('A2');

        // Lazily stream rows from the DB with a single query instead of
        // loading everything via get() at once — mirrors exportPdf().
        $row = 2;
        foreach ($query->cursor() as $member) {
            $sheet->fromArray([
                $member->member_id,
                $member->member_studentid,
                $member->member_name,
                $member->member_email,
                $member->member_mobile,
                $member->member_batch,
                $member->member_degree,
                $member->membership_type_label,
                $this->exportStatusLabel($member),
                $member->member_registrationdate?->format('Y-m-d'),
                $member->member_expiredate?->format('Y-m-d') ?? 'N/A',
                $member->member_approved ? 'Yes' : 'No',
                $member->member_activestatus ? 'Yes' : 'No',
                $member->member_blocked ? 'Yes' : 'No',
                $member->member_registrationpaid ? 'Yes' : 'No',
                $member->member_paymentcomplete ? 'Yes' : 'No',
            ], null, 'A' . $row);
            $row++;
        }

        foreach (range('A', $sheet->getHighestColumn()) as $col) {
            $sheet->getColumnDimension($col)->setAutoSize(true);
        }

        $filename = 'kubaa-members-' . now()->format('Y-m-d-His') . '.xlsx';
        $writer  = new Xlsx($spreadsheet);

        // Write to a temporary file on disk, then stream that file to the
        // browser.  Serving a real file avoids any web-server output-buffer
        // or FastCGI response-size limits that can corrupt a streamed xlsx
        // when the row count grows large.
        $tmpFile = tempnam(sys_get_temp_dir(), 'kubaa_excel_');

        try {
            $writer->save($tmpFile);
        } catch (\Throwable $e) {
            @unlink($tmpFile);

            // Surface a readable JSON error instead of a binary blob
            // so the React front-end can display a proper message.
            return response()->json([
                'success' => false,
                'message' => 'Excel generation failed: ' . $e->getMessage()
                    . ' — ensure maennchen/zipstream-php ~2.4.0 is installed (see controller doc-block).',
            ], 500);
        }

        return response()
            ->download($tmpFile, $filename, [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ])
            ->deleteFileAfterSend(true);
    }

    /**
     * Shared filter chain used by both index() and exportPdf() so the
     * exported PDF always matches exactly what the listing page shows.
     */
    private function applyMemberFilters($query, Request $request)
    {
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('member_name', 'LIKE', "%{$search}%")
                  ->orWhere('member_studentid', 'LIKE', "%{$search}%")
                  ->orWhere('member_email', 'LIKE', "%{$search}%")
                  ->orWhere('member_mobile', 'LIKE', "%{$search}%");
            });
        }

        if ($request->filled('batch')) {
            $query->where('member_batch', $request->batch);
        }

        if ($request->filled('degree')) {
            $query->where('member_degree', $request->degree);
        }

        if ($request->has('membership_status') && $request->membership_status != '') {
            $query->where('member_membershipstatus', $request->membership_status);
        }

        if ($request->has('approved') && $request->approved != '') {
            $query->where('member_approved', $request->approved);
        }

        if ($request->has('active') && $request->active != '') {
            $query->where('member_activestatus', $request->active);
        }

        if ($request->has('blocked') && $request->blocked != '') {
            $query->where('member_blocked', $request->blocked);
        }

        if ($request->has('registration_paid') && $request->registration_paid != '') {
            $query->where('member_registrationpaid', $request->registration_paid);
        }

        return $query;
    }

    /**
     * Whitelist sortable columns so ?sort= can't be used to probe/inject
     * arbitrary column names.
     */
    private function resolveSortField($field)
    {
        $allowed = [
            'member_id',
            'member_name',
            'member_studentid',
            'member_batch',
            'member_degree',
            'member_registrationdate',
            'member_expiredate',
        ];

        return in_array($field, $allowed) ? $field : 'member_id';
    }

    /**
     * Human-readable status label for the export table — mirrors the badge
     * logic in the React listing page (getStatusBadge in MembersPage.jsx).
     */
    private function exportStatusLabel(Member $member)
    {
        if ($member->member_blocked) return 'Blocked';
        if (!$member->member_approved) return 'Pending';
        if (!$member->member_activestatus) return 'Inactive';
        if ($member->member_membershipstatus == 0) return 'Expired';
        if ($member->member_membershipstatus == -1) return 'Pending Payment';
        return 'Active';
    }

    /**
     * Turn the active query params into a readable "Filters applied: ..."
     * line for the PDF header, mirroring the filter tags shown on the page.
     */
    private function describeAppliedFilters(Request $request)
    {
        $labels = [];

        if ($request->filled('search')) {
            $labels[] = 'Search: "' . $request->search . '"';
        }
        if ($request->filled('batch')) {
            $labels[] = 'Batch: ' . $request->batch;
        }
        if ($request->filled('degree')) {
            $labels[] = 'Degree: ' . $request->degree;
        }
        if ($request->has('membership_status') && $request->membership_status != '') {
            $labels[] = 'Membership: ' . match ((string) $request->membership_status) {
                '-1' => 'Pending Payment',
                '0' => 'Expired',
                '1' => 'Active',
                default => $request->membership_status,
            };
        }
        if ($request->has('approved') && $request->approved != '') {
            $labels[] = 'Approval: ' . ($request->approved == '1' ? 'Approved' : 'Pending');
        }
        if ($request->has('blocked') && $request->blocked != '') {
            $labels[] = 'Blocked: ' . ($request->blocked == '1' ? 'Yes' : 'No');
        }
        if ($request->has('registration_paid') && $request->registration_paid != '') {
            $labels[] = 'Registration Paid: ' . ($request->registration_paid == '1' ? 'Paid' : 'Unpaid');
        }

        return $labels;
    }

    /**
     * Resolve an absolute filesystem path to the KUBAA logo for embedding
     * in the PDF, or null if it isn't present (dompdf needs a real path,
     * not a public URL).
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
        \Illuminate\Support\Facades\Log::warning(
            'KUBAA member export: logo file not found in any candidate location.',
            ['checked_dirs' => $candidateDirs]
        );

        return null;
    }

    /**
     * Organization branding details shown in the PDF report header.
     * Fill in whatever is officially confirmed (address, website, email,
     * phone) — the Blade view only renders a field when it's non-empty,
     * so leaving any of these null is safe and won't break the layout.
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
     * Human-readable "Field (Direction)" label for the report-info bar,
     * mirroring resolveSortField()'s whitelist so the PDF always shows a
     * recognizable column name instead of a raw DB field.
     */
    private function describeSortLabel($field, $order)
    {
        $labels = [
            'member_id' => 'Member ID',
            'member_name' => 'Name',
            'member_studentid' => 'Student ID',
            'member_batch' => 'Batch',
            'member_degree' => 'Degree',
            'member_registrationdate' => 'Registration Date',
            'member_expiredate' => 'Expiry Date',
        ];

        $label = $labels[$field] ?? 'Member ID';
        $direction = strtolower($order) === 'asc' ? 'Ascending' : 'Descending';

        return "{$label} ({$direction})";
    }

    /**
     * Get single member details
     * GET /api/admin/members/{id}
     */
    public function show($id)
    {
        $member = Member::with('detail', 'membershipStatus', 'payments', 'logs', 'publications')
            ->find($id);

        if (!$member) {
            return response()->json([
                'success' => false,
                'message' => 'Member not found'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $this->formatMemberData($member, true),
        ]);
    }

    /**
     * Create new member (Admin)
     * POST /api/admin/members
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'member_name' => 'required|string|max:100',
            'member_studentid' => 'required|string|max:20|unique:member,member_studentid',
            'member_email' => 'required|email|max:50|unique:member,member_email',
            'member_mobile' => 'required|string|max:18',
            'member_gender' => 'required|in:Male,Female,Other',
            'member_dob' => 'required|date|before:today',
            'member_degree' => 'required|in:BSC,MSC',
            'member_batch' => 'required|string|max:4',
            'member_bloodgroup' => 'required|string|max:15',
            'member_password' => 'required|string|min:8|confirmed',
            'memberdetail_fathername' => 'nullable|string|max:50',
            'memberdetail_mothername' => 'nullable|string|max:50',
            'memberdetail_maritalstatus' => 'nullable|in:Married,Widowed,Separated,Single',
            'memberdetail_ms_completed' => 'nullable|boolean',
            'memberdetail_phd_completed' => 'nullable|boolean',
            'memberdetail_profession' => 'nullable|string|max:18',
            'memberdetail_professionval1' => 'nullable|string',
            'memberdetail_professionval2' => 'nullable|string',
            'memberdetail_professionval3' => 'nullable|string',
            'memberdetail_current_city' => 'nullable|string|max:100',
            'memberdetail_current_country' => 'nullable|string|max:100',
            'memberdetail_latitude' => 'nullable|numeric|between:-90,90',
            'memberdetail_longitude' => 'nullable|numeric|between:-180,180',
            'memberdetail_fb' => 'nullable|url|max:255',
            'memberdetail_ln' => 'nullable|url|max:255',
            'memberdetail_tw' => 'nullable|url|max:255',
            'member_approved' => 'boolean',
            'member_activestatus' => 'boolean',
            'member_type' => 'in:0,99,100',
            'member_membershipstatus' => 'integer|min:-1|max:1',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            DB::beginTransaction();

            $accessKey = Str::random(40);

            // Create member
            $member = Member::create([
                'member_studentid' => $request->member_studentid,
                'member_password' => md5($request->member_password),
                'member_name' => $request->member_name,
                'member_email' => $request->member_email,
                'member_mobile' => $request->member_mobile,
                'member_gender' => $request->member_gender,
                'member_dob' => $request->member_dob,
                'member_degree' => $request->member_degree,
                'member_batch' => $request->member_batch,
                'member_bloodgroup' => $request->member_bloodgroup,
                'member_activestatus' => $request->member_activestatus ?? 1,
                'member_approved' => $request->member_approved ?? 1,
                'member_type' => $request->member_type ?? 0,
                'member_membershipstatus' => $request->member_membershipstatus ?? -1,
                'member_registrationtype' => 2, // Admin registered
                'member_accesskey' => $accessKey,
                'member_registrationkey' => uniqid('', true),
                'member_registrationpaid' => 0,
                'member_paymentcomplete' => 0,
                'member_forcedpasswordchange' => 0,
                'member_blocked' => 0,
            ]);

            // Create member detail
            MemberDetail::create([
                'member_id' => $member->member_id,
                'memberdetail_fathername' => $request->memberdetail_fathername ?? '',
                'memberdetail_mothername' => $request->memberdetail_mothername ?? '',
                'memberdetail_emergencymobile' => $request->memberdetail_emergencymobile ?? null,
                'memberdetail_maritalstatus' => $request->memberdetail_maritalstatus ?? 'Single',
                'memberdetail_highetsdegree' => $request->member_degree ?? 'BSC',
                'memberdetail_ms_completed' => $request->boolean('memberdetail_ms_completed'),
                'memberdetail_phd_completed' => $request->boolean('memberdetail_phd_completed'),
                'memberdetail_profession' => $request->memberdetail_profession ?? '0',
                'memberdetail_professionval1' => $request->memberdetail_professionval1 ?? '',
                'memberdetail_professionval2' => $request->memberdetail_professionval2 ?? '',
                'memberdetail_professionval3' => $request->memberdetail_professionval3 ?? '',
                'memberdetail_current_city' => $request->memberdetail_current_city ?? null,
                'memberdetail_current_country' => $request->memberdetail_current_country ?? null,
                'memberdetail_latitude' => $request->memberdetail_latitude ?? null,
                'memberdetail_longitude' => $request->memberdetail_longitude ?? null,
                'memberdetail_fb' => $request->memberdetail_fb ?? '',
                'memberdetail_ln' => $request->memberdetail_ln ?? '',
                'memberdetail_tw' => $request->memberdetail_tw ?? '',
            ]);

            // Create membership status
            MembershipStatus::create([
                'member_id' => $member->member_id,
                'membershipstatus_status' => $request->member_membershipstatus ?? -1,
                'membershipstatus_renewaldate' => null,
                'membershipstatus_expiredate' => null,
                'membershipstatus_renewalkey' => null,
            ]);

            // Log creation
            MemberLog::create([
                'member_id' => $member->member_id,
                'memberlog_accesskey' => $accessKey,
                'memberlog_date' => now()->format('Y-m-d'),
                'memberlog_action' => MemberLog::ACTION_REGISTER,
                'memberlog_ip' => $request->ip(),
                'memberlog_location' => $request->userAgent(),
                'memberlog_actionnote' => 'Member created by admin',
            ]);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Member created successfully',
                'data' => $this->formatMemberData($member, true),
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'success' => false,
                'message' => 'Failed to create member: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update member
     * PUT /api/admin/members/{id}
     */
    public function update(Request $request, $id)
    {
        $member = Member::find($id);

        if (!$member) {
            return response()->json([
                'success' => false,
                'message' => 'Member not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'member_name' => 'sometimes|string|max:100',
            'member_studentid' => 'sometimes|string|max:20|unique:member,member_studentid,' . $id . ',member_id',
            'member_email' => 'sometimes|email|max:50|unique:member,member_email,' . $id . ',member_id',
            'member_mobile' => 'sometimes|string|max:18',
            'member_gender' => 'sometimes|in:Male,Female,Other',
            'member_dob' => 'sometimes|date|before:today',
            'member_degree' => 'sometimes|in:BSC,MSC',
            'member_batch' => 'sometimes|string|max:4',
            'member_bloodgroup' => 'sometimes|string|max:15',
            'member_type' => 'sometimes|in:0,99,100',
            'member_membershipstatus' => 'sometimes|integer|min:-1|max:1',
            'member_approved' => 'sometimes|boolean',
            'member_activestatus' => 'sometimes|boolean',
            'member_blocked' => 'sometimes|boolean',
            'member_expiredate' => 'sometimes|date|nullable',
            'memberdetail_fathername' => 'nullable|string|max:50',
            'memberdetail_mothername' => 'nullable|string|max:50',
            'memberdetail_maritalstatus' => 'nullable|in:Married,Widowed,Separated,Single',
            'memberdetail_highetsdegree' => 'nullable|in:BSC,MSC',
            'memberdetail_ms_completed' => 'nullable|boolean',
            'memberdetail_phd_completed' => 'nullable|boolean',
            'memberdetail_profession' => 'nullable|string|max:18',
            'memberdetail_professionval1' => 'nullable|string',
            'memberdetail_professionval2' => 'nullable|string',
            'memberdetail_professionval3' => 'nullable|string',
            'memberdetail_current_city' => 'nullable|string|max:100',
            'memberdetail_current_country' => 'nullable|string|max:100',
            'memberdetail_latitude' => 'nullable|numeric|between:-90,90',
            'memberdetail_longitude' => 'nullable|numeric|between:-180,180',
            'memberdetail_fb' => 'nullable|url|max:255',
            'memberdetail_ln' => 'nullable|url|max:255',
            'memberdetail_tw' => 'nullable|url|max:255',
        ]);

        if ($validator->fails()) {

            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            DB::beginTransaction();

            // Update member fields
            $memberData = [];
            $fields = [
                'member_name', 'member_studentid', 'member_email', 'member_mobile',
                'member_gender', 'member_dob', 'member_degree', 'member_batch',
                'member_bloodgroup', 'member_type', 'member_membershipstatus',
                'member_approved', 'member_activestatus', 'member_blocked',
                'member_expiredate', 'member_registrationpaid', 'member_paymentcomplete',
            ];

            foreach ($fields as $field) {
                if ($request->has($field)) {
                    $memberData[$field] = $request->$field;
                }
            }

            if (!empty($memberData)) {
                $member->update($memberData);
            }

            // Update member detail
            $detailData = [];
            $detailFields = [
                'memberdetail_fathername' => 'memberdetail_fathername',
                'memberdetail_mothername' => 'memberdetail_mothername',
                'memberdetail_emergencymobile' => 'memberdetail_emergencymobile',
                'memberdetail_maritalstatus' => 'memberdetail_maritalstatus',
                'memberdetail_highetsdegree' => 'memberdetail_highetsdegree',
                'memberdetail_profession' => 'memberdetail_profession',
                'memberdetail_professionval1' => 'memberdetail_professionval1',
                'memberdetail_professionval2' => 'memberdetail_professionval2',
                'memberdetail_professionval3' => 'memberdetail_professionval3',
                'memberdetail_current_city' => 'memberdetail_current_city',
                'memberdetail_current_country' => 'memberdetail_current_country',
                'memberdetail_latitude' => 'memberdetail_latitude',
                'memberdetail_longitude' => 'memberdetail_longitude',
                'memberdetail_fb' => 'memberdetail_fb',
                'memberdetail_ln' => 'memberdetail_ln',
                'memberdetail_tw' => 'memberdetail_tw',
            ];

            foreach ($detailFields as $field => $dbField) {
                if ($request->has($field)) {
                    $detailData[$dbField] = $request->$field;
                }
            }

            // Boolean checkboxes need explicit casting (request->has() would
            // otherwise store the raw string/truthy value).
            if ($request->has('memberdetail_ms_completed')) {
                $detailData['memberdetail_ms_completed'] = $request->boolean('memberdetail_ms_completed');
            }
            if ($request->has('memberdetail_phd_completed')) {
                $detailData['memberdetail_phd_completed'] = $request->boolean('memberdetail_phd_completed');
            }

            if (!empty($detailData)) {
                $member->detail()->updateOrCreate(
                    ['member_id' => $member->member_id],
                    $detailData
                );
            }

            // Update membership status if provided
            if ($request->has('member_membershipstatus')) {
                MembershipStatus::updateOrCreate(
                    ['member_id' => $member->member_id],
                    [
                        'membershipstatus_status' => $request->member_membershipstatus,
                        'membershipstatus_renewaldate' => $request->member_membershipstatus == 1 ? now() : null,
                        'membershipstatus_expiredate' => $request->member_expiredate ?? null,
                    ]
                );
            }

            // Log update
            MemberLog::create([
                'member_id' => $member->member_id,
                'memberlog_accesskey' => $member->member_accesskey,
                'memberlog_date' => now()->format('Y-m-d'),
                'memberlog_action' => MemberLog::ACTION_REGISTER,
                'memberlog_ip' => $request->ip(),
                'memberlog_location' => $request->userAgent(),
                'memberlog_actionnote' => 'Member updated by admin',
            ]);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Member updated successfully',
                'data' => $this->formatMemberData($member->fresh(), true),
            ]);

        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'success' => false,
                'message' => 'Failed to update member: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Approve member
     * POST /api/admin/members/{id}/approve
     */
    public function approve($id, Request $request)
    {
        $member = Member::find($id);

        if (!$member) {
            return response()->json([
                'success' => false,
                'message' => 'Member not found'
            ], 404);
        }

        try {
            DB::beginTransaction();

            $member->update([
                'member_approved' => 1,
            ]);

            MemberLog::create([
                'member_id' => $member->member_id,
                'memberlog_accesskey' => $member->member_accesskey,
                'memberlog_date' => now()->format('Y-m-d'),
                'memberlog_action' => MemberLog::ACTION_REGISTER,
                'memberlog_ip' => $request->ip(),
                'memberlog_location' => $request->userAgent(),
                'memberlog_actionnote' => 'Member approved by admin',
            ]);

            // In-app notification for the member (reusable notification system)
            (new NotificationService())->notifyMember(
                memberId: $member->member_id,
                type: Notification::TYPE_MEMBER_APPROVED,
                title: 'Membership Approved',
                message: 'Congratulations! Your account has been approved. You may now login.',
                referenceType: 'member',
                referenceId: $member->member_id,
                createdBy: optional($request->user())->id,
            );

            // Email is only sent once the approval has actually committed.
            DB::afterCommit(function () use ($member) {
                $loginUrl = rtrim(config('app.frontend_url', config('app.url')), '/') . '/member/login';

                Mail::to($member->member_email)->queue(
                    new MemberApprovedMail($member->member_name, $loginUrl)
                );
            });

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Member approved successfully',
                'data' => $this->formatMemberData($member),
            ]);
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'success' => false,
                'message' => 'Failed to approve member: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Block member
     * POST /api/admin/members/{id}/block
     */
    public function block($id, Request $request)
    {
        $member = Member::find($id);

        if (!$member) {
            return response()->json([
                'success' => false,
                'message' => 'Member not found'
            ], 404);
        }

        try {
            DB::beginTransaction();

            $member->update([
                'member_blocked' => 1,
            ]);

            MemberLog::create([
                'member_id' => $member->member_id,
                'memberlog_accesskey' => $member->member_accesskey,
                'memberlog_date' => now()->format('Y-m-d'),
                'memberlog_action' => MemberLog::ACTION_REGISTER,
                'memberlog_ip' => $request->ip(),
                'memberlog_location' => $request->userAgent(),
                'memberlog_actionnote' => 'Member blocked by admin',
            ]);

            (new NotificationService())->notifyMember(
                memberId: $member->member_id,
                type: Notification::TYPE_MEMBER_BLOCKED,
                title: 'Account Blocked',
                message: 'Your account has been blocked by an administrator.',
                referenceType: 'member',
                referenceId: $member->member_id,
                createdBy: optional($request->user())->id,
            );

            DB::afterCommit(function () use ($member) {
                Mail::to($member->member_email)->queue(
                    new MemberBlockedMail($member->member_name)
                );
            });

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Member blocked successfully',
                'data' => $this->formatMemberData($member),
            ]);
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'success' => false,
                'message' => 'Failed to block member: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Unblock member
     * POST /api/admin/members/{id}/unblock
     */
    public function unblock($id, Request $request)
    {
        $member = Member::find($id);

        if (!$member) {
            return response()->json([
                'success' => false,
                'message' => 'Member not found'
            ], 404);
        }

        $member->update([
            'member_blocked' => 0,
        ]);

        MemberLog::create([
            'member_id' => $member->member_id,
            'memberlog_accesskey' => $member->member_accesskey,
            'memberlog_date' => now()->format('Y-m-d'),
            'memberlog_action' => MemberLog::ACTION_REGISTER,
            'memberlog_ip' => $request->ip(),
            'memberlog_location' => $request->userAgent(),
            'memberlog_actionnote' => 'Member unblocked by admin',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Member unblocked successfully',
            'data' => $this->formatMemberData($member),
        ]);
    }

    /**
     * Delete member
     * DELETE /api/admin/members/{id}
     */
    public function destroy($id, Request $request)
    {
        $member = Member::find($id);

        if (!$member) {
            return response()->json([
                'success' => false,
                'message' => 'Member not found'
            ], 404);
        }

        try {
            DB::beginTransaction();

            // Delete profile photos
            if ($member->member_profilepic) {
                Storage::disk('public')->delete('profile/' . $member->member_profilepic);
            }
            if ($member->member_profilepic_thm) {
                Storage::disk('public')->delete('profile/thumbs/' . $member->member_profilepic_thm);
            }

            // Delete related records
            $member->detail()->delete();
            $member->logs()->delete();
            $member->payments()->delete();
            $member->membershipStatus()->delete();

            // Delete member
            $member->delete();

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Member deleted successfully',
            ]);

        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'success' => false,
                'message' => 'Failed to delete member: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get member statistics
     * GET /api/admin/members/stats
     */
    public function stats()
    {
        $total = Member::count();
        $pending = Member::where('member_approved', 0)->count();
        $approved = Member::where('member_approved', 1)->count();
        $blocked = Member::where('member_blocked', 1)->count();
        $active = Member::where('member_activestatus', 1)->count();
        $inactive = Member::where('member_activestatus', 0)->count();

        $membershipStatus = [
            'new' => Member::where('member_membershipstatus', -1)->count(),
            'expired' => Member::where('member_membershipstatus', 0)->count(),
            'active' => Member::where('member_membershipstatus', 1)->count(),
        ];

        $membershipTypes = [
            'regular' => Member::where('member_type', 99)->count(),
            'lifetime' => Member::where('member_type', 100)->count(),
            'unknown' => Member::where('member_type', 0)->count(),
        ];

        return response()->json([
            'success' => true,
            'data' => [
                'total' => $total,
                'pending_approval' => $pending,
                'approved' => $approved,
                'blocked' => $blocked,
                'active' => $active,
                'inactive' => $inactive,
                'membership_status' => $membershipStatus,
                'membership_types' => $membershipTypes,
            ]
        ]);
    }

    /**
     * Format member data for response
     */
    private function formatMemberData($member, $withDetail = false)
    {
        $data = [
            'id' => $member->member_id,
            'student_id' => $member->member_studentid,
            'name' => $member->member_name,
            'email' => $member->member_email,
            'mobile' => $member->member_mobile,
            'gender' => $member->member_gender,
            'dob' => $member->member_dob?->format('Y-m-d'),
            'degree' => $member->member_degree,
            'batch' => $member->member_batch,
            'blood_group' => $member->member_bloodgroup,
            'profile_pic' => $this->getProfilePhotoUrl($member->member_profilepic),
            'membership_type' => $member->membership_type_label,
            'membership_status' => $member->membership_status_label,
            'membership_status_code' => $member->member_membershipstatus,
            'membership_type_code' => $member->member_type,
            'expiry_date' => $member->member_expiredate?->format('Y-m-d'),
            'is_active' => $member->is_active,
            'is_approved' => (bool) $member->member_approved,
            'is_blocked' => (bool) $member->member_blocked,
            'activestatus' => $member->member_activestatus,
            'registration_date' => $member->member_registrationdate?->format('Y-m-d H:i:s'),
            'last_login' => $member->member_lastlogin,
            'payment_complete' => (bool) $member->member_paymentcomplete,
            'registration_paid' => (bool) $member->member_registrationpaid,
        ];

        if ($withDetail) {
            $data['detail'] = $member->detail ? [
                'father_name' => $member->detail->memberdetail_fathername,
                'mother_name' => $member->detail->memberdetail_mothername,
                'emergency_mobile' => $member->detail->memberdetail_emergencymobile,
                'marital_status' => $member->detail->memberdetail_maritalstatus,
                'highest_degree' => $member->detail->memberdetail_highetsdegree,
                'ms_completed' => (bool) $member->detail->memberdetail_ms_completed,
                'phd_completed' => (bool) $member->detail->memberdetail_phd_completed,
                'profession' => $member->detail->memberdetail_profession,
                'profession_details' => [
                    'detail_1' => $member->detail->memberdetail_professionval1,
                    'detail_2' => $member->detail->memberdetail_professionval2,
                    'detail_3' => $member->detail->memberdetail_professionval3,
                ],
                'current_location' => [
                    'city' => $member->detail->memberdetail_current_city,
                    'country' => $member->detail->memberdetail_current_country,
                    'latitude' => $member->detail->memberdetail_latitude,
                    'longitude' => $member->detail->memberdetail_longitude,
                ],
                'social_links' => [
                    'facebook' => $member->detail->memberdetail_fb,
                    'linkedin' => $member->detail->memberdetail_ln,
                    'twitter' => $member->detail->memberdetail_tw,
                ],
            ] : null;

            $data['membership_status_record'] = $member->membershipStatus;
            $data['recent_payments'] = $member->payments()->orderBy('memberpayment_date', 'desc')->limit(5)->get();
            $data['recent_logs'] = $member->logs()->orderBy('memberlog_date', 'desc')->limit(5)->get();
            $data['publications'] = $member->publications;
        }

        return $data;
    }

    private function getProfilePhotoUrl($filename, $isThumb = false)
    {
        if (!$filename) {
            return null;
        }
        
        $path = $isThumb ? 'profile/thumbs/' . $filename : 'profile/' . $filename;
        
        if (Storage::disk('public')->exists($path)) {
            // ✅ Return full URL instead of relative path
            return asset('storage/' . $path);
        }
        
        return null;
    }

    public function publications(Request $request)
    {
        $query = MemberPublication::with('member')
            ->join('member', 'memberpublication.member_id', '=', 'member.member_id')
            ->select('memberpublication.*', 'member.member_name');

        // ─── Search ────────────────────────────────────────────────────────
        if ($request->has('search') && $request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('member.member_name', 'LIKE', "%{$search}%")
                  ->orWhere('memberpublication.memberpublication_file', 'LIKE', "%{$search}%");
            });
        }

        // ─── Sorting ──────────────────────────────────────────────────────
        $sortField = $request->get('sort', 'memberpublication_id');
        $sortOrder = $request->get('order', 'desc');
        $query->orderBy($sortField, $sortOrder);

        // ─── Pagination ────────────────────────────────────────────────────
        $perPage = $request->get('per_page', 20);
        $publications = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $publications->through(function ($publication) {
                return [
                    'id' => $publication->memberpublication_id,
                    'member_id' => $publication->member_id,
                    'member_name' => $publication->member_name ?? 'Unknown',
                    'file' => $publication->memberpublication_file,
                    'file_url' => $this->getPublicationFileUrl($publication->memberpublication_file),
                    'file_name' => $this->getPublicationFileName($publication->memberpublication_file),
                    'date_added' => $publication->memberpublication_dateadded?->format('Y-m-d'),
                ];
            }),
        ]);
    }

    /**
     * Get publications for a specific member
     * GET /api/admin/members/{id}/publications
     */
    public function memberPublications($id, Request $request)
    {
        $member = Member::find($id);

        if (!$member) {
            return response()->json([
                'success' => false,
                'message' => 'Member not found'
            ], 404);
        }

        $publications = $member->publications()
            ->orderBy('memberpublication_dateadded', 'desc')
            ->get()
            ->map(function ($publication) {
                return [
                    'id' => $publication->memberpublication_id,
                    'file' => $publication->memberpublication_file,
                    'file_url' => $this->getPublicationFileUrl($publication->memberpublication_file),
                    'file_name' => $this->getPublicationFileName($publication->memberpublication_file),
                    'date_added' => $publication->memberpublication_dateadded?->format('Y-m-d'),
                ];
            });

        return response()->json([
            'success' => true,
            'data' => $publications,
        ]);
    }

    /**
     * Delete member publication
     * DELETE /api/admin/members/publications/{id}
     */
    public function deletePublication($id, Request $request)
    {
        $publication = MemberPublication::find($id);

        if (!$publication) {
            return response()->json([
                'success' => false,
                'message' => 'Publication not found'
            ], 404);
        }

        try {
            // Delete file from storage
            if ($publication->memberpublication_file && Storage::disk('public')->exists($publication->memberpublication_file)) {
                Storage::disk('public')->delete($publication->memberpublication_file);
            }

            $publication->delete();

            // Log the action
            $member = Member::find($publication->member_id);
            if ($member) {
                MemberLog::create([
                    'member_id' => $member->member_id,
                    'memberlog_accesskey' => $member->member_accesskey,
                    'memberlog_date' => now()->format('Y-m-d'),
                    'memberlog_action' => MemberLog::ACTION_REGISTER,
                    'memberlog_ip' => $request->ip(),
                    'memberlog_location' => $request->userAgent(),
                    'memberlog_actionnote' => 'Publication deleted by admin',
                ]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Publication deleted successfully',
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete publication: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get publication file URL
     */
    private function getPublicationFileUrl($filePath)
    {
        if (!$filePath) {
            return null;
        }

        // ✅ Check if file exists in storage
        if (Storage::disk('public')->exists($filePath)) {
            return asset('storage/' . $filePath);
        }

        return null;
    }

    /**
     * Get publication file name from path
     */
    private function getPublicationFileName($filePath)
    {
        if (!$filePath) {
            return null;
        }

        return basename($filePath);
    }
}