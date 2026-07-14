<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>KUBAA Payment Report</title>
    <style>
        @page {
            margin: 24px 24px 70px 24px;
        }

        body {
            font-family: 'DejaVu Sans', sans-serif;
            font-size: 10px;
            color: #1a2b22;
        }

        /* ── Header (in normal document flow — renders once, page 1 only) ─ */

        header {
            display: block;
            margin-bottom: 10px;
        }

        .header-table {
            width: 100%;
            border-collapse: collapse;
        }

        .header-table td {
            vertical-align: top;
        }

        /* Left: logo */
        .logo-cell {
            width: 80px;
            padding-top: 2px;
        }

        .logo-cell img {
            width: 70px;
            height: auto;
            max-height: 70px;
        }

        /* Center: org branding */
        .org-cell {
            padding: 0 14px;
        }

        .org-cell .org-name {
            margin: 0;
            font-size: 17px;
            font-weight: bold;
            color: #0f1f17;
            letter-spacing: 0.2px;
        }

        .org-cell .org-fulltitle {
            margin: 2px 0 0;
            font-size: 9.5px;
            color: #475a52;
            line-height: 1.35;
        }

        .org-cell .org-tagline {
            margin: 3px 0 0;
            font-size: 8.5px;
            font-style: italic;
            color: #b45f06;
        }

        .org-cell .org-contact {
            margin: 5px 0 0;
            font-size: 8px;
            color: #7a8a82;
            line-height: 1.5;
        }

        /* Right: report metadata */
        .meta-cell {
            width: 190px;
            text-align: right;
            font-size: 8.5px;
            color: #475a52;
        }

        .meta-cell .report-title {
            margin: 0 0 4px;
            font-size: 12px;
            font-weight: bold;
            color: #0f1f17;
        }

        .meta-cell .meta-row {
            margin: 1px 0;
        }

        .meta-cell .meta-label {
            color: #9aa8a1;
        }

        .meta-cell .amount {
            font-size: 12px;
            font-weight: 700;
            color: #b45f06;
        }

        .header-divider {
            margin-top: 10px;
            border-top: 2px solid #b45f06;
        }

        /* ── Report information bar ─────────────────────────────────────── */

        .report-info {
            margin-top: 8px;
            width: 100%;
            border-collapse: collapse;
            background: #f6f3ee;
            border: 1px solid #e8edf0;
            border-radius: 4px;
        }

        .report-info td {
            padding: 5px 10px;
            font-size: 8.5px;
            color: #475a52;
            vertical-align: top;
        }

        .report-info .ri-label {
            color: #9aa8a1;
            text-transform: uppercase;
            font-size: 7.5px;
            letter-spacing: 0.3px;
        }

        .report-info .ri-value {
            color: #0f1f17;
            font-size: 9px;
            margin-top: 1px;
        }

        /* ── Footer (fixed, repeats on every page) ──────────────────────── */

        footer {
            position: fixed;
            bottom: -55px;
            left: 0;
            right: 0;
            font-size: 8.5px;
            color: #7a8a82;
        }

        .footer-divider {
            border-top: 1px solid #e8edf0;
            margin-bottom: 5px;
        }

        footer .page-num:after {
            content: "Page " counter(page) " of " counter(pages);
        }

        /* ── Payment table (unchanged data/logic, refreshed styling) ──────── */

        table.payments {
            width: 100%;
            border-collapse: collapse;
            margin-top: 4px;
        }

        table.payments thead th {
            background: #b45f06;
            color: #fff;
            font-size: 9px;
            text-transform: uppercase;
            padding: 6px 5px;
            text-align: left;
            border: 1px solid #8e4a05;
        }

        table.payments tbody td {
            padding: 5px;
            border: 1px solid #e8edf0;
            font-size: 9px;
        }

        /*
         * ── REMOVED: tbody tr:nth-child(even) ────────────────────────────
         *
         * dompdf resolves :nth-child() by scanning all siblings for every
         * single cell it styles. On a 100-row × 9-column table that triggers
         * 900 CSS cascade passes each walking up to 100 siblings — O(n²)
         * memory growth. This was the second contributor to the OOM crash
         * (after the 128 MB PHP base limit).
         *
         * Row striping is now applied via a pre-computed `row_bg` value set
         * in the controller's foreach loop and emitted as an inline style on
         * each <tr>. Zero extra CSS overhead, identical visual result.
         */

        table.payments tfoot td {
            padding: 6px 5px;
            border: 1px solid #e8edf0;
            font-weight: 700;
            background: #f6f3ee;
        }

        .col-serial { width: 4%;  text-align: center; }
        .col-id     { width: 7%;  }
        .col-name   { width: 17%; }
        .col-sid    { width: 11%; }
        .col-amount { width: 11%; text-align: right; }
        .col-type   { width: 11%; }
        .col-method { width: 11%; }
        .col-status { width: 12%; }
        .col-date   { width: 10%; }
    </style>
