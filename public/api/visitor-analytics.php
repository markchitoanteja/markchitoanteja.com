<?php
declare(strict_types=1);

require_once dirname(__DIR__, 2) . '/app/bootstrap/app.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');

$visitorAnalyticsConsentVersion = 2;

function visitorAnalyticsRespond(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode(
        $data,
        JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE
    );
    exit;
}

function visitorAnalyticsDeviceDetails(): array
{
    $userAgent = $_SERVER['HTTP_USER_AGENT'] ?? '';
    $userAgent = is_string($userAgent) ? substr($userAgent, 0, 1024) : '';

    if ($userAgent === '') {
        $deviceType = 'unknown';
    } elseif (preg_match('/bot|crawler|spider|slurp/i', $userAgent)) {
        $deviceType = 'bot';
    } elseif (preg_match('/iPad|Tablet|Kindle|Silk/i', $userAgent)) {
        $deviceType = 'tablet';
    } elseif (preg_match('/iPhone|iPod|Windows Phone|Mobile/i', $userAgent)) {
        $deviceType = 'mobile';
    } elseif (preg_match('/Android/i', $userAgent)) {
        $deviceType = 'tablet';
    } else {
        $deviceType = 'desktop';
    }

    $browser = 'Unknown';
    $browserPatterns = [
        ['Edge', '/(?:Edg|EdgA|EdgiOS)\/([0-9]+)/i'],
        ['Opera', '/(?:OPR|Opera)\/([0-9]+)/i'],
        ['Samsung Internet', '/SamsungBrowser\/([0-9]+)/i'],
        ['Chrome', '/(?:Chrome|CriOS)\/([0-9]+)/i'],
        ['Firefox', '/(?:Firefox|FxiOS)\/([0-9]+)/i'],
        ['Safari', '/Version\/([0-9]+).*Safari/i'],
        ['Internet Explorer', '/(?:MSIE\s|Trident\/.*?rv:)([0-9]+)/i']
    ];
    foreach ($browserPatterns as [$name, $pattern]) {
        if (preg_match($pattern, $userAgent, $matches)) {
            $browser = $name . ' ' . $matches[1];
            break;
        }
    }

    $operatingSystem = 'Unknown';
    $operatingSystemPatterns = [
        ['Android', '/Android\s+([0-9]+)/i'],
        ['iOS', '/(?:iPhone OS|CPU OS)\s+([0-9]+)/i'],
        ['macOS', '/(?:Mac OS X|macOS)[\/ ]([0-9]+)/i'],
        ['ChromeOS', '/CrOS\s+[^ ]+\s+([0-9]+)/i'],
        ['Windows', '/Windows NT\s+([0-9.]+)/i']
    ];
    foreach ($operatingSystemPatterns as [$name, $pattern]) {
        if (preg_match($pattern, $userAgent, $matches)) {
            $operatingSystem = $name . ' ' . $matches[1];
            break;
        }
    }
    if ($operatingSystem === 'Unknown' && preg_match('/Linux/i', $userAgent)) {
        $operatingSystem = 'Linux';
    }

    return [
        'device_type' => $deviceType,
        'browser' => $browser,
        'operating_system' => $operatingSystem
    ];
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    if (($_GET['action'] ?? '') !== 'consent') {
        visitorAnalyticsRespond(405, [
            'success' => false,
            'message' => 'Unsupported analytics operation.'
        ]);
    }

    $choice = $_SESSION['visitor_analytics_consent'] ?? 'unset';
    if (
        $choice === 'accepted' &&
        (int) ($_SESSION['visitor_analytics_consent_version'] ?? 0)
            !== $visitorAnalyticsConsentVersion
    ) {
        $choice = 'unset';
    }
    visitorAnalyticsRespond(200, [
        'success' => true,
        'choice' => in_array($choice, ['accepted', 'declined'], true)
            ? $choice
            : 'unset'
    ]);
}

if ($method !== 'POST') {
    header('Allow: GET, POST');
    visitorAnalyticsRespond(405, [
        'success' => false,
        'message' => 'Method not allowed.'
    ]);
}

$rawRequest = file_get_contents('php://input');
if ($rawRequest === false || strlen($rawRequest) > 4096) {
    visitorAnalyticsRespond(413, [
        'success' => false,
        'message' => 'Request is too large.'
    ]);
}

