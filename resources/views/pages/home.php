<?php
$projects = db()->query(
    'SELECT * FROM projects WHERE is_published = 1 ORDER BY sort_order, id LIMIT 4'
)->fetchAll(PDO::FETCH_ASSOC);
?>

<?php portfolioHeader('00', 'ROOT DIRECTORY', 'PERSONAL PROFILE / TECHNICAL CAPABILITIES / SELECTED WORK'); ?>


<!-- =========================================================
     01. HERO / INTRODUCTION
========================================================= -->

<section class="home-overview">
    <div class="home-hero-panel glass">

        <div class="home-hero-copy">

            <div class="section-index">
                MARKOS SYSTEM / USER PROFILE / 001
            </div>

            <div class="availability">
                <span class="status-dot"></span>
                <?= e(setting('availability')) ?>
            </div>

            <div class="hero-eyebrow">HELLO, I AM</div>

            <h1 class="home-main-title">
                <?= e(setting('name')) ?><span class="cursor-underscore">_</span>
            </h1>

            <div class="home-role gradient-text">
                <?= e(setting('role')) ?>
            </div>

            <p class="home-lead">
                <?= e(setting('bio')) ?>
            </p>

            <p class="home-detail">
                I develop practical digital solutions through web technologies,
                software engineering principles, database systems, and hands-on
                IT experience. I enjoy turning technical challenges into
                functional, maintainable, and useful systems.
            </p>

            <div class="hero-specialties">
                <span><i class="fa-solid fa-code"></i> Web Development</span>
                <span><i class="fa-solid fa-database"></i> Database Systems</span>
                <span><i class="fa-solid fa-network-wired"></i> Networking</span>
                <span><i class="fa-solid fa-brain"></i> Applied AI</span>
            </div>

            <div class="hero-actions">

                <button class="btn-glow" data-command="browser /var/www/html/projects.html">
                    <i class="fa-solid fa-folder-open me-2"></i>
                    Explore My Work
                </button>

                <button class="btn-ghost" data-command=" browser /var/www/html/about.html">
                    <i class="fa-regular fa-user me-2"></i>
                    About Me
                </button>

                <button class="btn-ghost" data-command=" browser /var/www/html/contact.html">
                    <i class="fa-regular fa-paper-plane me-2"></i>
                    Contact
                </button>

            </div>

        </div>


        <div class="home-hero-aside">

            <div class="profile-orbit">
                <div class="orbit-ring orbit-ring-one"></div>
                <div class="orbit-ring orbit-ring-two"></div>
                <div class="orbit-ring orbit-ring-three"></div>

                <div class="profile-photo">
                    <picture class="profile-photo-picture">
                        <source
                            type="image/webp"
                            srcset="assets/images/me-640.webp?v=<?= filemtime(PUBLIC_PATH . '/assets/images/me-640.webp') ?>"
                        >
                        <img
                            src="assets/images/me.jpeg?v=<?= filemtime(PUBLIC_PATH . '/assets/images/me.jpeg') ?>"
                            alt="Mark Chito Anteja"
                            width="992"
                            height="1001"
                            loading="eager"
                            decoding="async"
                            fetchpriority="high"
                            referrerpolicy="no-referrer"
                        >
                    </picture>
                </div>

                <div class="orbit-node node-top">
                    <i class="fa-solid fa-code"></i>
                </div>

                <div class="orbit-node node-right">
                    <i class="fa-solid fa-network-wired"></i>
                </div>

                <div class="orbit-node node-bottom">
                    <i class="fa-solid fa-brain"></i>
                </div>
            </div>

            <div class="profile-aside-caption">
                <span class="section-index">FIG. 001 / PROFILE SIGNAL</span>

                <strong>Curiosity into working systems.</strong>

                <small>Web · Software · Networks · Applied AI</small>
            </div>

            <div class="hero-system-status">

                <div>
                    <span class="status-dot"></span>
                    <span>PROFILE INITIALIZED</span>
                </div>

                <div>
                    <span>USER</span>
                    <strong>MARK-CHITO-ANTEJA</strong>
                </div>

                <div>
                    <span>ENVIRONMENT</span>
                    <strong>MARKOS / PORTFOLIO</strong>
                </div>

            </div>

        </div>

    </div>
