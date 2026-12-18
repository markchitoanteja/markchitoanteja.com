<?php
require __DIR__ . '/config.php';

header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

$siteName = setting('name');
$siteRole = setting('role');
$baseUrl = rtrim(BASE_URL, '/') . '/';
$assetVersion = implode('-', [
    APP_VERSION,
    (string) filemtime(__DIR__ . '/system/loader.js'),
    (string) filemtime(__DIR__ . '/assets/css/style.css'),
    (string) filemtime(__DIR__ . '/assets/js/main.js')
]);

$description = $siteName . ' — IT Professional and Web Developer specializing in web development, software engineering, and IT solutions.';
$previewImage = $baseUrl . 'assets/img/markos-preview.jpg';
$pageUrl = $baseUrl;
?>
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#030712">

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

    <style>
        /* =========================================================
   PROJECT IMAGE — 3D FLIP EFFECT
========================================================= */

        .project-flip-container {
            perspective: 1200px;
            overflow: hidden;
            cursor: pointer;
        }

        .project-flip-card {
            position: relative;
            width: 100%;
            height: 100%;
            min-height: 280px;
            transform-style: preserve-3d;
            transition: transform 0.85s cubic-bezier(.2, .75, .25, 1);
        }

        /* Flip on hover */

        .project-flip-container:hover .project-flip-card {
            transform: rotateY(180deg);
        }

        /* Both sides */

        .project-flip-front,
        .project-flip-back {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            overflow: hidden;
            border-radius: inherit;
            backface-visibility: hidden;
            -webkit-backface-visibility: hidden;
        }

        /* FRONT SIDE */

        .project-flip-front {
            z-index: 2;
            transform: rotateY(0deg);
        }

        .project-placeholder {
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 100%;
            height: 100%;
            min-height: 280px;
            overflow: hidden;
            background:
                radial-gradient(circle at center,
                    rgba(56, 189, 248, 0.12),
                    transparent 65%),
                #07111f;
        }

        .project-placeholder-content {
            position: relative;
            z-index: 2;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 14px;
            color: #38bdf8;
        }

        .project-placeholder-content>i {
            font-size: 42px;
            opacity: 0.8;
        }

        .project-placeholder-content small {
            font-family: "Courier New", monospace;
            font-size: 10px;
            letter-spacing: 2px;
            color: #94a3b8;
        }

        .project-preview-hint {
            display: flex;
            align-items: center;
            gap: 7px;
            margin-top: 8px;
            font-family: "Courier New", monospace;
            font-size: 9px;
            letter-spacing: 1px;
            color: #38bdf8;
            opacity: 0.7;
            transition: opacity 0.3s ease;
        }

        .project-flip-container:hover .project-preview-hint {
            opacity: 0;
        }

        /* BACK SIDE */

        .project-flip-back {
            transform: rotateY(180deg);
            background: #020617;
        }

        .project-flip-back img {
            display: block;
            width: 100%;
            height: 100%;
            min-height: 280px;
            object-fit: cover;
            transition: transform 0.5s ease;
            cursor: zoom-in;
        }

        .project-flip-container:hover .project-flip-back img {
            transform: scale(1.04);
        }

        /* IMAGE UNAVAILABLE */

        .project-image-unavailable {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 12px;
            width: 100%;
            height: 100%;
            min-height: 280px;
            color: #64748b;
            font-family: "Courier New", monospace;
            font-size: 10px;
            letter-spacing: 1px;
        }

        .project-image-unavailable i {
            font-size: 35px;
        }

        /* KEYBOARD ACCESSIBILITY */

        .project-flip-container:focus-within .project-flip-card {
            transform: rotateY(180deg);
        }

        /* MOBILE */

        @media (max-width: 768px) {

            .project-flip-card,
            .project-placeholder,
            .project-flip-back img,
            .project-image-unavailable {
                min-height: 220px;
            }

        }
    </style>
</head>

<body class="terminal-site os-locked">

    <div id="root" data-app-version="<?= e($assetVersion) ?>"></div>

    <script src="<?= e($baseUrl) ?>system/loader.js?v=<?= e(rawurlencode($assetVersion)) ?>" fetchpriority="high"></script>
</body>

</html>