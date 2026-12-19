<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap/app.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-Content-Type-Options: nosniff');

$requestHost = (string) ($_SERVER['HTTP_HOST'] ?? '');
$host = strtolower((string) parse_url('http://' . $requestHost, PHP_URL_HOST));
$remoteAddress = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
$isLoopbackAddress = in_array($remoteAddress, ['127.0.0.1', '::1'], true)
    || str_starts_with($remoteAddress, '127.');
$isLoopbackHost = in_array($host, ['localhost', '127.0.0.1', '::1'], true);
$isAuthorized = $isLoopbackAddress && $isLoopbackHost
    || !empty($_SESSION['admin_id']);

if (!$isAuthorized) {
    http_response_code(404);
    echo json_encode(['error' => 'Not found.']);
    exit;
}

function buildStatusResponse(int $statusCode, array $response): void
{
    http_response_code($statusCode);
    echo json_encode(
        $response,
        JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR
    );
    exit;
}

try {
    $manifest = APP_BUILD_MANIFEST;
    $monitorStatePath = STORAGE_PATH . '/build/monitor-state.json';
    $monitoringStatus = 'STOPPED';

    if (is_file($monitorStatePath) && is_readable($monitorStatePath)) {
        $monitorState = json_decode(
            (string) file_get_contents($monitorStatePath),
            true,
            512,
            JSON_THROW_ON_ERROR
        );

        if (
            is_array($monitorState) &&
            ($monitorState['status'] ?? null) === 'running' &&
            is_string($monitorState['updated_at'] ?? null)
        ) {
            $heartbeatAt = new DateTimeImmutable($monitorState['updated_at']);
            if ($heartbeatAt >= new DateTimeImmutable('-30 seconds')) {
                $monitoringStatus = 'RUNNING';
            }
        }
    }

    $history = $manifest['history'] ?? [];
    if (!is_array($history)) {
        throw new RuntimeException('Build history is invalid.');
    }

    $history = array_values(array_reverse(array_slice($history, -20)));

    buildStatusResponse(200, [
        'application' => $manifest['application'],
        'version' => $manifest['version'],
        'build_number' => $manifest['build'],
        'build_id' => $manifest['build_id'],
        'display_version' => buildVersionLabel(),
        'built_at' => $manifest['built_at'],
        'last_modified_file' => $manifest['last_modified_file'] ?? null,
        'build_reason' => $manifest['build_reason'],
        'total_builds' => $manifest['total_builds'],
        'latest_file_count' => count($manifest['latest_files'] ?? []),
        'latest_files' => $manifest['latest_files'] ?? [],
        'latest_categories' => $manifest['latest_categories'] ?? [],
        'monitoring_status' => $monitoringStatus,
        'history' => $history
    ]);
} catch (Throwable $exception) {
    error_log('[MARKOS BUILD MONITOR] Unable to read build status (' . get_class($exception) . ').');
    buildStatusResponse(500, [
        'error' => 'Build status is temporarily unavailable.'
    ]);
}
