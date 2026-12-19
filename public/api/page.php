<?php
if (function_exists('ob_gzhandler') && !ini_get('zlib.output_compression')) {
    ob_start('ob_gzhandler');
}

require_once dirname(__DIR__, 2) . '/app/bootstrap/app.php';
header('Content-Type: text/html; charset=utf-8');

// Public portfolio endpoint: no administrator session is required.
$allowedPages = [
    'home',
    'about',
    'skills',
    'projects',
    'journey',
    'contact',
    'ai',
    'cv'
];
$page = $_GET['page'] ?? 'home';

if (!in_array($page, $allowedPages, true)) {
    http_response_code(404);
    exit('<div class="terminal-error">Page not found.</div>');
}

$pageFile = PROJECT_ROOT . '/resources/views/pages/' . $page . '.php';
if (!is_file($pageFile)) {
    http_response_code(404);
    exit('<div class="terminal-error">Page file not found.</div>');
}

require_once PROJECT_ROOT . '/resources/views/pages/_helpers.php';
require $pageFile;
