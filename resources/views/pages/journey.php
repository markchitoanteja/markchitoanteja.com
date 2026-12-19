<?php
$journey = db()->query(
    'SELECT * FROM journey ORDER BY sort_order, id'
)->fetchAll(PDO::FETCH_ASSOC);

$developmentAreas = [
    [
        'number' => '01',
        'icon' => 'fa-code',
        'title' => 'Software Development',
        'description' => 'Designing and building web applications, information systems, and practical software solutions.',
        'tags' => ['PHP', 'JavaScript', 'Python', 'SQL']
    ],
    [
        'number' => '02',
        'icon' => 'fa-network-wired',
        'title' => 'IT Infrastructure & Support',
        'description' => 'Working with networking, connectivity, hardware, troubleshooting, and real-world technical operations.',
        'tags' => ['Networking', 'MikroTik', 'IT Support']
    ],
    [
        'number' => '03',
        'icon' => 'fa-brain',
        'title' => 'Artificial Intelligence',
        'description' => 'Exploring local language models, AI integrations, knowledge bases, and practical AI-powered applications.',
        'tags' => ['Ollama', 'LLMs', 'AI Integration']
    ],
    [
        'number' => '04',
        'icon' => 'fa-screwdriver-wrench',
        'title' => 'Problem Solving',
        'description' => 'Investigating technical problems, testing possible solutions, improving existing systems, and learning through implementation.',
        'tags' => ['Debugging', 'Testing', 'Optimization']
    ]
];
?>

<?php portfolioHeader(
    '04',
    'DEVELOPMENT JOURNEY',
    'FROM FORMAL EDUCATION TO PRACTICAL ENGINEERING'
); ?>

<!-- =====================================================
     JOURNEY INTRODUCTION
===================================================== -->

<section class="journey-intro glass">

    <div class="journey-intro-content">

        <span class="section-index">PERSONAL / PROFESSIONAL DEVELOPMENT</span>

        <h2>
            Built through learning.
            <span>Defined by implementation.</span>
        </h2>

        <p>
            My journey in technology is shaped by formal education,
            hands-on experience, independent exploration, and the
            continuous development of practical solutions.
            From software development to IT infrastructure,
            every experience contributes to a broader understanding
            of how technology can solve real-world problems.
        </p>

        <div class="journey-intro-status">
            <span class="status-dot"></span>
            CONTINUOUS LEARNING AND DEVELOPMENT
        </div>

    </div>

    <div class="journey-intro-decoration">
        <i class="fa-solid fa-microchip"></i>
        <span>LEARNING_SEQUENCE_04</span>
        <small>DEVELOPMENT / ACTIVE</small>
    </div>

</section>

<!-- =====================================================
     PROFESSIONAL FOUNDATION
===================================================== -->

<?php portfolioSectionTitle(
    'FOUNDATION / 01',
    'Professional foundation',
    'The academic and professional qualifications supporting my technical development.'
); ?>

<div class="journey-foundation-grid">

    <article class="glass journey-foundation-card">

        <div class="journey-foundation-icon">
            <i class="fa-solid fa-graduation-cap"></i>
        </div>

        <div>
            <span class="section-index">ACADEMIC BACKGROUND</span>
            <h3>Bachelor of Science in Information Technology</h3>
            <p>
                Formal education that established my foundation
                in information technology, computing, and
                software-related disciplines.
            </p>
        </div>

        <span class="journey-foundation-code">EDUCATION / IT</span>

    </article>

    <article class="glass journey-foundation-card">

        <div class="journey-foundation-icon">
            <i class="fa-solid fa-certificate"></i>
        </div>

        <div>
            <span class="section-index">PROFESSIONAL QUALIFICATION</span>
            <h3>Civil Service Examination Passer</h3>
            <p>
                A professional qualification demonstrating
                successful completion of the Civil Service
                Examination.
            </p>
        </div>

        <span class="journey-foundation-code">QUALIFICATION / VERIFIED</span>

    </article>

</div>

<!-- =====================================================
     DEVELOPMENT TIMELINE
===================================================== -->

<?php portfolioSectionTitle(
    'TIMELINE / 02',
    'Development milestones',
    'A chronological presentation of the milestones documented in my portfolio.'
); ?>

