<?php
$skills = db()->query(
    'SELECT * FROM skills ORDER BY sort_order, id'
)->fetchAll(PDO::FETCH_ASSOC);

function getSkillContext(string $category): array
{
    $category = strtolower($category);

    if (
        str_contains($category, 'web') ||
        str_contains($category, 'frontend') ||
        str_contains($category, 'front-end')
    ) {
        return [
            'fa-code',
            'APPLICATION DEVELOPMENT',
            'Building responsive interfaces, interactive browser experiences,
            server-rendered pages, and AJAX-powered application workflows.'
        ];
    }

    if (
        str_contains($category, 'software') ||
        str_contains($category, 'backend') ||
        str_contains($category, 'back-end') ||
        str_contains($category, 'programming')
    ) {
        return [
            'fa-laptop-code',
            'SOFTWARE ENGINEERING',
            'Developing application logic, structuring reusable components,
            integrating APIs, handling data, and debugging application behavior.'
        ];
    }

    if (
        str_contains($category, 'database') ||
        str_contains($category, 'data')
    ) {
        return [
            'fa-database',
            'DATA MANAGEMENT',
            'Working with relational databases, SQL queries, data relationships,
            persistence, and database-driven application features.'
        ];
    }

    if (
        str_contains($category, 'network') ||
        str_contains($category, 'infrastructure') ||
        str_contains($category, 'hardware')
    ) {
        return [
            'fa-network-wired',
            'IT INFRASTRUCTURE',
            'Network configuration, connectivity troubleshooting, router setup,
            device maintenance, and practical IT support operations.'
        ];
    }

    if (
        str_contains($category, 'ai') ||
        str_contains($category, 'machine learning') ||
        str_contains($category, 'artificial intelligence')
    ) {
        return [
            'fa-brain',
            'AI DEVELOPMENT & EXPERIMENTATION',
            'Integrating language models, experimenting with local inference,
            constructing knowledge-based responses, and developing AI-assisted features.'
        ];
    }

    if (
        str_contains($category, 'tool') ||
        str_contains($category, 'environment') ||
        str_contains($category, 'development')
    ) {
        return [
            'fa-screwdriver-wrench',
            'DEVELOPMENT ENVIRONMENT',
            'Using development tools, local environments, version control,
            testing utilities, and deployment-related workflows.'
        ];
    }

    return [
        'fa-microchip',
        'TECHNICAL APPLICATION',
        'Applying these technologies through practical experimentation,
        system development, troubleshooting, and continuous learning.'
    ];
}
?>

<?php
portfolioHeader(
    '02',
    'TECHNICAL TOOLKIT',
    'PROGRAMMING LANGUAGES, FRAMEWORKS, DATABASES, INFRASTRUCTURE, AND AI'
);
?>

<section class="skills-page">

    <div class="skills-intro glass content-card">

        <div class="skills-intro-heading">
            <span class="section-index">CAPABILITY INDEX / OVERVIEW</span>
            <h2>Technology through practical implementation.</h2>
        </div>

        <p>
            My technical toolkit covers different stages of application
            development and IT operations. I work with programming languages,
            web technologies, databases, development environments, and
            networking tools to build and maintain practical technology solutions.
        </p>

        <p>
            My experience is primarily shaped by hands-on development,
            independent projects, technical experimentation, and continuous
            learning. The categories below represent the technologies and
            technical areas currently reflected in my work.
        </p>

        <div class="skills-overview-stats">

            <div class="skills-stat">
                <strong><?= count($skills) ?></strong>
                <span>TECHNICAL CATEGORIES</span>
            </div>

            <div class="skills-stat">
                <strong>FULL-STACK</strong>
                <span>DEVELOPMENT INTEREST</span>
            </div>

            <div class="skills-stat">
                <strong>HANDS-ON</strong>
                <span>LEARNING APPROACH</span>
            </div>

        </div>

    </div>

</section>

<?php
portfolioSectionTitle(
    'TOOLKIT / 01',
    'Technical categories',
    'Technologies and disciplines represented across my development and IT projects.'
);
?>

