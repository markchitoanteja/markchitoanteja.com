<?php
declare(strict_types=1);

function markosRunGroqPrebuildTest(array $ai): array
{
    $status = ['authentication' => 'FAILED', 'completion' => 'FAILED'];
    if (empty($ai['api_key']) || empty($ai['endpoint']) || empty($ai['groq_model'])) {
        return $status;
    }
    $payload = json_encode([
        'model' => $ai['groq_model'],
        'messages' => [['role' => 'user', 'content' => 'Respond with exactly: MARKOS GROQ TEST SUCCESS']],
        'temperature' => 0,
    ], JSON_UNESCAPED_SLASHES);
    $ch = curl_init((string) $ai['endpoint']);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $payload,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Authorization: Bearer ' . $ai['api_key']],
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 60,
    ]);
    $response = curl_exec($ch);
    $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $decoded = is_string($response) ? json_decode($response, true) : null;
    $content = $decoded['choices'][0]['message']['content'] ?? null;
    $status['authentication'] = in_array($httpCode, [401, 403], true) ? 'FAILED' : ($httpCode > 0 ? 'PASSED' : 'FAILED');
    $status['completion'] = $httpCode === 200 && is_string($content) && $content !== '' ? 'PASSED' : 'FAILED';
    return $status;
}

function markosRunSmtpPrebuildTest(array $email): array
{
    $status = [
        'connection' => 'FAILED',
        'authentication' => 'FAILED',
        'submission' => 'NOT TESTED',
    ];
    require_once MARKOS_ROOT . 'vendor/autoload.php';
    $mail = new PHPMailer\PHPMailer\PHPMailer(true);
    $mail->isSMTP();
    $mail->Host = (string) $email['smtp_host'];
    $mail->SMTPAuth = true;
    $mail->Username = (string) $email['smtp_username'];
    $mail->Password = (string) $email['password'];
    $mail->Port = (int) $email['smtp_port'];
    $encryption = strtolower((string) $email['smtp_encryption']);
    $mail->SMTPSecure = $encryption === 'tls'
        ? PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS
        : PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS;
    $mail->Timeout = 20;
    $mail->SMTPDebug = 0;
    try {
        if ($mail->smtpConnect()) {
            $status['connection'] = 'PASSED';
            $status['authentication'] = 'PASSED';
            $mail->smtpClose();
        }
    } catch (Throwable $error) {
        return $status;
    }

    return $status;
}
