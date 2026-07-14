<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{{ $event->event_title }}</title>
</head>
<body style="margin:0; padding:0; background:#f3f4f6; font-family: -apple-system, Segoe UI, Roboto, Arial, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6; padding:24px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px; background:#ffffff; border-radius:12px; overflow:hidden; border:1px solid #e5e7eb;">

          {{-- Header --}}
          <tr>
            <td style="background:#0f172a; padding:24px 32px; text-align:center;">
              {{-- Replaced local asset with CDN image --}}
              <img src="https://i.ibb.co/QFnjyN7C/logo.png" alt="KUBAA" height="36" style="display:inline-block;">
            </td>
          </tr>

          {{-- Event image --}}
          @if($event->image_url)
            <tr>
              <td style="padding:0;">
                <img src="{{ $event->image_url }}" alt="{{ $event->event_title }}" width="560" style="display:block; width:100%; max-height:280px; object-fit:cover;">
              </td>
            </tr>
          @endif

          {{-- Body --}}
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 4px; font-size:13px; color:#6b7280; text-transform:uppercase; letter-spacing:.04em;">
                Event Announcement
              </p>
              <h1 style="margin:0 0 12px; font-size:22px; color:#111827;">
                {{ $event->event_title }}
              </h1>

              <p style="margin:0 0 16px; font-size:14px; color:#4b5563;">
                📅 {{ \Carbon\Carbon::parse($event->event_date)->format('d M, Y') }}
                @if($event->event_location)
                  &nbsp;·&nbsp; 📍 {{ $event->event_location }}
                @endif
              </p>

              <p style="margin:0 0 20px; font-size:15px; color:#374151;">
                Dear {{ $recipientName }},
              </p>

              @if($customMessage)
                <p style="margin:0 0 24px; font-size:15px; line-height:1.6; color:#374151; white-space:pre-line;">
                  {{ $customMessage }}
                </p>
              @endif

              @if($event->event_detail)
                <div style="margin:0 0 24px; font-size:14px; line-height:1.6; color:#374151;">
                  {!! $event->event_detail !!}
                </div>
              @endif

              @if($detailsUrl)
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="border-radius:8px; background:#dc2626;">
                      <a href="{{ $detailsUrl }}"
                         style="display:inline-block; padding:12px 28px; font-size:15px; font-weight:600; color:#ffffff; text-decoration:none;">
                        View Event Details
                      </a>
                    </td>
                  </tr>
                </table>
              @endif
            </td>
          </tr>

          {{-- Footer --}}
          <tr>
            <td style="padding:20px 32px; background:#f9fafb; border-top:1px solid #e5e7eb;">
              <p style="margin:0; font-size:12px; color:#9ca3af; text-align:center;">
                &copy; {{ date('Y') }} KUBAA. All rights reserved.<br>
                You are receiving this because you are a registered KUBAA member.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>