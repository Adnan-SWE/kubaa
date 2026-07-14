<!-- resources/views/emails/member-registration-member.blade.php -->
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Registration Received</title>
</head>
<body style="margin:0; padding:0; background:#e8edf0; font-family: Arial, Helvetica, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e8edf0; padding:32px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px; background:#ffffff; border-radius:16px; overflow:hidden; border:1px solid rgba(15,42,30,0.08);">

          <!-- Header -->
          <tr>
            <td style="background:#b45f06; padding:28px 32px;">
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
                Thank you for registering, {{ $memberName }}!
              </p>
              <p style="margin:0 0 20px; font-size:14px; color:#475a52; line-height:1.6;">
                We've received your KUBAA membership registration.
              </p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f9f7; border-radius:12px; margin:0 0 24px;">
                <tr>
                  <td style="padding:20px 24px;">
                    <p style="margin:0 0 8px; font-size:14px; color:#0f1f17; line-height:1.6;">
                      <strong>Pending Approval</strong> — Your registration is currently pending administrator approval.
                    </p>
                    <p style="margin:0; font-size:14px; color:#0f1f17; line-height:1.6;">
                      <strong>What's Next</strong> — You'll receive another email as soon as your account has been verified and approved. You will not be able to log in until then.
                    </p>
                  </td>
                </tr>
              </table>

              <p style="margin:0; font-size:13px; color:#7a8a82; line-height:1.6;">
                If you didn't submit this registration, you can safely ignore this email.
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