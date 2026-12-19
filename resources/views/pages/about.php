<?php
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
                I am an Information Technology graduate with a strong interest
                in web development, software engineering, and practical
                technology solutions. I enjoy building applications that
                address real-world problems, improve workflows, and make
                information more accessible.
            </p>

            <p>
                My technical interests extend beyond application development
                into networking, IT infrastructure, database management, and
                locally hosted artificial intelligence. I enjoy understanding
                how different technologies work together to create complete
                and functional systems.
            </p>

            <p>
                My approach to development is hands-on. I take ideas from
                initial requirements through planning, implementation,
                testing, and continuous refinement. I value practical
                solutions, maintainable code, and interfaces that are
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
                        srcset="assets/images/me-640.webp?v=<?= filemtime(PUBLIC_PATH . '/assets/images/me-640.webp') ?>"
                    >
                    <img
                        src="assets/images/me.jpeg?v=<?= filemtime(PUBLIC_PATH . '/assets/images/me.jpeg') ?>"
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
                <small>QUALIFICATION</small>
                <strong><?= e(setting('qualification')) ?></strong>
            </div>

            <div class="metadata-row">
                <small>STATUS</small>
                <strong><?= e(setting('availability')) ?></strong>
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
    'Education & qualification',
    'My academic background and recorded professional qualification.'
);
?>

<div class="about-credentials">

    <article class="glass credential-card">

        <div class="credential-icon">
            <i class="fa-solid fa-graduation-cap"></i>
        </div>

        <div>
            <span class="section-index">ACADEMIC BACKGROUND</span>
            <h3><?= e(setting('education')) ?></h3>
            <p>
                Academic foundation in information technology, computing,
                information systems, and software development.
            </p>
        </div>

        <span class="credential-mark">EDU</span>

    </article>

    <article class="glass credential-card">

        <div class="credential-icon">
            <i class="fa-solid fa-award"></i>
        </div>

        <div>
            <span class="section-index">PROFESSIONAL QUALIFICATION</span>
            <h3><?= e(setting('qualification')) ?></h3>
            <p>
                Passed the Civil Service Examination.
            </p>
        </div>

        <span class="credential-mark">CERT</span>

    </article>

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