try {
    $request = json_decode($rawRequest, true, 16, JSON_THROW_ON_ERROR);
} catch (JsonException $exception) {
    visitorAnalyticsRespond(400, [
        'success' => false,
        'message' => 'Invalid request data.'
    ]);
}

if (!is_array($request) || !is_string($request['action'] ?? null)) {
    visitorAnalyticsRespond(400, [
        'success' => false,
        'message' => 'Invalid request data.'
    ]);
}

if ($request['action'] === 'consent') {
    $choice = $request['choice'] ?? '';
    if (!in_array($choice, ['accepted', 'declined'], true)) {
        visitorAnalyticsRespond(422, [
            'success' => false,
            'message' => 'Choose whether to allow optional analytics.'
        ]);
    }

    $previousChoice = $_SESSION['visitor_analytics_consent'] ?? 'unset';
    $previousVersion = (int) ($_SESSION['visitor_analytics_consent_version'] ?? 0);

    if ($choice === 'declined') {
        $visitorIds = $_SESSION['visitor_analytics_previous_visitor_ids'] ?? [];
        if (!is_array($visitorIds)) {
            $visitorIds = [];
        }
        $visitorIds[] = $_SESSION['visitor_analytics_visitor_id'] ?? '';
        $statement = null;
        foreach (array_unique($visitorIds) as $visitorId) {
            if (
                !is_string($visitorId) ||
                !preg_match('/\A[a-f0-9]{32}\z/', $visitorId)
            ) {
                continue;
            }
            if (!$statement) {
                $statement = db()->prepare(
                    'DELETE FROM visitor_events WHERE visitor_id = ?'
                );
            }
            $statement->execute([$visitorId]);
        }
        unset(
            $_SESSION['visitor_analytics_visitor_id'],
            $_SESSION['visitor_analytics_previous_visitor_ids'],
            $_SESSION['visitor_analytics_daily_limit']
        );
    } elseif (
        $choice === 'accepted' &&
        $previousChoice === 'accepted' &&
        $previousVersion !== $visitorAnalyticsConsentVersion
    ) {
        $previousIds = $_SESSION['visitor_analytics_previous_visitor_ids'] ?? [];
        if (!is_array($previousIds)) {
            $previousIds = [];
        }
        $previousVisitorId = $_SESSION['visitor_analytics_visitor_id'] ?? '';
        if (
            is_string($previousVisitorId) &&
            preg_match('/\A[a-f0-9]{32}\z/', $previousVisitorId)
        ) {
            $previousIds[] = $previousVisitorId;
        }
        $_SESSION['visitor_analytics_previous_visitor_ids'] =
            array_values(array_unique($previousIds));
        $_SESSION['visitor_analytics_visitor_id'] = bin2hex(random_bytes(16));
        unset($_SESSION['visitor_analytics_daily_limit']);
    }

    $_SESSION['visitor_analytics_consent'] = $choice;
    $_SESSION['visitor_analytics_consent_version'] =
        $visitorAnalyticsConsentVersion;
    visitorAnalyticsRespond(200, [
        'success' => true,
        'choice' => $choice
    ]);
}

if ($request['action'] !== 'event') {
    visitorAnalyticsRespond(400, [
        'success' => false,
        'message' => 'Unsupported analytics operation.'
    ]);
}

$unexpectedFields = array_diff(
    array_keys($request),
    ['action', 'event_type', 'page', 'target', 'timezone', 'language']
);
if ($unexpectedFields) {
    visitorAnalyticsRespond(422, [
        'success' => false,
        'message' => 'Unsupported analytics fields.'
    ]);
}

if (
    ($_SESSION['visitor_analytics_consent'] ?? '') !== 'accepted' ||
    (int) ($_SESSION['visitor_analytics_consent_version'] ?? 0)
        !== $visitorAnalyticsConsentVersion
) {
    visitorAnalyticsRespond(403, [
        'success' => false,
        'message' => 'Current analytics consent is required.'
    ]);
}

