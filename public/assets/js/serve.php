<?php
declare(strict_types=1);

$scriptPath = (string) ($_GET['path'] ?? '');

if (!preg_match(
    '#\A(?:assets/js/loader\.js|system/loader\.js|assets/js/main\.js|assets/js/modules/[a-z0-9-]+\.js)\z#D',
    $scriptPath
)) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Script not found.');
}

$resolvedScriptPath = $scriptPath === 'system/loader.js'
    ? 'assets/js/loader.js'
    : $scriptPath;
$filePath = dirname(__DIR__, 3) . DIRECTORY_SEPARATOR . 'public' . DIRECTORY_SEPARATOR
    . str_replace('/', DIRECTORY_SEPARATOR, $resolvedScriptPath);

if (!is_file($filePath) || !is_readable($filePath)) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    error_log('Requested application script is unavailable: ' . $scriptPath);
    exit('Script not found.');
}

$script = file_get_contents($filePath);

if ($script === false) {
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    error_log('Unable to read application script: ' . $scriptPath);
    exit('Script unavailable.');
}

$modified = filemtime($filePath) ?: time();
$etag = '"' . hash('sha256', $script) . '"';
$versioned = isset($_GET['v']) && $_GET['v'] !== '';

header('Content-Type: application/javascript; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Last-Modified: ' . gmdate('D, d M Y H:i:s', $modified) . ' GMT');
header('ETag: ' . $etag);
header(
    'Cache-Control: ' . ($versioned
        ? 'public, max-age=31536000, immutable'
        : 'no-cache, must-revalidate')
);

if (trim((string) ($_SERVER['HTTP_IF_NONE_MATCH'] ?? '')) === $etag) {
    http_response_code(304);
    exit;
}

if (function_exists('ob_gzhandler') && !ini_get('zlib.output_compression')) {
    ob_start('ob_gzhandler');
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'HEAD') {
    echo $script;
}