</section>


<!-- =========================================================
     02. PROFESSIONAL PROFILE
========================================================= -->

<?php portfolioHeader('01', 'PROFESSIONAL PROFILE', 'EDUCATIONAL BACKGROUND, QUALIFICATIONS, AND TECHNICAL DIRECTION'); ?>

<div class="home-facts-grid">

    <article class="glass fact-card">
        <div class="fact-icon">
            <i class="fa-solid fa-graduation-cap"></i>
        </div>

        <span class="section-index">01 / EDUCATION</span>

        <strong><?= e(setting('education')) ?></strong>

        <p>
            Academic foundation in information technology,
            computing, and the development of digital solutions.
        </p>
    </article>


    <article class="glass fact-card">
        <div class="fact-icon">
            <i class="fa-solid fa-award"></i>
        </div>

        <span class="section-index">02 / QUALIFICATION</span>

        <strong><?= e(setting('qualification')) ?></strong>

        <p>
            Professional qualification demonstrating
            additional knowledge and competency.
        </p>
    </article>


    <article class="glass fact-card">
        <div class="fact-icon">
            <i class="fa-solid fa-laptop-code"></i>
        </div>

        <span class="section-index">03 / CORE SPECIALIZATION</span>

        <strong>Web &amp; Software Development</strong>

        <p>
            Developing application interfaces, backend functionality,
            database-driven systems, and practical software tools.
        </p>
    </article>


    <article class="glass fact-card">
        <div class="fact-icon">
            <i class="fa-solid fa-microchip"></i>
        </div>

        <span class="section-index">04 / TECHNICAL EXPLORATION</span>

        <strong>AI &amp; Automation</strong>

        <p>
            Exploring local language models, intelligent assistants,
            automation, and AI-assisted application development.
        </p>
    </article>

</div>


<!-- =========================================================
     03. AREAS OF EXPERTISE
========================================================= -->

<?php portfolioHeader('02', 'AREAS OF EXPERTISE', 'TECHNICAL DISCIPLINES AND PRACTICAL AREAS OF INTEREST'); ?>

