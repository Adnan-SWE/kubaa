<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>KUBAA Member List</title>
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

        .logo-placeholder {
            width: 70px;
            height: 70px;
            border: 1px solid #e8edf0;
            border-radius: 4px;
            background: #f6f3ee;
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
            width: 175px;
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

        /* ── Member table (unchanged data, refreshed styling) ────────────── */

        table.members {
            width: 100%;
            border-collapse: collapse;
            margin-top: 4px;
        }

        table.members thead th {
            background: #b45f06;
            color: #fff;
            font-size: 9px;
            text-transform: uppercase;
            padding: 6px 5px;
            text-align: left;
            border: 1px solid #8e4a05;
        }

        table.members tbody td {
            padding: 5px;
            border: 1px solid #e8edf0;
            font-size: 9px;
        }

        table.members tbody tr:nth-child(even) {
            background: #fafbfb;
        }

        .col-serial { width: 4%; text-align: center; }
        .col-id { width: 11%; }
        .col-name { width: 18%; }
        .col-type { width: 11%; }
        .col-degree { width: 8%; text-align: center; }
        .col-email { width: 21%; }
        .col-mobile { width: 13%; }
        .col-status { width: 11%; }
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
                    <p class="report-title">{{ $reportTitle ?? 'Member Directory' }}</p>
                    <p class="meta-row"><span class="meta-label">Generated:</span> {{ $generatedAt }}</p>
                    <p class="meta-row"><span class="meta-label">Total Members:</span> {{ $total }}</p>
                    @if(!empty($exportedBy))
                        <p class="meta-row"><span class="meta-label">Exported By:</span> {{ $exportedBy }}</p>
                    @endif
                    @if(!empty($reportVersion))
                        <p class="meta-row"><span class="meta-label">Version:</span> {{ $reportVersion }}</p>
                    @endif
                </td>
            </tr>
        </table>

        <div class="header-divider"></div>

        <table class="report-info">
            <tr>
                <td style="width: 18%;">
                    <div class="ri-label">Report Name</div>
                    <div class="ri-value">{{ $reportTitle ?? 'Member Directory' }}</div>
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
                    <div class="ri-value">{{ $sortLabel ?? 'Member ID' }}</div>
                </td>
                <td>
                    <div class="ri-label">Applied Filters</div>
                    <div class="ri-value">
                        @if(count($filterSummary))
                            {{ implode(' | ', $filterSummary) }}
                        @else
                            All Members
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
                    {{ $orgInfo['name'] ?? 'KUBAA' }} Admin &mdash; {{ $reportTitle ?? 'Member List Export' }}
                </td>
                <td style="text-align: center; color: #9aa8a1;">
                    Exported {{ $generatedAt }}
                </td>
                <td style="text-align: right;" class="page-num"></td>
            </tr>
        </table>
    </footer>

    <main>
        <table class="members">
            <thead>
                <tr>
                    <th class="col-serial">#</th>
                    <th class="col-id">Member ID</th>
                    <th class="col-name">Name</th>
                    <th class="col-type">Member Type</th>
                    <th class="col-degree">Degree</th>
                    <th class="col-email">Email</th>
                    <th class="col-mobile">Phone</th>
                    <th class="col-status">Status</th>
                </tr>
            </thead>
            <tbody>
                @forelse($members as $member)
                    <tr>
                        <td class="col-serial">{{ $member['serial'] }}</td>
                        <td class="col-id">{{ $member['student_id'] }}</td>
                        <td class="col-name">{{ $member['name'] }}</td>
                        <td class="col-type">{{ $member['type'] }}</td>
                        <td class="col-degree">{{ $member['degree'] }}</td>
                        <td class="col-email">{{ $member['email'] }}</td>
                        <td class="col-mobile">{{ $member['mobile'] }}</td>
                        <td class="col-status">{{ $member['status'] }}</td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="8" style="text-align: center; padding: 16px;">
                            No members match the applied filters.
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </main>

</body>
</html>