<div class="row g-3 skills-grid">

    <?php foreach ($skills as $index => $skill): ?>

        <?php
        [$icon, $contextTitle, $contextDescription] =
            getSkillContext($skill['category']);
        ?>

        <div class="col-lg-6">

            <article class="glass content-card skill-category-card h-100">

                <div class="skill-card-heading">

                    <span class="skill-index">
                        <?= e(str_pad(
                            (string) ($index + 1),
                            2,
                            '0',
                            STR_PAD_LEFT
                        )) ?>
                    </span>

                    <span class="section-index">
                        TECHNICAL DOMAIN
                    </span>

                </div>

                <div class="skill-category-icon">
                    <i class="fa-solid <?= e($icon) ?>"></i>
                </div>

                <h3><?= e($skill['category']) ?></h3>

                <p><?= e($skill['description']) ?></p>

                <div class="skill-tags-container">
                    <?php portfolioTags($skill['items']); ?>
                </div>

                <div class="skill-context">

                    <span class="section-index">
                        <?= e($contextTitle) ?>
                    </span>

                    <p><?= e($contextDescription) ?></p>

                </div>

            </article>

        </div>

    <?php endforeach; ?>

    <?php if (empty($skills)): ?>

        <div class="col-12">
            <div class="glass content-card text-center py-5">
                <i class="fa-solid fa-code fa-2x mb-3"></i>
                <h3>Skills are being updated.</h3>
                <p>
                    Technical categories will appear here once they
                    have been configured.
                </p>
            </div>
        </div>

    <?php endif; ?>

</div>

<?php
portfolioSectionTitle(
    'TOOLKIT / 02',
    'Development workflow',
    'A structured approach to turning requirements into working applications.'
);
?>

<div class="workflow-grid">

    <article class="glass workflow-step">
        <span>01</span>
        <i class="fa-solid fa-lightbulb"></i>
        <h3>Analyze</h3>
        <p>
            Understand the problem, identify requirements, determine user
            needs, and define the expected system behavior.
        </p>
    </article>

    <article class="glass workflow-step">
        <span>02</span>
        <i class="fa-solid fa-diagram-project"></i>
        <h3>Architect</h3>
        <p>
            Organize application structure, database relationships,
            backend responsibilities, and interface components.
        </p>
    </article>

    <article class="glass workflow-step">
        <span>03</span>
        <i class="fa-solid fa-code"></i>
        <h3>Develop</h3>
        <p>
            Implement frontend interactions, backend functionality,
            database operations, and external integrations.
        </p>
    </article>

    <article class="glass workflow-step">
        <span>04</span>
        <i class="fa-solid fa-bug-slash"></i>
        <h3>Test & Refine</h3>
        <p>
            Validate functionality, troubleshoot errors, examine edge cases,
            and improve the overall application experience.
        </p>
    </article>

</div>

<?php
portfolioSectionTitle(
    'TOOLKIT / 03',
    'Current areas of exploration',
    'Technical subjects I continue to explore through independent projects and practical experimentation.'
);
?>

<div class="row g-3">

    <div class="col-md-4">
        <article class="glass content-card exploration-card">

            <i class="fa-solid fa-robot"></i>

            <h3>Local AI & Language Models</h3>

            <p>
                Experimenting with Ollama, Qwen models, local inference,
                retrieval-based knowledge, and AI integration in web applications.
            </p>

        </article>
    </div>

    <div class="col-md-4">
        <article class="glass content-card exploration-card">

            <i class="fa-solid fa-layer-group"></i>

            <h3>Application Architecture</h3>

            <p>
                Developing database-driven applications, modular PHP systems,
                Flask applications, AJAX workflows, and reusable components.
            </p>

        </article>
    </div>

    <div class="col-md-4">
        <article class="glass content-card exploration-card">

            <i class="fa-solid fa-network-wired"></i>

            <h3>Network Engineering</h3>

            <p>
                Working with MikroTik equipment, router configuration,
                bandwidth management, connectivity, and network troubleshooting.
            </p>

        </article>
    </div>

</div>