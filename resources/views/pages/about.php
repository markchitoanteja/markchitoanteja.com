<?php
$educationRecords = db()->query(
    'SELECT * FROM education WHERE is_published = 1 ORDER BY sort_order, id'
)->fetchAll(PDO::FETCH_ASSOC);
$credentials = db()->query(
    'SELECT * FROM credentials WHERE is_published = 1 ORDER BY sort_order, id'
)->fetchAll(PDO::FETCH_ASSOC);

portfolioHeader(
    '01',
    'ABOUT THE DEVELOPER',
    'BACKGROUND, PERSPECTIVE, AND THE PERSON BEHIND THE WORK'
);
?>

<section class="about-page">

    <div class="about-lead-grid">

        <div class="glass content-card about-main-card">

            <span class="section-index">IDENTITY / PROFESSIONAL PROFILE</span>

            <h1><?= e(setting('name')) ?></h1>

            <div class="about-role">
                <?= e(setting('role')) ?>
            </div>

            <p class="about-large-copy">
                <?= e(setting('bio')) ?>
            </p>

            <p>
                I am an IT professional and developer whose documented work
                spans web applications, database systems, practical IT
                operations, and AI application experiments. I focus on useful
                solutions and continuous hands-on learning.
            </p>

            <p>
                My technical interests extend across networking, IT
                infrastructure, relational databases, and locally hosted
                artificial intelligence. I enjoy understanding how these
                technologies work together in practical systems.
            </p>

            <p>
                I learn through experimentation, building practical tools,
                and improving them over time. I value accurate information,
                maintainable implementation, and interfaces that are
                straightforward to use.
            </p>

            <blockquote class="about-quote">
                “<?= e(setting('about_quote')) ?>”
            </blockquote>

        </div>

        <aside class="glass about-identity-card">

            <div class="about-profile-photo">
                <picture class="profile-photo-picture">
                    <source
                        type="image/webp"
                        srcset="assets/images/me-640.webp?v=<?= e((string) BUILD_NUMBER) ?>"
                    >
                    <img
                        src="assets/images/me.jpeg?v=<?= e((string) BUILD_NUMBER) ?>"
                        alt="<?= e(setting('name')) ?>"
                        width="992"
                        height="1001"
                        loading="lazy"
                        decoding="async"
                        referrerpolicy="no-referrer"
                    >
                </picture>
            </div>

            <span class="section-index">PROFILE METADATA</span>

            <div class="metadata-row">
                <small>BASE</small>
                <strong><?= e(setting('location')) ?></strong>
            </div>

            <div class="metadata-row">
                <small>EDUCATION</small>
                <strong><?= e(setting('education')) ?></strong>
            </div>

            <div class="metadata-row">
                <small>TECHNICAL FOCUS</small>
                <strong>Web development &middot; PHP/Python &middot; Databases &middot; AI &middot; Networking</strong>
            </div>

        </aside>

    </div>

</section>

<?php
portfolioSectionTitle(
    'PROFILE / 01',
    'A technology-focused perspective',
    'The interests and disciplines that shape my approach to development and technical problem solving.'
);
?>

<div class="row g-3">

    <div class="col-md-6">
        <article class="glass content-card about-topic">
            <span class="section-index">01 / DEVELOPMENT</span>
            <h3>Building practical applications</h3>
            <p>
                I work with front-end and back-end technologies to develop
                applications that organize information, simplify processes,
                and provide useful digital experiences. I am particularly
                interested in connecting interfaces, application logic,
                databases, and APIs into functional systems.
            </p>
        </article>
    </div>

    <div class="col-md-6">
        <article class="glass content-card about-topic">
            <span class="section-index">02 / INFRASTRUCTURE</span>
            <h3>Understanding connected systems</h3>
            <p>
                My interests also include computer networking, routers,
                connectivity, hardware, and IT infrastructure. I value
                understanding the underlying systems that support reliable
                applications and technology services.
            </p>
        </article>
    </div>

    <div class="col-md-6">
        <article class="glass content-card about-topic">
            <span class="section-index">03 / ARTIFICIAL INTELLIGENCE</span>
            <h3>Exploring AI technologies</h3>
            <p>
                I experiment with locally hosted language models and AI
                integrations. My focus is on practical implementation,
                knowledge-based responses, and applications that can operate
                within limited computing resources.
            </p>
        </article>
    </div>

    <div class="col-md-6">
        <article class="glass content-card about-topic">
            <span class="section-index">04 / CONTINUOUS IMPROVEMENT</span>
            <h3>Learning through implementation</h3>
            <p>
                I believe technical skills develop through consistent
                experimentation. I build, test, identify limitations, and
                refine my work to improve functionality, reliability, and
                overall user experience.
            </p>
        </article>
    </div>

</div>

<?php
portfolioSectionTitle(
    'PROFILE / 02',
    'Education',
    'Academic background recorded in the portfolio profile.'
);
?>

<div class="about-credentials">

    <?php foreach ($educationRecords as $record): ?>
        <article class="glass credential-card">
            <div class="credential-icon">
                <i class="fa-solid fa-graduation-cap"></i>
            </div>
            <div>
                <span class="section-index">ACADEMIC BACKGROUND</span>
                <h3><?= e($record['qualification']) ?></h3>
                <p>
                    <?= e($record['institution']) ?>
                    <?php if ($record['attendance'] !== ''): ?>
                        · <?= e($record['attendance']) ?>
                    <?php endif; ?>
                </p>
                <p><?= e($record['description']) ?></p>
            </div>
            <span class="credential-mark">EDU</span>
        </article>
    <?php endforeach; ?>

    <?php foreach ($credentials as $credential): ?>
        <article class="glass credential-card">
            <div class="credential-icon">
                <i class="fa-solid fa-award"></i>
            </div>
            <div>
                <?php if ($credential['issuer'] !== ''): ?>
                    <span class="section-index"><?= e($credential['issuer']) ?></span>
                <?php endif; ?>
                <h3><?= e($credential['title']) ?></h3>
                <p><?= e($credential['details']) ?></p>
                <?php if ($credential['verification_note'] !== ''): ?>
                    <p><?= e($credential['verification_note']) ?></p>
                <?php endif; ?>
            </div>
            <span class="credential-mark">DETAILS</span>
        </article>
    <?php endforeach; ?>

</div>

<?php
portfolioSectionTitle(
    'PROFILE / 03',
    'What I value in a project',
    'The principles that guide my development process and technical decisions.'
);
?>

<div class="row g-3">

    <div class="col-md-4">
        <article class="glass content-card value-card">
            <h3>Clarity</h3>
            <p>
                Clean interfaces, understandable workflows, organized
                architecture, and maintainable code.
            </p>
        </article>
    </div>

    <div class="col-md-4">
        <article class="glass content-card value-card">
            <h3>Reliability</h3>
            <p>
                Proper validation, thoughtful implementation, and testing
                under realistic operating conditions.
            </p>
        </article>
    </div>

    <div class="col-md-4">
        <article class="glass content-card value-card">
            <h3>Continuous Learning</h3>
            <p>
                Exploring new technologies, learning from implementation,
                and choosing tools based on their practical value.
            </p>
        </article>
    </div>

</div>