<div class="row g-3 portfolio-practice-grid">

    <div class="col-md-6 col-xl-3">
        <article class="glass content-card practice-card">

            <?php portfolioIcon('fa-solid fa-laptop-code'); ?>

            <span class="section-index">DISCIPLINE / 01</span>

            <h3>Web Development</h3>

            <p>
                Creating responsive web interfaces and database-driven
                applications using frontend and backend technologies.
                Focused on functionality, usability, maintainability,
                and clean application structure.
            </p>

            <div class="practice-keywords">
                <span>Frontend</span>
                <span>Backend</span>
                <span>PHP</span>
                <span>JavaScript</span>
            </div>

            <button class="text-command" data-command="cat skills.txt">
                Explore web skills
                <i class="fa-solid fa-arrow-right"></i>
            </button>

        </article>
    </div>


    <div class="col-md-6 col-xl-3">
        <article class="glass content-card practice-card">

            <?php portfolioIcon('fa-solid fa-diagram-project'); ?>

            <span class="section-index">DISCIPLINE / 02</span>

            <h3>Software Engineering</h3>

            <p>
                Developing structured applications through database
                operations, application architecture, debugging,
                API integration, business logic, and iterative
                software improvement.
            </p>

            <div class="practice-keywords">
                <span>Architecture</span>
                <span>SQL</span>
                <span>APIs</span>
                <span>Debugging</span>
            </div>

            <button class="text-command" data-command="cat skills.txt">
                Explore software skills
                <i class="fa-solid fa-arrow-right"></i>
            </button>

        </article>
    </div>


    <div class="col-md-6 col-xl-3">
        <article class="glass content-card practice-card">

            <?php portfolioIcon('fa-solid fa-network-wired'); ?>

            <span class="section-index">DISCIPLINE / 03</span>

            <h3>Networking &amp; IT</h3>

            <p>
                Applying practical technical knowledge to network
                deployment, router configuration, connectivity,
                device troubleshooting, infrastructure setup,
                and IT support.
            </p>

            <div class="practice-keywords">
                <span>Networking</span>
                <span>Routers</span>
                <span>Infrastructure</span>
                <span>Support</span>
            </div>

            <button class="text-command" data-command="cat journey.log">
                View technical journey
                <i class="fa-solid fa-arrow-right"></i>
            </button>

        </article>
    </div>


    <div class="col-md-6 col-xl-3">
        <article class="glass content-card practice-card">

            <?php portfolioIcon('fa-solid fa-brain'); ?>

            <span class="section-index">DISCIPLINE / 04</span>

            <h3>Artificial Intelligence</h3>

            <p>
                Experimenting with locally hosted language models,
                knowledge-based assistants, prompt engineering,
                and the integration of AI into practical
                software applications.
            </p>

            <div class="practice-keywords">
                <span>Local AI</span>
                <span>LLMs</span>
                <span>Automation</span>
                <span>Python</span>
            </div>

            <button class="text-command" data-command="tree projects/">
                Explore AI projects
                <i class="fa-solid fa-arrow-right"></i>
            </button>

        </article>
    </div>

</div>


<!-- =========================================================
     04. SELECTED PROJECTS
========================================================= -->

<?php portfolioHeader('03', 'SELECTED PROJECTS', 'A LOOK AT APPLICATIONS, EXPERIMENTS, AND PRACTICAL BUILDS'); ?>

<div class="row g-3">

    <?php if (!empty($projects)): ?>

        <?php foreach ($projects as $index => $project): ?>

            <div class="col-md-6">

                <article class="glass content-card featured-project-card h-100">

                    <div class="project-card-topline">

                        <span class="section-index">
                            PROJECT / <?= e(str_pad((string) ($index + 1), 2, '0', STR_PAD_LEFT)) ?>
                        </span>

                        <span class="project-category">
                            <?= e($project['category'] ?? 'PROJECT') ?>
                        </span>

                    </div>

                    <div class="project-card-icon">
                        <i class="fa-solid fa-code-branch"></i>
                    </div>

                    <h3><?= e($project['title']) ?></h3>

                    <p><?= e($project['description']) ?></p>

                    <?php portfolioTags($project['technologies'] ?? ''); ?>

                    <div class="project-card-footer">

                        <span>
                            <i class="fa-solid fa-circle-check"></i>
                            FEATURED BUILD
                        </span>

                        <?php if (!empty($project['github_url'])): ?>

                            <a href="<?= e($project['github_url']) ?>" class="text-command" target="_blank" rel="noopener noreferrer">
                                View Repository
                                <i class="fa-brands fa-github"></i>
                            </a>

                        <?php endif; ?>

                    </div>

                </article>

            </div>

        <?php endforeach; ?>

    <?php else: ?>

        <div class="col-12">
            <div class="glass content-card project-empty-state">

                <i class="fa-regular fa-folder-open"></i>

                <h3>No featured projects available</h3>

                <p>
                    The project directory is currently being updated.
                    Check back later for new builds and experiments.
                </p>

                <button class="text-command" data-command="tree projects/">
                    Open project directory
                    <i class="fa-solid fa-arrow-right"></i>
                </button>

            </div>
        </div>

    <?php endif; ?>

</div>


<!-- =========================================================
     05. FEATURED GITHUB PROJECT
========================================================= -->

<?php portfolioHeader('04', 'FEATURED GITHUB PROJECT', 'A PRACTICAL SOFTWARE IMPLEMENTATION FROM MY PUBLIC REPOSITORIES'); ?>

