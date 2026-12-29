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
$assetVersions = publicAssetVersionMap();
$assetVersionsJson = json_encode(
    $assetVersions,
    JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR
);
$audioVersion = (string) BUILD_NUMBER;
$deploymentBuilderAvailable = in_array(
    $_SERVER['REMOTE_ADDR'] ?? '',
    ['127.0.0.1', '::1'],
    true
);

// This is a test Comment

$description = $siteName . ' — Full-Stack Web Developer specializing in PHP, Python, database systems, AI integration, networking and IT solutions.';
$previewImage = ASSETS_URL . 'images/markos-preview.jpg?v=' . BUILD_NUMBER;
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
            stylesheetPreload.href = "<?= e($baseUrl) ?>assets/css/style-bundle.php?v=<?= e($assetVersions['assets/css/style.css']) ?>&b=<?= e((string) BUILD_NUMBER) ?>";
            document.head.appendChild(stylesheetPreload);
        }
    </script>

    <!-- Primary SEO -->
    <meta name="description" content="<?= e($description) ?>">
    <meta name="author" content="<?= e($siteName) ?>">
    <meta name="robots" content="index, follow">

    <title><?= e($siteName) ?> | Full-Stack Web Developer | PHP &amp; Python</title>

    <!-- Canonical URL -->
    <link rel="canonical" href="<?= e($pageUrl) ?>">

    <!-- Open Graph / Facebook / Messenger -->
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="<?= e($siteName) ?>">
    <meta property="og:title" content="<?= e($siteName) ?> | Full-Stack Web Developer | PHP &amp; Python">
    <meta property="og:description" content="<?= e($description) ?>">
    <meta property="og:url" content="<?= e($pageUrl) ?>">
    <meta property="og:image" content="<?= e($previewImage) ?>">
    <meta property="og:image:secure_url" content="<?= e($previewImage) ?>">
    <meta property="og:image:type" content="image/jpeg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="<?= e($siteName) ?> — Full-Stack Web Developer and IT Solutions Provider">
    <meta property="og:locale" content="en_PH">

    <!-- Twitter / X Card -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="<?= e($siteName) ?> | Full-Stack Web Developer | PHP &amp; Python">
    <meta name="twitter:description" content="<?= e($description) ?>">
    <meta name="twitter:image" content="<?= e($previewImage) ?>">
    <meta name="twitter:image:alt" content="<?= e($siteName) ?> portfolio preview">

    <!-- Favicon -->
    <link rel="shortcut icon" href="<?= e($baseUrl) ?>favicon.ico?v=<?= e((string) BUILD_NUMBER) ?>" type="image/x-icon">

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

    <div
        id="root"
        data-app-version="<?= e(APP_VERSION) ?>"
        data-build-number="<?= e((string) BUILD_NUMBER) ?>"
        data-build-id="<?= e(BUILD_ID) ?>"
        data-deployment-builder-url="<?= e(rtrim(BASE_URL, '/') . '/deployment-builder') ?>"
        data-deployment-builder-available="<?= $deploymentBuilderAvailable ? 'true' : 'false' ?>"
        data-asset-versions="<?= e($assetVersionsJson) ?>"
        data-audio-version="<?= e($audioVersion) ?>"
    ></div>

    <script src="<?= e($baseUrl) ?>assets/js/markos-branding.js?v=<?= e($assetVersions['assets/js/markos-branding.js']) ?>&amp;b=<?= e((string) BUILD_NUMBER) ?>" defer></script>
    <script src="<?= e($baseUrl) ?>assets/js/serve.php?path=assets%2Fjs%2Floader.js&amp;v=<?= e($assetVersions['assets/js/loader.js']) ?>&amp;b=<?= e((string) BUILD_NUMBER) ?>" fetchpriority="high" defer></script>
</body>

</html>