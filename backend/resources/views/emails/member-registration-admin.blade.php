<!-- resources/views/emails/member-registration-admin.blade.php -->
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>New Member Registration Pending Approval</title>
</head>
<body style="margin:0; padding:0; background:#e8edf0; font-family: Arial, Helvetica, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e8edf0; padding:32px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px; background:#ffffff; border-radius:16px; overflow:hidden; border:1px solid rgba(15,42,30,0.08);">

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
                New Member Registration
              </p>
              <p style="margin:0 0 20px; font-size:14px; color:#475a52; line-height:1.6;">
                A new member has registered and is waiting for admin approval. Details are below.
              </p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f9f7; border-radius:12px; margin:0 0 24px;">
                <tr>
                  <td style="padding:20px 24px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px; color:#0f1f17;">
                      <tr>
                        <td style="padding:6px 0; color:#7a8a82; width:150px;">Member Name</td>
                        <td style="padding:6px 0; font-weight:600;">{{ $member['name'] }}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0; color:#7a8a82;">Student ID</td>
                        <td style="padding:6px 0; font-weight:600;">{{ $member['student_id'] }}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0; color:#7a8a82;">Email</td>
                        <td style="padding:6px 0; font-weight:600;">{{ $member['email'] }}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0; color:#7a8a82;">Batch</td>
                        <td style="padding:6px 0; font-weight:600;">{{ $member['batch'] }}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0; color:#7a8a82;">Degree</td>
                        <td style="padding:6px 0; font-weight:600;">{{ $member['degree'] }}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0; color:#7a8a82;">Registration Date</td>
                        <td style="padding:6px 0; font-weight:600;">{{ $member['registration_date'] }}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 28px;">
                <tr>
                  <td style="background:#b45f06; border-radius:10px;">
                    <a href="{{ $member['approval_url'] }}"
                       style="display:inline-block; padding:13px 32px; font-size:15px; font-weight:600; color:#ffffff; text-decoration:none;">
                      Review Registration
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0; font-size:13px; color:#7a8a82; line-height:1.6;">
                If the button above doesn't work, copy and paste this link into your browser:<br>
                <a href="{{ $member['approval_url'] }}" style="color:#b45f06; word-break:break-all;">{{ $member['approval_url'] }}</a>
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