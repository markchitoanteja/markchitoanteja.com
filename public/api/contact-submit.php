<?php

declare(strict_types=1);

/*
|--------------------------------------------------------------------------
| MARKOS — CONTACT FORM SUBMISSION
|--------------------------------------------------------------------------
*/

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-Content-Type-Options: nosniff');

/*
|--------------------------------------------------------------------------
| 1. LOAD APPLICATION CONFIGURATION
|--------------------------------------------------------------------------
*/

require_once dirname(__DIR__, 2) . '/app/bootstrap/app.php';

/*
|--------------------------------------------------------------------------
| 2. JSON RESPONSE
|--------------------------------------------------------------------------
*/

function contactResponse(int $status, array $data): void
{
    http_response_code($status);

    echo json_encode(
        $data,
        JSON_UNESCAPED_UNICODE |
        JSON_INVALID_UTF8_SUBSTITUTE
    );

    exit;
}

/*
|--------------------------------------------------------------------------
| 3. REQUEST METHOD VALIDATION
|--------------------------------------------------------------------------
*/

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');

    contactResponse(405, [
        'success' => false,
        'message' => 'Invalid request method.'
    ]);
}

/*
|--------------------------------------------------------------------------
| 4. HONEYPOT SPAM PROTECTION
|--------------------------------------------------------------------------
*/

if (!empty($_POST['website'])) {
    contactResponse(200, [
        'success' => true,
        'message' => 'Your message has been submitted.'
    ]);
}

/*
|--------------------------------------------------------------------------
| 5. CSRF VALIDATION
|--------------------------------------------------------------------------
*/

$submittedToken = (string) ($_POST['csrf_token'] ?? '');
$sessionToken = (string) ($_SESSION['contact_csrf_token'] ?? '');

if (
    $submittedToken === '' ||
    $sessionToken === '' ||
    !hash_equals($sessionToken, $submittedToken)
) {
    contactResponse(419, [
        'success' => false,
        'message' => 'Your session has expired. Please refresh the page and try again.'
    ]);
}

/*
|--------------------------------------------------------------------------
| 6. INPUT LENGTH HELPER
|--------------------------------------------------------------------------
*/

function contactLength(string $value): int
{
    if (function_exists('mb_strlen')) {
        return mb_strlen($value, 'UTF-8');
    }

    $length = preg_match_all('/./us', $value);

    return $length !== false ? $length : strlen($value);
}

/*
|--------------------------------------------------------------------------
| 7. INPUT SANITIZATION
|--------------------------------------------------------------------------
*/

$name = trim((string) ($_POST['name'] ?? ''));
$email = trim((string) ($_POST['email'] ?? ''));
$subject = trim((string) ($_POST['subject'] ?? ''));
$message = trim((string) ($_POST['message'] ?? ''));

/*
|--------------------------------------------------------------------------
| 8. FIELD VALIDATION
|--------------------------------------------------------------------------
*/

// Name
if (
    $name === '' ||
    preg_match('/[\r\n\0]/', $name) ||
    contactLength($name) > 100
) {
    contactResponse(422, [
        'success' => false,
        'message' => 'Please enter a valid name (maximum 100 characters).'
    ]);
}

// Email
if (
    !filter_var($email, FILTER_VALIDATE_EMAIL) ||
    strlen($email) > 254
) {
    contactResponse(422, [
        'success' => false,
        'message' => 'Please enter a valid email address.'
    ]);
}

// Subject
if (
    $subject === '' ||
    contactLength($subject) > 150
) {
    contactResponse(422, [
        'success' => false,
        'message' => 'Please enter a valid subject (maximum 150 characters).'
    ]);
}

// Message
if (
    $message === '' ||
    contactLength($message) > 5000
) {
    contactResponse(422, [
        'success' => false,
        'message' => 'Your message must contain between 1 and 5,000 characters.'
    ]);
}

