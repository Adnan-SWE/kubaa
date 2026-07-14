<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>{{ $invoiceNumber }} – KUBAA Invoice</title>
    <style>
        @page {
            margin: 28px 28px 56px 28px;
        }

        body {
            font-family: 'DejaVu Sans', sans-serif;
            font-size: 10px;
            color: #1a2b22;
            margin: 0;
            padding: 0;
        }

        /* ─── Fixed footer ─────────────────────────────────────────────── */
        footer {
            position: fixed;
            bottom: -40px;
            left: 0;
            right: 0;
            font-size: 8px;
            color: #7a8a82;
            border-top: 1px solid #e8edf0;
            padding-top: 5px;
            text-align: center;
        }

        /* ─── Header / Branding ─────────────────────────────────────────── */
        .invoice-header {
            border-bottom: 3px solid #b45f06;
            padding-bottom: 14px;
            margin-bottom: 18px;
        }

        .header-table {
            width: 100%;
            border-collapse: collapse;
        }

        .header-table td {
            vertical-align: middle;
        }

        .logo-cell {
            width: 60px;
        }

        .logo-cell img {
            height: 46px;
        }

        .org-cell {
            padding-left: 12px;
        }

        .org-cell h2 {
            margin: 0 0 2px;
            font-size: 15px;
            font-weight: 700;
            color: #0f1f17;
        }

        .org-cell .org-sub {
            margin: 0;
            font-size: 9px;
            color: #7a8a82;
            line-height: 1.5;
        }

        .invoice-meta-cell {
            text-align: right;
            vertical-align: top;
        }

        .invoice-meta-cell .invoice-title {
            font-size: 26px;
            font-weight: 700;
            color: #b45f06;
            letter-spacing: 2px;
            text-transform: uppercase;
        }

        .invoice-meta-cell .invoice-number {
            font-size: 11px;
            font-weight: 600;
            color: #0f1f17;
            margin-top: 4px;
        }

        .invoice-meta-cell .invoice-date {
            font-size: 8.5px;
            color: #7a8a82;
            margin-top: 2px;
        }

        /* ─── Status pill ───────────────────────────────────────────────── */
        .invoice-status-pill {
            display: inline-block;
            margin-top: 6px;
            padding: 3px 10px;
            border-radius: 100px;
            font-size: 9px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        .status-completed  { background: #d4edda; color: #1f8a4c; }
        .status-pending    { background: #fff3cd; color: #b45f06; }
        .status-failed     { background: #f8d7da; color: #b3261e; }
        .status-cancelled  { background: #e2e3e5; color: #6c757d; }
        .status-processing { background: #cce5ff; color: #1d6fa5; }

        /* ─── Two-column info blocks ────────────────────────────────────── */
        .info-grid {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 18px;
        }

        .info-grid td {
            width: 50%;
            vertical-align: top;
        }

        .info-grid td:first-child {
            padding-right: 8px;
        }

        .info-grid td:last-child {
            padding-left: 8px;
        }

        .info-box {
            background: #f6f3ee;
            border: 1px solid #e4d9cc;
            border-radius: 6px;
            padding: 12px 14px;
        }

        .info-box h4 {
            margin: 0 0 8px;
            font-size: 8.5px;
            text-transform: uppercase;
            letter-spacing: 0.8px;
            color: #b45f06;
            font-weight: 700;
        }

        .info-box table {
            width: 100%;
            border-collapse: collapse;
        }

        .info-box table tr td {
            padding: 2px 0;
            font-size: 9.5px;
            border: none;
            background: transparent;
        }

        .info-box table tr td:first-child {
            color: #7a8a82;
            width: 38%;
            padding-right: 6px;
            white-space: nowrap;
        }

        .info-box table tr td:last-child {
            color: #0f1f17;
            font-weight: 600;
        }

        /* ─── Section title ─────────────────────────────────────────────── */
        .section-title {
            font-size: 9.5px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.7px;
            color: #b45f06;
            border-bottom: 1.5px solid #b45f06;
            padding-bottom: 4px;
            margin-bottom: 10px;
            margin-top: 18px;
        }

        /* ─── Payment details table ─────────────────────────────────────── */
        table.payment-details {
            width: 100%;
            border-collapse: collapse;
        }

        table.payment-details thead th {
            background: #0f1f17;
            color: #fff;
            font-size: 8.5px;
            text-transform: uppercase;
            letter-spacing: 0.4px;
            padding: 7px 10px;
            text-align: left;
        }

        table.payment-details thead th.text-right {
            text-align: right;
        }

        table.payment-details tbody td {
            padding: 9px 10px;
            font-size: 9.5px;
            border-bottom: 1px solid #f0f3f2;
            vertical-align: top;
        }

        table.payment-details tbody tr:nth-child(even) {
            background: #fafbfb;
        }

        table.payment-details .desc-primary {
            font-weight: 600;
            color: #0f1f17;
        }

        table.payment-details .desc-secondary {
            font-size: 8.5px;
            color: #7a8a82;
            margin-top: 2px;
        }

        /* ─── Amount summary block ──────────────────────────────────────── */
        .amount-summary-wrap {
            text-align: right;
            margin-top: 12px;
            margin-bottom: 20px;
        }

        table.amount-summary {
            border-collapse: collapse;
            width: 260px;
            margin-left: auto;
            border: 1px solid #e8edf0;
            border-radius: 6px;
            overflow: hidden;
        }

        table.amount-summary td {
            padding: 6px 12px;
            font-size: 9.5px;
        }

        table.amount-summary tr.row-bill td {
            color: #475a52;
            border-bottom: 1px solid #f0f3f2;
        }

        table.amount-summary tr.row-paid td {
            background: #b45f06;
            color: #fff;
            font-weight: 700;
            font-size: 11px;
        }

        table.amount-summary td.label-col {
            color: inherit;
        }

        table.amount-summary td.amount-col {
            text-align: right;
            font-weight: 600;
        }

        table.amount-summary tr.row-paid td.amount-col {
            font-size: 13px;
        }

        /* ─── Notes / remarks ───────────────────────────────────────────── */
        .notes-box {
            background: #fafbfb;
            border: 1px solid #e8edf0;
            border-left: 3px solid #b45f06;
            border-radius: 4px;
            padding: 10px 14px;
            font-size: 9px;
            color: #475a52;
            margin-bottom: 18px;
            line-height: 1.6;
        }

        .notes-box strong {
            color: #0f1f17;
        }

        /* ─── Thank-you footer note ─────────────────────────────────────── */
        .thank-you {
            text-align: center;
            margin-top: 24px;
            padding-top: 14px;
            border-top: 1px solid #e8edf0;
            color: #7a8a82;
            font-size: 8.5px;
            line-height: 1.7;
        }

        .thank-you .tagline {
            font-size: 10px;
            font-weight: 700;
            color: #0f1f17;
            margin-bottom: 4px;
        }

        /* ─── Watermark for non-completed payments ───────────────────────── */
        .watermark {
            position: fixed;
            top: 38%;
            left: 10%;
            width: 80%;
            text-align: center;
            font-size: 72px;
            font-weight: 700;
            color: rgba(0,0,0,0.04);
            text-transform: uppercase;
            letter-spacing: 20px;
            transform: rotate(-35deg);
            z-index: -1;
        }
    </style>
</head>
<body>

    {{-- Fixed page footer --}}
    <footer>
        {{ $orgInfo['name'] ?? 'KUBAA' }} &mdash; {{ $orgInfo['full_title'] ?? 'Khulna University Biotechnology & Genetic Engineering Alumni Association' }} &nbsp;&bull;&nbsp;
        {{ $invoiceNumber }} &nbsp;&bull;&nbsp;
        Generated: {{ $generatedAt }}
    </footer>

    {{-- Watermark for non-completed invoices --}}
    @if(strtolower($paymentStatus) !== 'completed')
        <div class="watermark">{{ strtoupper($paymentStatus) }}</div>
    @endif

    {{-- ─── Header ──────────────────────────────────────────────────── --}}
    <div class="invoice-header">
        <table class="header-table">
            <tr>
                @if($logoPath)
                    <td class="logo-cell">
                        <img src="{{ $logoPath }}" alt="KUBAA Logo">
                    </td>
                @endif
                <td class="org-cell">
                    <h2>{{ $orgInfo['name'] ?? 'KUBAA' }}</h2>
                    <p class="org-sub">{{ $orgInfo['full_title'] ?? 'Khulna University Biotechnology & Genetic Engineering Alumni Association' }}</p>
                    <p class="org-sub">{{ $orgInfo['address'] ?? 'Khulna University, Khulna-9208, Bangladesh' }}</p>
                </td>
                <td class="invoice-meta-cell">
                    <div class="invoice-title">Invoice</div>
                    <div class="invoice-number">{{ $invoiceNumber }}</div>
                    <div class="invoice-date">Payment Date: {{ $paymentDate }}</div>
                    <div class="invoice-date">Generated: {{ $generatedAt }}</div>
                    @php
                        $statusClass = match(strtolower($paymentStatus)) {
                            'completed'  => 'status-completed',
                            'pending'    => 'status-pending',
                            'failed'     => 'status-failed',
                            'cancelled'  => 'status-cancelled',
                            'processing' => 'status-processing',
                            default      => 'status-pending',
                        };
                    @endphp
                    <div>
                        <span class="invoice-status-pill {{ $statusClass }}">{{ $paymentStatus }}</span>
                    </div>
                </td>
            </tr>
        </table>
    </div>

    {{-- ─── From / Billed To ───────────────────────────────────────── --}}
    <table class="info-grid">
        <tr>
            <td>
                <div class="info-box">
                    <h4>From</h4>
                    <table>
                        <tr>
                            <td>Organization</td>
                            <td>{{ $orgInfo['name'] ?? 'KUBAA' }}</td>
                        </tr>
                        <tr>
                            <td>Address</td>
                            <td>{{ $orgInfo['address'] ?? 'Khulna University, Khulna-9208' }}</td>
                        </tr>
                        <tr>
                            <td>Country</td>
                            <td>Bangladesh</td>
                        </tr>
                    </table>
                </div>
            </td>
            <td>
                <div class="info-box">
                    <h4>Billed To</h4>
                    <table>
                        <tr>
                            <td>Full Name</td>
                            <td>{{ $memberName }}</td>
                        </tr>
                        <tr>
                            <td>Student ID</td>
                            <td>{{ $studentId }}</td>
                        </tr>
                        @if($email !== 'N/A')
                        <tr>
                            <td>Email</td>
                            <td>{{ $email }}</td>
                        </tr>
                        @endif
                        @if($phone !== 'N/A')
                        <tr>
                            <td>Phone</td>
                            <td>{{ $phone }}</td>
                        </tr>
                        @endif
                        @if($batch !== 'N/A')
                        <tr>
                            <td>Batch</td>
                            <td>{{ $batch }}</td>
                        </tr>
                        @endif
                        @if($degree !== 'N/A')
                        <tr>
                            <td>Degree</td>
                            <td>{{ $degree }}</td>
                        </tr>
                        @endif
                    </table>
                </div>
            </td>
        </tr>
    </table>

    {{-- ─── Payment Details Table ──────────────────────────────────── --}}
    <div class="section-title">Payment Details</div>

    <table class="payment-details">
        <thead>
            <tr>
                <th style="width: 30%;">Description</th>
                <th style="width: 22%;">Transaction ID</th>
                <th style="width: 16%;">Method</th>
                <th style="width: 15%;">Membership</th>
                <th style="width: 17%; text-align: right;">Amount (BDT)</th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <td>
                    <div class="desc-primary">{{ $paymentType }} — Membership</div>
                    <div class="desc-secondary">
                        {{ $membershipType }}
                        @if($membershipYear) &nbsp;·&nbsp; Year: {{ $membershipYear }} @endif
                    </div>
                </td>
                <td>{{ $transactionId }}</td>
                <td>{{ $paymentMethod }}</td>
                <td>{{ $membershipType }}</td>
                <td style="text-align: right; font-weight: 700; font-size: 10.5px;">
                    {{ $paidAmount }}
                </td>
            </tr>
        </tbody>
    </table>

    {{-- ─── Amount Summary ─────────────────────────────────────────── --}}
    <div class="amount-summary-wrap">
        <table class="amount-summary">
            <tr class="row-bill">
                <td class="label-col">Billed Amount:</td>
                <td class="amount-col">BDT {{ $billAmount }}</td>
            </tr>
            <tr class="row-paid">
                <td class="label-col">Amount Paid:</td>
                <td class="amount-col">BDT {{ $paidAmount }}</td>
            </tr>
        </table>
    </div>

    {{-- ─── Notes / Remarks ────────────────────────────────────────── --}}
    @if($adminNote || $systemMsg)
        <div class="notes-box">
            @if($adminNote)
                <strong>Note:</strong> {{ $adminNote }}
                @if($systemMsg)<br>@endif
            @endif
            @if($systemMsg)
                <strong>System:</strong> {{ $systemMsg }}
            @endif
        </div>
    @endif

    {{-- ─── Thank-you ──────────────────────────────────────────────── --}}
    <div class="thank-you">
        <div class="tagline">Thank you for your continued support!</div>
        This is a computer-generated invoice and does not require a physical signature.<br>
        For any queries, please contact the KUBAA Administration.
    </div>

</body>
</html>