</head>
<body>

    <header>
        <table class="header-table">
            <tr>
                <td class="logo-cell">
                    @if($logoPath)
                        <img src="{{ $logoPath }}">
                    @endif
                </td>
                <td class="org-cell">
                    <p class="org-name">{{ $orgInfo['name'] ?? 'KUBAA' }}</p>
                    @if(!empty($orgInfo['full_title']))
                        <p class="org-fulltitle">{{ $orgInfo['full_title'] }}</p>
                    @endif
                    @if(!empty($orgInfo['tagline']))
                        <p class="org-tagline">{{ $orgInfo['tagline'] }}</p>
                    @endif
                    @if(!empty($orgInfo['address']) || !empty($orgInfo['website']) || !empty($orgInfo['email']) || !empty($orgInfo['phone']))
                        <p class="org-contact">
                            @if(!empty($orgInfo['address']))
                                {{ $orgInfo['address'] }}<br>
                            @endif
                            @if(!empty($orgInfo['website']))
                                {{ $orgInfo['website'] }}
                            @endif
                            @if(!empty($orgInfo['website']) && (!empty($orgInfo['email']) || !empty($orgInfo['phone'])))
                                &nbsp;&nbsp;|&nbsp;&nbsp;
                            @endif
                            @if(!empty($orgInfo['email']))
                                {{ $orgInfo['email'] }}
                            @endif
                            @if(!empty($orgInfo['email']) && !empty($orgInfo['phone']))
                                &nbsp;&nbsp;|&nbsp;&nbsp;
                            @endif
                            @if(!empty($orgInfo['phone']))
                                {{ $orgInfo['phone'] }}
                            @endif
                        </p>
                    @endif
                </td>
                <td class="meta-cell">
                    <p class="report-title">{{ $reportTitle ?? 'Payment Report' }}</p>
                    <p class="meta-row"><span class="meta-label">Generated:</span> {{ $generatedAt }}</p>
                    <p class="meta-row"><span class="meta-label">Total Payments:</span> {{ $total }}</p>
                    <p class="meta-row"><span class="meta-label">Total Amount:</span> <span class="amount">BDT {{ $totalAmount }}</span></p>
                    @if(!empty($exportedBy))
                        <p class="meta-row"><span class="meta-label">Exported By:</span> {{ $exportedBy }}</p>
                    @endif
                </td>
            </tr>
        </table>

        <div class="header-divider"></div>

        <table class="report-info">
            <tr>
                <td style="width: 18%;">
                    <div class="ri-label">Report Name</div>
                    <div class="ri-value">{{ $reportTitle ?? 'Payment Report' }}</div>
                </td>
                <td style="width: 16%;">
                    <div class="ri-label">Export Date</div>
                    <div class="ri-value">{{ $generatedAt }}</div>
                </td>
                <td style="width: 12%;">
                    <div class="ri-label">Total Records</div>
                    <div class="ri-value">{{ $total }}</div>
                </td>
                <td style="width: 16%;">
                    <div class="ri-label">Sorting</div>
                    <div class="ri-value">{{ $sortLabel ?? 'Payment ID' }}</div>
                </td>
                <td>
                    <div class="ri-label">Applied Filters</div>
                    <div class="ri-value">
                        @if(count($filterSummary))
                            {{ implode(' | ', $filterSummary) }}
                        @else
                            All Payments
                        @endif
                    </div>
                </td>
            </tr>
        </table>
    </header>

    <footer>
        <div class="footer-divider"></div>
        <table style="width: 100%;">
            <tr>
                <td style="text-align: left;">
                    {{ $orgInfo['name'] ?? 'KUBAA' }} Admin &mdash; {{ $reportTitle ?? 'Payment Report Export' }}
                </td>
                <td style="text-align: center; color: #9aa8a1;">
                    Exported {{ $generatedAt }}
                </td>
                <td style="text-align: right;" class="page-num"></td>
            </tr>
        </table>
    </footer>

    <main>
        <table class="payments">
            <thead>
                <tr>
                    <th class="col-serial">#</th>
                    <th class="col-id">Pay ID</th>
                    <th class="col-name">Member</th>
                    <th class="col-sid">Student ID</th>
                    <th class="col-amount">Amount</th>
                    <th class="col-type">Type</th>
                    <th class="col-method">Method</th>
                    <th class="col-status">Status</th>
                    <th class="col-date">Date</th>
                </tr>
            </thead>
            <tbody>
                @forelse($payments as $payment)
                    {{-- row_bg is pre-computed in the controller (odd/even index % 2). --}}
                    {{-- Using an inline style instead of :nth-child avoids the O(n²)  --}}
                    {{-- CSS sibling scan that caused the OOM crash in dompdf.         --}}
                    <tr style="background: {{ $payment['row_bg'] }};">
                        <td class="col-serial">{{ $payment['serial'] }}</td>
                        <td class="col-id">#{{ $payment['id'] }}</td>
                        <td class="col-name">{{ $payment['member_name'] }}</td>
                        <td class="col-sid">{{ $payment['student_id'] }}</td>
                        <td class="col-amount">{{ $payment['amount'] }}</td>
                        <td class="col-type">{{ $payment['type'] }}</td>
                        <td class="col-method">{{ $payment['method'] }}</td>
                        <td class="col-status">{{ $payment['status'] }}</td>
                        <td class="col-date">{{ $payment['date'] }}</td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="9" style="text-align: center; padding: 16px;">
                            No payments match the applied filters.
                        </td>
                    </tr>
                @endforelse
            </tbody>
            @if(count($payments))
                <tfoot>
                    <tr>
                        <td colspan="4" style="text-align: right;">Total ({{ $total }} payments):</td>
                        <td class="col-amount">BDT {{ $totalAmount }}</td>
                        <td colspan="4"></td>
                    </tr>
                </tfoot>
            @endif
        </table>
    </main>

</body>
</html>