/*
|--------------------------------------------------------------------------
| 9. DATABASE OPERATIONS
|--------------------------------------------------------------------------
*/

try {

    // Connect to SQLite.
    $pdo = db();

    if (!$pdo instanceof PDO) {
        throw new RuntimeException(
            'Database connection did not return a PDO instance.'
        );
    }

    // Ensure the contact table exists.
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS contact_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            subject TEXT NOT NULL,
            message TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'unread',
            ip_address TEXT DEFAULT NULL,
            user_agent TEXT DEFAULT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    ");

    // Each accepted message sends an email, so limit it per IP address.
    if (!markosRateLimitHit($pdo, 'contact', 5, 3600)) {
        contactResponse(429, [
            'success' => false,
            'message' => 'You have sent several messages already. Please try again in an hour.'
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 10. SAVE CONTACT MESSAGE
    |--------------------------------------------------------------------------
    */

    $statement = $pdo->prepare("
        INSERT INTO contact_messages (
            name,
            email,
            subject,
            message,
            ip_address,
            user_agent
        )
        VALUES (
            :name,
            :email,
            :subject,
            :message,
            :ip_address,
            :user_agent
        )
    ");

    $statement->execute([
        ':name' => $name,
        ':email' => $email,
        ':subject' => $subject,
        ':message' => $message,
        ':ip_address' => $_SERVER['REMOTE_ADDR'] ?? null,
        ':user_agent' => substr(
            (string) ($_SERVER['HTTP_USER_AGENT'] ?? ''),
            0,
            1000
        )
    ]);

    $messageId = (int) $pdo->lastInsertId();

    /*
    |--------------------------------------------------------------------------
    | 11. REGENERATE CSRF TOKEN
    |--------------------------------------------------------------------------
    */

    $_SESSION['contact_csrf_token'] = bin2hex(
        random_bytes(32)
    );

    /*
    |--------------------------------------------------------------------------
    | 12. SEND VISITOR CONFIRMATION
    |--------------------------------------------------------------------------
    */

    $confirmationEmailSent = false;

    try {
        require_once APP_ROOT . '/services/contact-confirmation-mailer.php';

        $mailer = new \App\Services\ContactConfirmationMailer();
        $mailer->send($email, $name);
        $confirmationEmailSent = true;
    } catch (Throwable $mailException) {
        $cause = $mailException->getPrevious();
        $failureType = $cause instanceof Throwable
            ? get_class($cause)
            : get_class($mailException);
        $failureDetails = str_starts_with(
            $mailException->getMessage(),
            'SMTP configuration is missing or invalid for: '
        )
            ? $mailException->getMessage()
            : $failureType;

        error_log(sprintf(
            '[MARKOS CONTACT FORM] Confirmation email delivery failed for saved message %d (%s).',
            $messageId,
            $failureDetails
        ));
    }

    /*
    |--------------------------------------------------------------------------
    | 13. SUCCESS RESPONSE
    |--------------------------------------------------------------------------
    */

    contactResponse(200, [
        'success' => true,
        'message' => $confirmationEmailSent
            ? 'Your message has been successfully submitted. Thank you for reaching out!'
            : 'Your message has been received. I could not deliver the confirmation email, but I will still review your message and get back to you.',
        'confirmation_email_sent' => $confirmationEmailSent,
        'csrf_token' => $_SESSION['contact_csrf_token']
    ]);

} catch (Throwable $exception) {

    /*
    |--------------------------------------------------------------------------
    | 13. ERROR LOGGING
    |--------------------------------------------------------------------------
    */

    error_log(
        '[MARKOS CONTACT FORM ERROR] ' .
        get_class($exception) .
        ': ' .
        $exception->getMessage() .
        ' | File: ' .
        $exception->getFile() .
        ' | Line: ' .
        $exception->getLine()
    );

    contactResponse(500, [
        'success' => false,
        'message' => 'Unable to submit your message right now. Please try again later.'
    ]);
}