$eventType = $request['event_type'] ?? '';
$page = $request['page'] ?? '';
$target = $request['target'] ?? '';
$timezone = $request['timezone'] ?? '';
$language = $request['language'] ?? '';
$allowedPages = [
    'home', 'about', 'skills', 'projects', 'journey', 'contact', 'ai', 'cv'
];
$allowedEventsByPage = [
    'page_view' => $allowedPages,
    'navigation' => $allowedPages,
    'project_link' => ['projects'],
    'download' => $allowedPages,
    'contact_open' => ['contact'],
    'contact_submit' => ['contact']
];

if (
    !is_string($eventType) ||
    !isset($allowedEventsByPage[$eventType]) ||
    !is_string($page) ||
    !in_array($page, $allowedEventsByPage[$eventType], true) ||
    !is_string($target) ||
    strlen($target) > 100 ||
    !is_string($timezone) ||
    strlen($timezone) > 64 ||
    !is_string($language) ||
    strlen($language) > 35
) {
    visitorAnalyticsRespond(422, [
        'success' => false,
        'message' => 'Invalid analytics event.'
    ]);
}

if (
    $eventType === 'project_link' &&
    !preg_match('/\A[a-z0-9]+(?:-[a-z0-9]+)*\z/', $target)
) {
    visitorAnalyticsRespond(422, [
        'success' => false,
        'message' => 'Invalid project reference.'
    ]);
}

if (
    $eventType === 'download' &&
    !in_array($target, ['cv', 'file'], true)
) {
    visitorAnalyticsRespond(422, [
        'success' => false,
        'message' => 'Invalid download category.'
    ]);
}

if (
    !in_array($eventType, ['project_link', 'download'], true) &&
    $target !== ''
) {
    visitorAnalyticsRespond(422, [
        'success' => false,
        'message' => 'Unexpected analytics details.'
    ]);
}

$timezoneIds = DateTimeZone::listIdentifiers(DateTimeZone::ALL_WITH_BC);
if ($timezone !== 'UTC' && !in_array($timezone, $timezoneIds, true)) {
    $timezone = '';
}
if (
    $language !== '' &&
    !preg_match('/\A[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8})*\z/', $language)
) {
    $language = '';
}

$dailyLimit = $_SESSION['visitor_analytics_daily_limit'] ?? [];
$today = gmdate('Y-m-d');
if (!is_array($dailyLimit) || ($dailyLimit['day'] ?? '') !== $today) {
    $dailyLimit = ['day' => $today, 'count' => 0];
}
if ((int) ($dailyLimit['count'] ?? 0) >= 500) {
    visitorAnalyticsRespond(429, [
        'success' => false,
        'message' => 'The daily analytics event limit was reached.'
    ]);
}

$visitorId = $_SESSION['visitor_analytics_visitor_id'] ?? '';
if (!is_string($visitorId) || !preg_match('/\A[a-f0-9]{32}\z/', $visitorId)) {
    $visitorId = bin2hex(random_bytes(16));
    $_SESSION['visitor_analytics_visitor_id'] = $visitorId;
}

$ipAddress = $_SERVER['REMOTE_ADDR'] ?? '';
if (
    !is_string($ipAddress) ||
    filter_var($ipAddress, FILTER_VALIDATE_IP) === false
) {
    $ipAddress = null;
}
$deviceDetails = visitorAnalyticsDeviceDetails();
$createdAt = (new DateTimeImmutable(
    'now',
    new DateTimeZone('Asia/Manila')
))->format('Y-m-d H:i:sP');

$pdo = db();
$statement = $pdo->prepare(
    'INSERT INTO visitor_events (' .
    'visitor_id, event_type, page, target, ip_address, device_type, ' .
    'browser, operating_system, timezone, language, created_at' .
    ') VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
);
$statement->execute([
    $visitorId,
    $eventType,
    $page,
    $target,
    $ipAddress,
    $deviceDetails['device_type'],
    $deviceDetails['browser'],
    $deviceDetails['operating_system'],
    $timezone === '' ? null : $timezone,
    $language === '' ? null : $language,
    $createdAt
]);

$dailyLimit['count'] = (int) $dailyLimit['count'] + 1;
$_SESSION['visitor_analytics_daily_limit'] = $dailyLimit;

visitorAnalyticsRespond(202, ['success' => true]);
