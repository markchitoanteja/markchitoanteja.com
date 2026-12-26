<?php

$pdo = db();
$projects = $pdo->query(
    'SELECT * FROM projects WHERE is_published = 1 ORDER BY sort_order, id'
)->fetchAll(PDO::FETCH_ASSOC);
$publishedProjectCount = count($projects);

$projectImagesById = [];
$projectImageRows = $pdo->query("
    SELECT project_id, image_path, is_main, sort_order
    FROM project_images
    ORDER BY project_id, is_main DESC, sort_order, id
")->fetchAll(PDO::FETCH_ASSOC);

foreach ($projectImageRows as $projectImageRow) {
    $projectImagesById[(int) $projectImageRow['project_id']][] = $projectImageRow;
}

$placeholderFile = PUBLIC_PATH . DIRECTORY_SEPARATOR
    . str_replace('/', DIRECTORY_SEPARATOR, PROJECT_IMAGE_PLACEHOLDER);
$placeholderImageUrl = rtrim(BASE_URL, '/') . '/' . PROJECT_IMAGE_PLACEHOLDER
    . '?v=' . BUILD_NUMBER;

$githubProfile = 'https://github.com/markchitoanteja';

/*
|--------------------------------------------------------------------------
| VALIDATE EXTERNAL URL
|--------------------------------------------------------------------------
*/

function validExternalUrl(?string $url): bool
{
    $url = trim((string) $url);

    if ($url === '' || !filter_var($url, FILTER_VALIDATE_URL)) {
        return false;
    }

    return in_array(
        strtolower(parse_url($url, PHP_URL_SCHEME) ?? ''),
        ['http', 'https'],
        true
    );
}

/*
|--------------------------------------------------------------------------
| RESOLVE PROJECT IMAGE URL
|--------------------------------------------------------------------------
*/

function projectImageUrl(?string $image): string
{
    $image = trim((string) $image);

    if ($image === '') {
        return '';
    }

    // Allow valid external image URLs.
    if (validExternalUrl($image)) {
        return $image;
    }

    // Only allow images from the portfolio image directory.
    if (
        !preg_match(
            '/^assets\/(?:img|images)\/[a-zA-Z0-9._-]+\.(png|jpe?g|webp|gif|svg)$/i',
            $image
        )
    ) {
        return '';
    }

    $image = preg_replace('#\Aassets/img/#i', 'assets/images/', $image);

    return rtrim(BASE_URL, '/') . '/' . $image;
}

function projectImageLocalFile(?string $image): ?string
{
    $image = trim((string) $image);

    if (
        $image === ''
        || validExternalUrl($image)
        || !preg_match(
            '/^assets\/(?:img|images)\/[a-zA-Z0-9._-]+\.(png|jpe?g|webp|gif|svg)$/i',
            $image
        )
    ) {
        return null;
    }

    $image = preg_replace('#\Aassets/img/#i', 'assets/images/', $image);

    return PUBLIC_PATH . DIRECTORY_SEPARATOR
        . str_replace('/', DIRECTORY_SEPARATOR, $image);
}

?>

<?php
portfolioHeader(
    '03',
    'PROJECT ARCHIVE',
    'APPLICATIONS, SOFTWARE EXPERIMENTS, AND PRACTICAL TECHNOLOGY WORK'
);
?>

<section class="projects-page">

    <div class="projects-intro glass content-card">

        <span class="section-index">REPOSITORY / PUBLIC SHOWCASE</span>

        <h2>Ideas translated into practical work.</h2>

        <p>
            This archive presents selected software projects, experiments,
            and practical technology work documented in the portfolio
            reference. Entries can include personal, academic, collaborative,
            and client-associated work.
        </p>

        <p>
            Each project highlights its objectives, development process, and current progress, from completed applications to ongoing experiments.
        </p>

        <div class="project-archive-meta">

            <span>
                <i class="fa-solid fa-layer-group"></i>
                <?= $publishedProjectCount ?> published entries
            </span>

            <span>
                <i class="fa-solid fa-code-branch"></i>
                Projects, experiments & documented work
            </span>

            <span>
                <i class="fa-solid fa-database"></i>
                Portfolio database
            </span>

        </div>

        <div class="github-showcase">

            <div class="github-showcase-icon">
                <i class="fa-brands fa-github"></i>
            </div>

            <div class="github-showcase-content">

                <span class="section-index">EXPLORE MORE PROJECTS</span>

                <h3>Find more of my work on GitHub.</h3>

                <p>
                    Explore my repositories, source code, development
                    experiments, and other projects beyond this portfolio.
                </p>

                <a class="btn-ghost" href="<?= e($githubProfile) ?>" target="_blank" rel="noopener noreferrer">

                    Visit GitHub Profile
                    <i class="fa-solid fa-arrow-up-right-from-square ms-2"></i>

                </a>

            </div>

            <div class="github-showcase-decoration">
                <i class="fa-solid fa-code-branch"></i>
            </div>

        </div>

    </div>

</section>

<?php
portfolioSectionTitle(
    'REPOSITORY / 01',
    'Selected projects',
    'A closer look at selected applications, their technical scope, and implementation.'
);
?>

<div class="projects-list">

    <?php if (!empty($projects)): ?>

        <?php foreach ($projects as $index => $project): ?>

            <?php

            $projectUrl = trim((string) ($project['project_url'] ?? ''));
            $githubUrl = trim((string) ($project['github_url'] ?? ''));

            $validProjectUrl = validExternalUrl($projectUrl);
            $validGithubUrl = validExternalUrl($githubUrl);

            $galleryRows = $projectImagesById[(int) $project['id']] ?? [];
            $galleryImages = [];
            $imageUrl = '';
            $webpSrcSet = '';
            $imageWidth = null;
            $imageHeight = null;

            foreach ($galleryRows as $galleryIndex => $galleryRow) {
                $storedImagePath = trim((string) $galleryRow['image_path']);
                $resolvedImageUrl = projectImageUrl($storedImagePath);
                $imageFile = projectImageLocalFile($storedImagePath);
                $isFallback = $resolvedImageUrl === ''
                    || $imageFile !== null && !is_file($imageFile);

                if ($isFallback) {
                    $resolvedImageUrl = $placeholderImageUrl;
                    $imageFile = $placeholderFile;
                }

                $cachedImageUrl = $resolvedImageUrl;
                $imageFullUrl = $resolvedImageUrl;
                $imageSrcSet = '';
                $width = null;
                $height = null;

                if ($imageFile !== null && is_file($imageFile)) {
                    if (!$isFallback) {
                        $cachedImageUrl .= '?v=' . BUILD_NUMBER;
                        $imageFullUrl = $cachedImageUrl;

                        $assetPath = substr(
                            str_replace(DIRECTORY_SEPARATOR, '/', $imageFile),
                            strlen(str_replace(DIRECTORY_SEPARATOR, '/', PUBLIC_PATH)) + 1
                        );
                        $webpCandidates = [];

                        foreach ([640, 1400] as $widthCandidate) {
                            $webpPath = preg_replace(
                                '/\.[^.]+$/',
                                '-' . $widthCandidate . '.webp',
                                $assetPath
                            );
                            $webpFile = PUBLIC_PATH . DIRECTORY_SEPARATOR
                                . str_replace('/', DIRECTORY_SEPARATOR, $webpPath);

                            if (!is_file($webpFile)) {
                                continue;
                            }

                            $webpUrl = rtrim(BASE_URL, '/') . '/' . $webpPath
                                . '?v=' . BUILD_NUMBER;
                            $webpCandidates[$widthCandidate] =
                                $webpUrl . ' ' . $widthCandidate . 'w';

                            if ($widthCandidate === 1400) {
                                $imageFullUrl = $webpUrl;
                            }
                        }

                        $imageSrcSet = implode(', ', $webpCandidates);
                    }

                    $dimensions = getimagesize($imageFile);

                    if ($dimensions !== false) {
                        $width = $dimensions[0];
                        $height = $dimensions[1];
                    }
                }

                $galleryImages[] = [
                    'src' => $imageFullUrl,
                    'alt' => $project['title'] . ' project image '
                        . $galleryIndex + 1
                ];

                if ($imageUrl === '' || (int) $galleryRow['is_main'] === 1) {
                    $imageUrl = $cachedImageUrl;
                    $webpSrcSet = $imageSrcSet;
                    $imageWidth = $width;
                    $imageHeight = $height;
                }
            }

            $galleryJson = json_encode(
                $galleryImages,
                JSON_UNESCAPED_SLASHES
                    | JSON_UNESCAPED_UNICODE
                    | JSON_HEX_TAG
                    | JSON_HEX_APOS
                    | JSON_HEX_QUOT
                    | JSON_HEX_AMP
                    | JSON_INVALID_UTF8_SUBSTITUTE
            );

            if ($galleryJson === false) {
                throw new RuntimeException('Unable to encode project image gallery.');
            }

            $highlights = array_values(array_filter(
                array_map('trim', explode('|', (string) ($project['highlights'] ?? '')))
            ));

            $entryNumber = str_pad(
                (string) ($index + 1),
                2,
                '0',
                STR_PAD_LEFT
            );

            ?>

            <article
                class="glass project-detail-card"
                data-project-slug="<?= e((string) ($project['slug'] ?? '')) ?>"
            >

                <!-- PROJECT IMAGE — HOVER FLIP -->

                <div
                    class="project-visual project-flip-container"
                    data-project-title="<?= e($project['title']) ?>"
                    data-project-gallery="<?= e($galleryJson) ?>"
                    tabindex="-1"
                >

                    <div class="project-flip-card">

                        <!-- FRONT: PLACEHOLDER -->

                        <div class="project-flip-front">

                            <div class="project-placeholder">

                                <span class="placeholder-grid"></span>

                                <div class="project-placeholder-content">

                                    <i class="fa-solid fa-image"></i>

                                    <small>
                                        PROJECT PREVIEW / <?= e($entryNumber) ?>
                                    </small>

                                    <span class="project-preview-hint">
                                        <!-- <i class="fa-solid fa-arrow-rotate-right"></i> -->
                                        HOVER TO PREVIEW
                                    </span>

                                </div>

                            </div>

                        </div>

                        <!-- BACK: ACTUAL IMAGE -->

                        <div class="project-flip-back">

                            <?php if ($imageUrl !== ''): ?>

                                <button
                                    type="button"
                                    class="project-gallery-trigger"
                                    aria-haspopup="dialog"
                                    aria-label="Open full-screen project images for <?= e($project['title']) ?>"
                                >
                                    <picture class="project-preview-picture">
                                        <?php if ($webpSrcSet !== ''): ?>
                                            <source
                                                type="image/webp"
                                                srcset="<?= e($webpSrcSet) ?>"
                                                sizes="(max-width: 700px) 100vw, 40vw"
                                            >
                                        <?php endif; ?>
                                        <img
                                            src="<?= e($imageUrl) ?>"
                                            alt="<?= e($project['title']) ?> project preview"
                                            class="project-preview-image"
                                            <?= $imageWidth !== null ? 'width="' . e((string) $imageWidth) . '" height="' . e((string) $imageHeight) . '"' : '' ?>
                                            loading="lazy"
                                            decoding="async"
                                            data-fallback-src="<?= e($placeholderImageUrl) ?>"
                                        >
                                    </picture>
                                </button>

                            <?php else: ?>

                                <div class="project-image-unavailable">

                                    <i class="fa-regular fa-image"></i>

                                    <span>IMAGE NOT AVAILABLE</span>

                                </div>

                            <?php endif; ?>

                        </div>

                    </div>

                </div>

                <!-- PROJECT INFORMATION -->

                <div class="project-detail-content">

                    <div class="project-card-topline">

                        <span class="section-index">
                            ENTRY / <?= e($entryNumber) ?>
                        </span>

                        <span class="project-category">
                            <?= e($project['category']) ?>
                        </span>

                    </div>

                    <div class="project-status-label">

                        <span class="project-status-indicator"></span>

                        <?= e($project['status'] ?? 'PORTFOLIO ENTRY') ?>

                    </div>

                    <h3><?= e($project['title']) ?></h3>

                    <p class="project-description">
                        <?= e($project['description']) ?>
                    </p>

                    <!-- TECHNOLOGY STACK -->

                    <div class="project-detail-block">

                        <span class="section-index">TECHNOLOGY STACK</span>

                        <?php portfolioTags($project['technologies']); ?>

                    </div>

                    <!-- PROJECT OVERVIEW -->

                    <div class="project-detail-block">

                        <span class="section-index">PROJECT OVERVIEW</span>

                        <p><?= e($project['description']) ?></p>

                    </div>

                    <!-- PROJECT FEATURES -->

                    <?php if ($highlights): ?>

                        <div class="project-detail-block">

                            <span class="section-index">
                                KEY SCOPE & CAPABILITIES
                            </span>

                            <ul class="project-feature-list">

                                <?php foreach ($highlights as $feature): ?>

                                    <li>
                                        <i class="fa-solid fa-check"></i>
                                        <?= e($feature) ?>
                                    </li>

                                <?php endforeach; ?>

                            </ul>

                        </div>

                    <?php endif; ?>

                    <!-- IMPLEMENTATION CONTEXT -->

                    <div class="project-detail-block">

                        <span class="section-index">
                            IMPLEMENTATION CONTEXT
                        </span>

                        <p><?= e($project['implementation'] ?? $project['technologies']) ?></p>

                    </div>

                    <?php if (!empty($project['contribution'])): ?>

                        <div class="project-detail-block">

                            <span class="section-index">
                                CONTRIBUTION & DISCLOSURE CONTEXT
                            </span>

                            <p><?= e($project['contribution']) ?></p>

                        </div>

                    <?php endif; ?>

                    <!-- PROJECT LINKS -->

                    <div class="project-actions">

                        <?php if ($validProjectUrl): ?>

                            <a class="btn-ghost" href="<?= e($projectUrl) ?>" target="_blank" rel="noopener noreferrer">

                                View Project
                                <i class="fa-solid fa-arrow-up-right-from-square ms-2"></i>

                            </a>

                        <?php endif; ?>

                        <?php if ($validGithubUrl): ?>

                            <a class="btn-ghost" href="<?= e($githubUrl) ?>" target="_blank" rel="noopener noreferrer">

                                <i class="fa-brands fa-github me-2"></i>
                                View Source Code

                            </a>

                        <?php endif; ?>

                        <?php if (!$validProjectUrl && !$validGithubUrl): ?>

                            <span class="project-status">

                                <i class="fa-regular fa-folder-open"></i>

                                Showcase entry · links not published

                            </span>

                        <?php endif; ?>

                    </div>

                </div>

            </article>

        <?php endforeach; ?>

    <?php else: ?>

        <div class="glass content-card text-center py-5">

            <i class="fa-solid fa-folder-open fa-2x mb-3"></i>

            <h3>No published projects yet.</h3>

            <p>
                Project entries will appear here once they are published
                through the portfolio management system.
            </p>

        </div>

    <?php endif; ?>

</div>

<?php
portfolioSectionTitle(
    'REPOSITORY / 02',
    'Technical capabilities demonstrated',
    'The areas of development and technical problem solving represented across these projects.'
);
?>

<div class="row g-3">

    <div class="col-md-4">

        <article class="glass content-card project-capability">

            <i class="fa-solid fa-window-maximize"></i>

            <h3>Application Development</h3>

            <p>
                Developing interactive web applications with structured
                interfaces, backend functionality, database integration,
                and reusable components.
            </p>

        </article>

    </div>

    <div class="col-md-4">

        <article class="glass content-card project-capability">

            <i class="fa-solid fa-brain"></i>

            <h3>AI Integration</h3>

            <p>
                Experimenting with local language models, knowledge retrieval,
                and AI-assisted functionality within focused applications.
            </p>

        </article>

    </div>

    <div class="col-md-4">

        <article class="glass content-card project-capability">

            <i class="fa-solid fa-sitemap"></i>

            <h3>Practical IT Systems</h3>

            <p>
                Applying technology to information management, networking,
                connectivity, technical support, and operational requirements.
            </p>

        </article>

    </div>

</div>

<!-- GITHUB BOTTOM CTA -->

<section class="github-bottom-cta">

    <div class="glass content-card">

        <div class="github-bottom-icon">
            <i class="fa-brands fa-github"></i>
        </div>

        <span class="section-index">MORE FROM MY DEVELOPMENT WORK</span>

        <h2>There's more beyond this archive.</h2>

        <p>
            My GitHub profile contains additional repositories, source code,
            experiments, and projects that may not yet be featured here.
            Visit my profile to explore more of my development work.
        </p>

        <a class="btn-ghost" href="<?= e($githubProfile) ?>" target="_blank" rel="noopener noreferrer">

            Explore All Repositories
            <i class="fa-solid fa-arrow-up-right-from-square ms-2"></i>

        </a>

    </div>

</section>