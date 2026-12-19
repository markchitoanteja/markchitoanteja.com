<?php
if (function_exists('ob_gzhandler') && !ini_get('zlib.output_compression')) {
    ob_start('ob_gzhandler');
}

require __DIR__ . '/../app/bootstrap/app.php';

header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

$siteName = setting('name');
$siteRole = setting('role');
$baseUrl = rtrim(BASE_URL, '/') . '/';
$assetVersion = implode('-', [
    APP_VERSION,
    (string) filemtime(ASSETS_PATH . '/js/loader.js'),
    (string) filemtime(ASSETS_PATH . '/js/serve.php'),
    (string) filemtime(ASSETS_PATH . '/css/style.css'),
    (string) filemtime(ASSETS_PATH . '/css/style-bundle.php'),
    (string) filemtime(ASSETS_PATH . '/css/modules/base.css'),
    (string) filemtime(ASSETS_PATH . '/css/modules/terminal.css'),
    (string) filemtime(ASSETS_PATH . '/css/modules/workspace-effects.css'),
    (string) filemtime(ASSETS_PATH . '/css/modules/developer-tools.css'),
    (string) filemtime(ASSETS_PATH . '/css/modules/loader-ui.css'),
    (string) filemtime(ASSETS_PATH . '/css/modules/portfolio-pages.css'),
    (string) filemtime(ASSETS_PATH . '/css/modules/contact.css'),
    (string) filemtime(ASSETS_PATH . '/css/modules/ai-chat.css'),
    (string) filemtime(ASSETS_PATH . '/css/modules/device-notice.css'),
    (string) filemtime(ASSETS_PATH . '/css/modules/ai-response.css'),
    (string) filemtime(ASSETS_PATH . '/css/modules/utilities.css'),
    (string) filemtime(ASSETS_PATH . '/css/modules/project-gallery.css'),
    (string) filemtime(ASSETS_PATH . '/js/main.js'),
    (string) filemtime(ASSETS_PATH . '/js/modules/contact.js'),
    (string) filemtime(ASSETS_PATH . '/js/modules/audio.js'),
    (string) filemtime(ASSETS_PATH . '/js/modules/developer-tools.js'),
    (string) filemtime(ASSETS_PATH . '/js/modules/matrix.js'),
    (string) filemtime(ASSETS_PATH . '/js/modules/terminal.js'),
    (string) filemtime(ASSETS_PATH . '/js/modules/ai-chat.js'),
    (string) filemtime(ASSETS_PATH . '/js/modules/project-gallery.js')
]);
$audioVersion = implode('-', array_map('filemtime', [
    ASSETS_PATH . '/audio/access-denied.mp3',
    ASSETS_PATH . '/audio/access-granted.mp3',
    ASSETS_PATH . '/audio/command-execute.mp3',
    ASSETS_PATH . '/audio/flip-card.mp3',
    ASSETS_PATH . '/audio/keyboard.mp3',
    ASSETS_PATH . '/audio/system-boot.mp3',
    ASSETS_PATH . '/audio/ui-click.mp3'
]));

$description = $siteName . ' — IT Professional and Web Developer specializing in web development, software engineering, and IT solutions.';
$previewImage = ASSETS_URL . 'images/markos-preview.jpg?v=' . filemtime(ASSETS_PATH . '/images/markos-preview.jpg');
$pageUrl = $baseUrl;
?>
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#030712">

    <script>
        if (window.matchMedia("(min-width: 992px)").matches) {
            const stylesheetPreload = document.createElement("link");
            stylesheetPreload.rel = "preload";
            stylesheetPreload.as = "style";
            stylesheetPreload.href = "<?= e($baseUrl) ?>assets/css/style.css?v=<?= e(rawurlencode($assetVersion)) ?>";
            document.head.appendChild(stylesheetPreload);
        }
    </script>

    <!-- Primary SEO -->
    <meta name="description" content="<?= e($description) ?>">
    <meta name="author" content="<?= e($siteName) ?>">
    <meta name="robots" content="index, follow">

    <title><?= e($siteName) ?> | IT Professional &amp; Web Developer</title>

    <!-- Canonical URL -->
    <link rel="canonical" href="<?= e($pageUrl) ?>">

    <!-- Open Graph / Facebook / Messenger -->
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="<?= e($siteName) ?>">
    <meta property="og:title" content="<?= e($siteName) ?> | IT Professional &amp; Web Developer">
    <meta property="og:description" content="<?= e($description) ?>">
    <meta property="og:url" content="<?= e($pageUrl) ?>">
    <meta property="og:image" content="<?= e($previewImage) ?>">
    <meta property="og:image:secure_url" content="<?= e($previewImage) ?>">
    <meta property="og:image:type" content="image/jpeg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="<?= e($siteName) ?> — IT Professional and Web Developer">
    <meta property="og:locale" content="en_PH">

    <!-- Twitter / X Card -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="<?= e($siteName) ?> | IT Professional &amp; Web Developer">
    <meta name="twitter:description" content="<?= e($description) ?>">
    <meta name="twitter:image" content="<?= e($previewImage) ?>">
    <meta name="twitter:image:alt" content="<?= e($siteName) ?> portfolio preview">

    <!-- Favicon -->
    <link rel="shortcut icon" href="<?= e($baseUrl) ?>favicon.ico?v=<?= e((string) filemtime(PUBLIC_PATH . '/favicon.ico')) ?>" type="image/x-icon">

    <style>
        html,
        body {
            margin: 0;
            min-height: 100%;
            background: #030712 !important;
        }

        body {
            overflow: hidden;
        }

        #root {
            min-height: 100vh;
        }
    </style>
</head>

<body class="terminal-site os-locked">

    <div id="root" data-app-version="<?= e($assetVersion) ?>" data-audio-version="<?= e($audioVersion) ?>"></div>

    <script src="<?= e($baseUrl) ?>assets/js/serve.php?path=assets%2Fjs%2Floader.js&amp;v=<?= e(rawurlencode($assetVersion)) ?>" fetchpriority="high" defer></script>
</body>

</html>