<?php if (!empty($journey)): ?>

    <div class="journey-timeline-expanded">

        <?php foreach ($journey as $index => $item): ?>

            <article class="journey-milestone">

                <div class="journey-marker">
                    <span>
                        <?= e(str_pad(
                            (string) ($index + 1),
                            2,
                            '0',
                            STR_PAD_LEFT
                        )) ?>
                    </span>
                </div>

                <div class="glass journey-milestone-card">

                    <div class="journey-milestone-header">

                        <span class="section-index">
                            <?= e($item['label']) ?>
                        </span>

                        <span class="journey-milestone-number">
                            MILESTONE /
                            <?= e(str_pad(
                                (string) ($index + 1),
                                2,
                                '0',
                                STR_PAD_LEFT
                            )) ?>
                        </span>

                    </div>

                    <h3><?= e($item['title']) ?></h3>

                    <p><?= e($item['description']) ?></p>

                    <div class="journey-milestone-footer">
                        <span>
                            <i class="fa-solid fa-check-circle"></i>
                            DOCUMENTED EXPERIENCE
                        </span>

                        <span>
                            DEVELOPMENT / <?= e(str_pad(
                                (string) ($index + 1),
                                2,
                                '0',
                                STR_PAD_LEFT
                            )) ?>
                        </span>
                    </div>

                </div>

            </article>

        <?php endforeach; ?>

    </div>

<?php else: ?>

    <div class="glass journey-empty-state">
        <i class="fa-solid fa-timeline"></i>
        <h3>No milestones documented yet.</h3>
        <p>Development milestones will appear here as the journey progresses.</p>
    </div>

<?php endif; ?>

<!-- =====================================================
     TECHNICAL DEVELOPMENT
===================================================== -->

<?php portfolioSectionTitle(
    'CAPABILITIES / 03',
    'Areas of technical development',
    'The disciplines and practical areas I continue to explore and develop.'
); ?>

<div class="journey-development-grid">

    <?php foreach ($developmentAreas as $area): ?>

        <article class="glass journey-development-card">

            <div class="journey-development-top">

                <span class="section-index">
                    AREA / <?= e($area['number']) ?>
                </span>

                <i class="fa-solid <?= e($area['icon']) ?>"></i>

            </div>

            <h3><?= e($area['title']) ?></h3>

            <p><?= e($area['description']) ?></p>

            <div class="journey-tags">

                <?php foreach ($area['tags'] as $tag): ?>

                    <span><?= e($tag) ?></span>

                <?php endforeach; ?>

            </div>

        </article>

    <?php endforeach; ?>

</div>

<!-- =====================================================
     LEARNING THROUGH PRACTICE
===================================================== -->

<?php portfolioSectionTitle(
    'METHODOLOGY / 04',
    'Learning through practice',
    'How I approach technical challenges and improve my understanding.'
); ?>

<div class="journey-practice-grid">

    <article class="glass content-card journey-practice">

        <span class="section-index">APPROACH / 01</span>

        <div class="journey-practice-icon">
            <i class="fa-solid fa-laptop-code"></i>
        </div>

        <h3>Build and experiment</h3>

        <p>
            Turn concepts into working applications, prototypes,
            and technical experiments to understand how
            technologies work in practice.
        </p>

    </article>

    <article class="glass content-card journey-practice">

        <span class="section-index">APPROACH / 02</span>

        <div class="journey-practice-icon">
            <i class="fa-solid fa-magnifying-glass-chart"></i>
        </div>

        <h3>Analyze and troubleshoot</h3>

        <p>
            Investigate system behavior, identify technical
            issues, evaluate possible solutions, and improve
            reliability through testing.
        </p>

    </article>

    <article class="glass content-card journey-practice">

        <span class="section-index">APPROACH / 03</span>

        <div class="journey-practice-icon">
            <i class="fa-solid fa-arrows-rotate"></i>
        </div>

        <h3>Refine and improve</h3>

        <p>
            Continuously improve code quality, system
            architecture, usability, performance, and
            technical knowledge.
        </p>

    </article>

</div>

<!-- =====================================================
     CURRENT DEVELOPMENT STATUS
===================================================== -->

<section class="journey-current glass">

    <div class="journey-current-content">

        <span class="section-index">CURRENT DEVELOPMENT STATUS</span>

        <h3>
            The journey doesn't end with what I already know.
        </h3>

        <p>
            I continue to explore new technologies, develop
            practical applications, solve technical challenges,
            and expand my capabilities through continuous
            learning and implementation.
        </p>

    </div>

    <div class="journey-current-status">

        <span class="status-dot"></span>

        <strong>IN PROGRESS</strong>

        <small>CONTINUOUS DEVELOPMENT</small>

    </div>

</section>