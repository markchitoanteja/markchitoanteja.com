<?php
$escapedRecipientName = htmlspecialchars(
    $recipientName,
    ENT_QUOTES | ENT_SUBSTITUTE,
    'UTF-8'
);
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="dark">
    <title>Thank you for reaching out</title>
    <style>
        @media only screen and (max-width: 600px) {
            .email-shell { padding: 18px 10px !important; }
            .email-card { padding: 28px 22px !important; }
            .email-heading { font-size: 25px !important; }
        }
    </style>
</head>
<body style="margin:0;padding:0;background:#030712;color:#e2e8f0;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#030712;">
        <tr>
            <td class="email-shell" align="center" style="padding:42px 18px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px;border:1px solid #16334a;border-radius:16px;background:#08111f;">
                    <tr>
                        <td style="height:4px;background:#38bdf8;border-radius:16px 16px 0 0;font-size:0;line-height:0;">&nbsp;</td>
                    </tr>
                    <tr>
                        <td class="email-card" style="padding:40px 42px;">
                            <p style="margin:0 0 12px;color:#38bdf8;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;">
                                MARK CHITO ANTEJA &nbsp; / &nbsp; MESSAGE RECEIVED
                            </p>
                            <h1 class="email-heading" style="margin:0 0 26px;color:#f8fafc;font-size:30px;line-height:1.25;">
                                Thank you for reaching out.
                            </h1>
                            <p style="margin:0 0 18px;color:#e2e8f0;font-size:16px;line-height:1.7;">
                                Hello <?= $escapedRecipientName ?>,
                            </p>
                            <p style="margin:0 0 16px;color:#cbd5e1;font-size:15px;line-height:1.8;">
                                Thank you for taking the time to contact me. I have received your message and appreciate your interest in connecting.
                            </p>
                            <p style="margin:0 0 22px;color:#cbd5e1;font-size:15px;line-height:1.8;">
                                I’ll review your inquiry and get back to you as soon as I can. In the meantime, you’re welcome to explore my projects and professional work.
                            </p>
                            <p style="margin:0 0 30px;">
                                <a href="https://markchitoanteja.com" style="display:inline-block;padding:12px 18px;border:1px solid #1d82b5;border-radius:8px;background:#0b2940;color:#7dd3fc;font-size:14px;font-weight:bold;text-decoration:none;">
                                    Explore my portfolio
                                </a>
                            </p>
                            <p style="margin:0;color:#cbd5e1;font-size:15px;line-height:1.8;">
                                Best regards,<br>
                                <strong style="color:#f8fafc;">Mark Chito Anteja</strong><br>
                                <span style="color:#94a3b8;">Full-Stack Web Developer | PHP &amp; Python | IT &amp; Network Solutions</span>
                            </p>
                            <p style="margin:22px 0 0;padding-top:18px;border-top:1px solid #1e293b;color:#94a3b8;font-size:13px;line-height:1.7;">
                                <a href="mailto:support@markchitoanteja.com" style="color:#7dd3fc;text-decoration:none;">support@markchitoanteja.com</a>
                            </p>
                        </td>
                    </tr>
                </table>
                <p style="margin:18px 0 0;color:#64748b;font-size:11px;line-height:1.6;text-align:center;">
                    This is an automatic confirmation that your message was received.
                </p>
            </td>
        </tr>
    </table>
</body>
</html>
