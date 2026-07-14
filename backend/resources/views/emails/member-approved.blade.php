<!-- resources/views/emails/member-approved.blade.php -->
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Membership Approved</title>
</head>
<body style="margin:0; padding:0; background:#e8edf0; font-family: Arial, Helvetica, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e8edf0; padding:32px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px; background:#ffffff; border-radius:16px; overflow:hidden; border:1px solid rgba(15,42,30,0.08);">

          <!-- Header -->
          <tr>
            <td style="background:#1f8a4c; padding:28px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="color:#ffffff; font-size:20px; font-weight:700;">KUBAA</td>
                </tr>
                <tr>
                  <td style="color:rgba(255,255,255,0.85); font-size:12px; letter-spacing:0.5px; text-transform:uppercase; padding-top:4px;">
                    Khulna University Biotechnology &amp; Genetic Engineering Alumni Association
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:36px 32px 12px;">
              <p style="margin:0 0 4px; font-size:18px; font-weight:700; color:#0f1f17;">
                Congratulations, {{ $memberName }}!
              </p>
              <p style="margin:0 0 24px; font-size:14px; color:#475a52; line-height:1.6;">
                Your KUBAA membership account has been approved by an administrator. You may now log in and access your member dashboard.
              </p>

              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 28px;">
                <tr>
                  <td style="background:#1f8a4c; border-radius:10px;">
                    <a href="{{ $loginUrl }}"
                       style="display:inline-block; padding:13px 32px; font-size:15px; font-weight:600; color:#ffffff; text-decoration:none;">
                      Log In Now
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0; font-size:13px; color:#7a8a82; line-height:1.6;">
                If the button above doesn't work, copy and paste this link into your browser:<br>
                <a href="{{ $loginUrl }}" style="color:#b45f06; word-break:break-all;">{{ $loginUrl }}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:20px 32px 28px; border-top:1px solid #f0f3f2;">
              <p style="margin:0; font-size:12px; color:#7a8a82;">
                &copy; {{ date('Y') }} KUBAA. This is an automated message, please do not reply.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>