<section class="glass github-feature-panel">

    <div class="github-project-content">

        <div class="github-project-topline">

            <span class="section-index">
                GITHUB REPOSITORY / 001
            </span>

            <span class="project-category">
                PHP / MYSQL / WEB APPLICATION
            </span>

        </div>

        <div class="github-project-heading">

            <div class="github-project-symbol">
                <i class="fa-solid fa-building-columns"></i>
            </div>

            <div>
                <h2>Barangay Cansangaya</h2>
                <span>Household Information System</span>
            </div>

        </div>

        <p class="github-project-description">
            A web-based information management system designed to help
            barangay officials organize household and resident records.
            It centralizes community information and provides tools for
            record management, searching, filtering, and administrative
            reporting.
        </p>

        <div class="github-project-features">

            <div>
                <i class="fa-solid fa-house"></i>
                <span>Household Management</span>
            </div>

            <div>
                <i class="fa-solid fa-users"></i>
                <span>Resident Records</span>
            </div>

            <div>
                <i class="fa-solid fa-chart-line"></i>
                <span>Dashboard Statistics</span>
            </div>

            <div>
                <i class="fa-solid fa-magnifying-glass"></i>
                <span>Search &amp; Filtering</span>
            </div>

            <div>
                <i class="fa-solid fa-shield-halved"></i>
                <span>Authentication</span>
            </div>

            <div>
                <i class="fa-solid fa-database"></i>
                <span>MySQL Database</span>
            </div>

        </div>

        <div class="github-project-tech">

            <span>TECHNOLOGY STACK</span>

            <div class="practice-keywords">
                <span>PHP</span>
                <span>MySQL</span>
                <span>JavaScript</span>
                <span>Apache</span>
                <span>XAMPP</span>
            </div>

        </div>

        <div class="github-project-actions">

            <a href="https://github.com/markchitoanteja/Barangay-Cansangaya-Household-Information-System" class="btn-glow" target="_blank" rel="noopener noreferrer">
                <i class="fa-brands fa-github me-2"></i>
                View Source Code
                <i class="fa-solid fa-arrow-up-right-from-square ms-2"></i>
            </a>

            <a href="https://github.com/markchitoanteja/Barangay-Cansangaya-Household-Information-System/blob/main/README.md" class="btn-ghost" target="_blank" rel="noopener noreferrer">
                <i class="fa-regular fa-file-lines me-2"></i>
                Documentation
            </a>

        </div>

    </div>


    <div class="github-project-aside">

        <div class="github-project-visual">
            <i class="fa-solid fa-database"></i>
            <i class="fa-solid fa-arrow-right"></i>
            <i class="fa-solid fa-users"></i>
        </div>

        <div class="github-project-metadata">

            <div>
                <span>REPOSITORY</span>
                <strong>BCHIS</strong>
            </div>

            <div>
                <span>DEVELOPMENT</span>
                <strong>WEB APPLICATION</strong>
            </div>

            <div>
                <span>LICENSE</span>
                <strong>MIT</strong>
            </div>

            <div>
                <span>STATUS</span>
                <strong>PUBLIC REPOSITORY</strong>
            </div>

        </div>

        <a href="https://github.com/markchitoanteja/Barangay-Cansangaya-Household-Information-System" class="github-repository-link" target="_blank" rel="noopener noreferrer">
            OPEN REPOSITORY
            <i class="fa-solid fa-arrow-up-right-from-square"></i>
        </a>

    </div>

</section>


<!-- =========================================================
     06. GITHUB PROFILE
========================================================= -->

<?php portfolioHeader('05', 'GITHUB PROFILE', 'EXPLORE MY SOURCE CODE, REPOSITORIES, AND DEVELOPMENT WORK'); ?>

