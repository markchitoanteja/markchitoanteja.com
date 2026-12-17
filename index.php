<?php
require __DIR__ . '/config.php';

header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

$siteName = setting('name');
$siteRole = setting('role');
$baseUrl = rtrim(BASE_URL, '/') . '/';
?>
<!DOCTYPE html>
<html lang="en">


<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#030712">

    <?php
    $description = $siteName . ' — IT Professional and Web Developer specializing in web development, software engineering, and IT solutions.';
    $previewImage = $baseUrl . 'assets/img/markos-preview.jpg';
    $pageUrl = $baseUrl;
    ?>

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
    <link rel="shortcut icon" href="<?= e($baseUrl) ?>favicon.ico" type="image/x-icon">

    <!-- Stylesheets -->
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
</head>


<body class="terminal-site os-locked">
    <div id="root" data-app-version="<?= e(APP_VERSION) ?>"></div>

    <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/dompurify/dist/purify.min.js"></script>
    <script src="<?= e($baseUrl) ?>system/loader.js<?= APP_VERSION !== '' ? '?v=' . rawurlencode(APP_VERSION) : '' ?>"></script>
</body>

</html>