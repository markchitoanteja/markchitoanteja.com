<?php
declare(strict_types=1);

$entryPath = __DIR__ . '/style.css';
$entryCss = file_get_contents($entryPath);

if ($entryCss === false) {
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    error_log('Unable to read the main stylesheet entry point.');
    exit('Stylesheet unavailable.');
}

$lastModified = filemtime($entryPath) ?: time();
$bundleError = false;
$bundle = preg_replace_callback(
    '~@import\s+url\(\s*["\']?\.\/modules\/([a-z0-9-]+\.css)["\']?\s*\)\s*;~i',
    function (array $match) use (&$lastModified, &$bundleError): string {
        $modulePath = __DIR__ . '/modules/' . $match[1];

        if (!is_file($modulePath) || !is_readable($modulePath)) {
            $bundleError = true;
            error_log('Stylesheet module is unavailable: ' . $match[1]);
            return '';
        }

        $moduleCss = file_get_contents($modulePath);

        if ($moduleCss === false) {
            $bundleError = true;
            error_log('Unable to read stylesheet module: ' . $match[1]);
            return '';
        }

        $moduleModified = filemtime($modulePath);
        if ($moduleModified !== false) {
            $lastModified = max($lastModified, $moduleModified);
        }

        return $moduleCss;
    },
    $entryCss
);

if ($bundle === null || $bundleError) {
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Stylesheet unavailable.');
}

$etag = '"' . hash('sha256', $bundle) . '"';
$versioned = isset($_GET['v']) && $_GET['v'] !== '';

header('Content-Type: text/css; charset=utf-8');
header('Last-Modified: ' . gmdate('D, d M Y H:i:s', $lastModified) . ' GMT');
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

echo $bundle;