<section class="glass github-profile-panel">

    <div class="github-profile-main">

        <div class="github-profile-avatar">
            <i class="fa-brands fa-github"></i>
        </div>

        <div class="github-profile-copy">

            <span class="section-index">
                EXTERNAL DEVELOPER PROFILE
            </span>

            <h2>Find me on GitHub.</h2>

            <p>
                My GitHub profile contains a collection of software projects,
                web applications, development experiments, and source code.
                Visit my repositories to explore how I approach programming,
                application development, and technical problem-solving.
            </p>

            <div class="github-profile-username">
                <i class="fa-solid fa-user"></i>
                <strong>markchitoanteja</strong>
                <span>GITHUB ACCOUNT</span>
            </div>

        </div>

    </div>

    <div class="github-profile-action">

        <span class="section-index">EXTERNAL CONNECTION / GITHUB</span>

        <a href="https://github.com/markchitoanteja" class="btn-glow" target="_blank" rel="noopener noreferrer">
            <i class="fa-brands fa-github me-2"></i>
            Visit My GitHub
            <i class="fa-solid fa-arrow-up-right-from-square ms-2"></i>
        </a>

        <small>
            Opens my public GitHub profile in a new tab.
        </small>

    </div>

</section>


<!-- =========================================================
     07. DEVELOPMENT PHILOSOPHY
========================================================= -->

<?php portfolioHeader('06', 'DEVELOPMENT PHILOSOPHY', 'THE PRINCIPLES BEHIND MY TECHNICAL APPROACH'); ?>

<div class="row g-3">

    <div class="col-lg-4">
        <article class="glass content-card principle-card">

            <span class="principle-number">01</span>

            <div class="principle-icon">
                <i class="fa-solid fa-magnifying-glass"></i>
            </div>

            <h3>Understand the Problem</h3>

            <p>
                Every useful solution begins with understanding
                the actual requirement. I prioritize identifying
                the problem, analyzing constraints, and defining
                the intended outcome before implementation.
            </p>

        </article>
    </div>


    <div class="col-lg-4">
        <article class="glass content-card principle-card">

            <span class="principle-number">02</span>

            <div class="principle-icon">
                <i class="fa-solid fa-gears"></i>
            </div>

            <h3>Build Practical Solutions</h3>

            <p>
                Technology should serve a purpose. I focus on
                selecting appropriate tools and building systems
                that are functional, understandable, and suitable
                for their intended environment.
            </p>

        </article>
    </div>


    <div class="col-lg-4">
        <article class="glass content-card principle-card">

            <span class="principle-number">03</span>

            <div class="principle-icon">
                <i class="fa-solid fa-arrows-rotate"></i>
            </div>

            <h3>Continuously Improve</h3>

            <p>
                Development does not end when an application works.
                Testing, debugging, reviewing, documenting, and
                refining are essential parts of producing
                dependable software.
            </p>

        </article>
    </div>

</div>


<!-- =========================================================
     08. FINAL CALL TO ACTION
========================================================= -->

<section class="home-bottom-cta glass">

    <div class="cta-content">

        <span class="section-index">
            NEXT / ESTABLISH CONNECTION
        </span>

        <h2>Let's build something useful.</h2>

        <p>
            Whether it involves software development, a web application,
            technical problem-solving, or an interesting project idea,
            I am open to meaningful technical conversations
            and opportunities to collaborate.
        </p>

        <div class="cta-meta">

            <span>
                <i class="fa-solid fa-terminal"></i>
                MARKOS / CONTACT MODULE
            </span>

            <span>
                <i class="fa-solid fa-signal"></i>
                CONNECTION READY
            </span>

        </div>

    </div>


    <div class="cta-action">

        <div class="cta-decoration">
            <i class="fa-solid fa-paper-plane"></i>
        </div>

        <button class="btn-glow" data-command="browser /var/www/html/contact.html">
            Initialize Contact
            <i class="fa-solid fa-arrow-right ms-2"></i>
        </button>

    </div>

</section>