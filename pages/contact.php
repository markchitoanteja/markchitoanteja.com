<?php

/*
|--------------------------------------------------------------------------
| CONTACT INFORMATION
|--------------------------------------------------------------------------
*/

$email = '00anteja23@gmail.com';
$mobile = '+63 951 181 6599';
$mobile2 = '+63 955 019 7805';
$landline = '055 857 3959';

$website = 'https://kuyamarkwifi.com/';
$facebook = 'https://www.facebook.com/markchito';

$location = trim((string) setting('location'));
$availability = trim((string) setting('availability'));

$emailValid = filter_var($email, FILTER_VALIDATE_EMAIL);
$emailHref = $emailValid ? 'mailto:' . $email : '#';


/*
|--------------------------------------------------------------------------
| CSRF TOKEN
|--------------------------------------------------------------------------
*/

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

if (empty($_SESSION['contact_csrf_token'])) {
    $_SESSION['contact_csrf_token'] = bin2hex(random_bytes(32));
}

$csrfToken = $_SESSION['contact_csrf_token'];


/*
|--------------------------------------------------------------------------
| CONTACT DIRECTORY
|--------------------------------------------------------------------------
*/

$contacts = [
    [
        'number' => '01',
        'label' => 'MOBILE NUMBER',
        'value' => $mobile,
        'icon' => 'fa-mobile-screen-button',
        'type' => 'solid',
        'href' => 'tel:+639511816599',
        'action' => 'CALL'
    ],
    [
        'number' => '02',
        'label' => 'MOBILE NUMBER',
        'value' => $mobile2,
        'icon' => 'fa-mobile-screen-button',
        'type' => 'solid',
        'href' => 'tel:+639511816599',
        'action' => 'CALL'
    ],
    [
        'number' => '03',
        'label' => 'LANDLINE',
        'value' => $landline,
        'icon' => 'fa-phone',
        'type' => 'solid',
        'href' => 'tel:0558573959',
        'action' => 'CALL'
    ],
    [
        'number' => '04',
        'label' => 'EMAIL ADDRESS',
        'value' => $email,
        'icon' => 'fa-envelope',
        'type' => 'regular',
        'href' => 'mailto:' . $email,
        'action' => 'EMAIL'
    ],
    [
        'number' => '05',
        'label' => 'OFFICIAL WEBSITE',
        'value' => 'kuyamarkwifi.com',
        'icon' => 'fa-globe',
        'type' => 'solid',
        'href' => $website,
        'action' => 'VISIT'
    ],
    [
        'number' => '06',
        'label' => 'FACEBOOK',
        'value' => 'facebook.com/markchito',
        'icon' => 'fa-facebook',
        'type' => 'brand',
        'href' => $facebook,
        'action' => 'VISIT'
    ]
];


/*
|--------------------------------------------------------------------------
| COLLABORATION AREAS
|--------------------------------------------------------------------------
*/

$collaborationAreas = [
    [
        'number' => '01',
        'icon' => 'fa-code',
        'title' => 'Web Application Development',
        'description' => 'Database-driven websites, administrative systems, interactive interfaces, and workflow-focused applications.',
        'tags' => ['PHP', 'JavaScript', 'MySQL', 'UI Development']
    ],
    [
        'number' => '02',
        'icon' => 'fa-microchip',
        'title' => 'AI Application Development',
        'description' => 'Practical AI assistants, knowledge-based responses, local language models, and AI integrations.',
        'tags' => ['Python', 'Ollama', 'LLM', 'API Integration']
    ],
    [
        'number' => '03',
        'icon' => 'fa-network-wired',
        'title' => 'Networking & IT Solutions',
        'description' => 'Network infrastructure, connectivity, router configuration, technical support, and troubleshooting.',
        'tags' => ['Networking', 'MikroTik', 'IT Support']
    ],
    [
        'number' => '04',
        'icon' => 'fa-people-arrows-left-right',
        'title' => 'Technical Collaboration',
        'description' => 'Knowledge sharing, technical discussions, collaborative development, and exploring practical solutions.',
        'tags' => ['Collaboration', 'Research', 'Problem Solving']
    ]
];

?>

<?php portfolioHeader('05', 'CONTACT & COLLABORATION', 'ESTABLISH A CONNECTION / DISCUSS AN IDEA'); ?>

<section class="contact-page">


    <!-- =====================================================
         CONTACT HERO
    ====================================================== -->

    <div class="contact-hero glass">

        <div class="contact-hero-copy">

            <span class="section-index">
                COMMUNICATION CHANNEL / 05
            </span>

            <h1>Let's build something that matters.</h1>

            <p>
                Every useful project starts with a conversation.
                Whether you have a development idea, a technical challenge,
                or an opportunity to collaborate, I'm open to discussing
                what we can accomplish.
            </p>

            <div class="contact-hero-actions">
                <a href="#" class="btn-glow js-contact-scroll">
                    <i class="fa-regular fa-paper-plane me-2"></i>
                    Send a message
                    <i class="fa-solid fa-arrow-down ms-2"></i>
                </a>
            </div>

        </div>

        <div class="contact-hero-symbol">

            <div class="contact-symbol-orbit">
                <div class="contact-symbol-core">
                    <i class="fa-regular fa-paper-plane"></i>
                </div>
            </div>

            <span class="contact-symbol-label">
                CONNECTION / ESTABLISHED
            </span>

            <div class="contact-symbol-code">
                <span>CHANNEL_STATUS</span>
                <strong>READY_FOR_INPUT</strong>
                <span>PROTOCOL / MULTI-CHANNEL</span>
            </div>

        </div>

        <div class="contact-hero-index">05</div>

    </div>


    <!-- =====================================================
         CONTACT DIRECTORY
    ====================================================== -->

    <?php portfolioSectionTitle(
        'CONTACT / 01',
        'Communication channels',
        'Official contact information and available communication channels.'
    ); ?>

    <div class="contact-directory-grid">

        <?php foreach ($contacts as $contact): ?>

            <article class="glass contact-directory-card">

                <div class="contact-directory-top">

                    <span class="section-index">
                        CHANNEL / <?= e($contact['number']) ?>
                    </span>

                    <span class="contact-directory-action">
                        <?= e($contact['action']) ?>
                    </span>

                </div>

                <div class="contact-directory-icon">

                    <?php if ($contact['type'] === 'brand'): ?>

                        <i class="fa-brands <?= e($contact['icon']) ?>"></i>

                    <?php elseif ($contact['type'] === 'regular'): ?>

                        <i class="fa-regular <?= e($contact['icon']) ?>"></i>

                    <?php else: ?>

                        <i class="fa-solid <?= e($contact['icon']) ?>"></i>

                    <?php endif; ?>

                </div>

                <span class="contact-directory-label">
                    <?= e($contact['label']) ?>
                </span>

                <h3><?= e($contact['value']) ?></h3>

                <a href="<?= e($contact['href']) ?>" <?= $contact['action'] === 'VISIT' ? 'target="_blank" rel="noopener noreferrer"' : '' ?> class="contact-directory-link">

                    <?= $contact['action'] === 'CALL' ? 'Call number' : ($contact['action'] === 'EMAIL' ? 'Send email' : 'Open channel') ?>

                    <i class="fa-solid fa-arrow-up-right-from-square"></i>

                </a>

            </article>

        <?php endforeach; ?>

    </div>


    <!-- =====================================================
         LOCATION
    ====================================================== -->

    <?php portfolioSectionTitle(
        'CONTACT / 01.1',
        'Location & availability',
        'Information about the current communication and collaboration base.'
    ); ?>

    <div class="contact-information-grid">

        <article class="glass contact-information-card contact-location-card">

            <div class="contact-card-topline">

                <span class="section-index">LOCATION / BASE</span>

                <span class="contact-location-indicator">
                    <i class="fa-solid fa-location-crosshairs"></i>
                    LOCAL BASE
                </span>

            </div>

            <div class="contact-information-icon">
                <i class="fa-solid fa-location-dot"></i>
            </div>

            <h3>Based in</h3>

            <div class="contact-location-name">
                <?= e($location !== '' ? $location : 'Location not specified') ?>
            </div>

            <p>
                Open to discussing remote collaboration and
                location-dependent technical work. Specific
                arrangements can be coordinated directly.
            </p>

            <div class="contact-location-footer">
                <span>REGION / PHILIPPINES</span>
                <i class="fa-solid fa-globe"></i>
            </div>

        </article>


        <article class="glass contact-information-card contact-email-card">

            <div class="contact-card-topline">

                <span class="section-index">PRIMARY CHANNEL</span>

                <span class="contact-card-status">
                    <span class="status-dot"></span>
                    AVAILABLE
                </span>

            </div>

            <div class="contact-information-icon">
                <i class="fa-regular fa-envelope"></i>
            </div>

            <h3>Email communication</h3>

            <p>
                For professional inquiries, project proposals,
                collaboration opportunities, and technical discussions.
            </p>

            <?php if ($emailValid): ?>

                <div class="contact-email-address">
                    <?= e($email) ?>
                </div>

                <div class="contact-information-actions">

                    <a class="btn-glow" href="<?= e($emailHref) ?>">
                        Compose email
                        <i class="fa-solid fa-arrow-up-right-from-square ms-2"></i>
                    </a>

                    <button type="button" class="contact-copy-button" data-copy="<?= e($email) ?>" aria-label="Copy email address" title="Copy email address">

                        <i class="fa-regular fa-copy"></i>

                    </button>

                </div>

            <?php endif; ?>

        </article>

    </div>


    <!-- =====================================================
         COLLABORATION AREAS
    ====================================================== -->

    <?php portfolioSectionTitle(
        'CONTACT / 02',
        'Areas of collaboration',
        'Technical disciplines and practical interests where ideas can turn into working solutions.'
    ); ?>

    <div class="contact-collaboration-grid">

        <?php foreach ($collaborationAreas as $area): ?>

            <article class="glass collaboration-card">

                <div class="collaboration-card-header">

                    <span class="collaboration-number">
                        <?= e($area['number']) ?>
                    </span>

                    <div class="collaboration-icon">
                        <i class="fa-solid <?= e($area['icon']) ?>"></i>
                    </div>

                </div>

                <h3><?= e($area['title']) ?></h3>

                <p><?= e($area['description']) ?></p>

                <div class="collaboration-tags">

                    <?php foreach ($area['tags'] as $tag): ?>

                        <span><?= e($tag) ?></span>

                    <?php endforeach; ?>

                </div>

                <div class="collaboration-card-footer">
                    <span>COLLABORATION AREA</span>
                    <span><?= e($area['number']) ?> / 04</span>
                </div>

            </article>

        <?php endforeach; ?>

    </div>


    <!-- =====================================================
         INQUIRY GUIDELINES
    ====================================================== -->

    <?php portfolioSectionTitle(
        'CONTACT / 03',
        'Starting a conversation',
        'A little context helps make the first discussion more productive.'
    ); ?>

    <div class="contact-process-grid">

        <article class="glass contact-process-card">
            <span class="contact-process-number">01</span>
            <div>
                <h3>Describe the idea</h3>
                <p>
                    Explain what you want to build, improve, or accomplish.
                </p>
            </div>
        </article>

        <article class="glass contact-process-card">
            <span class="contact-process-number">02</span>
            <div>
                <h3>Identify the challenge</h3>
                <p>
                    Share the requirements, limitations, or problem
                    you are trying to solve.
                </p>
            </div>
        </article>

        <article class="glass contact-process-card">
            <span class="contact-process-number">03</span>
            <div>
                <h3>Discuss the next steps</h3>
                <p>
                    Explore possible approaches, expectations,
                    and practical arrangements.
                </p>
            </div>
        </article>

    </div>


    <!-- =====================================================
         MESSAGE FORM
    ====================================================== -->
    <div id="contactMessage">
        <div>
            <?php portfolioSectionTitle(
                'CONTACT / 04',
                'Send a message',
                'Submit an inquiry directly through this communication endpoint.'
            ); ?>

            <div class="contact-form-layout">

                <!-- FORM INFORMATION -->

                <div class="glass contact-form-information">

                    <span class="section-index">
                        MESSAGE PROTOCOL / INFO
                    </span>

                    <div class="contact-form-information-icon">
                        <i class="fa-regular fa-message"></i>
                    </div>

                    <h3>Your message matters.</h3>

                    <p>
                        Use this form to send project inquiries, collaboration
                        proposals, technical questions, or general messages.
                    </p>

                    <div class="contact-form-note">

                        <i class="fa-solid fa-shield-halved"></i>

                        <div>
                            <strong>Direct database submission</strong>
                            <span>
                                Your message will be recorded in the website's
                                SQLite database.
                            </span>
                        </div>

                    </div>

                    <div class="contact-form-note">

                        <i class="fa-regular fa-clock"></i>

                        <div>
                            <strong>Response availability</strong>
                            <span>
                                Response time may depend on availability
                                and the nature of your inquiry.
                            </span>
                        </div>

                    </div>

                    <div class="contact-form-note">

                        <i class="fa-regular fa-envelope"></i>

                        <div>
                            <strong>Direct email</strong>
                            <span><?= e($email) ?></span>
                        </div>

                    </div>

                </div>


                <!-- MESSAGE FORM -->

                <div class="glass contact-form-card">

                    <div class="contact-form-heading">

                        <div>
                            <span class="section-index">
                                INCOMING TRANSMISSION
                            </span>

                            <h3>Compose your message</h3>
                        </div>

                        <span class="contact-form-status">
                            <span class="status-dot"></span>
                            FORM ONLINE
                        </span>

                    </div>


                    <form id="contactMessageForm" method="POST" action="<?= e(rtrim(BASE_URL, '/') . '/api/contact-submit.php') ?>" autocomplete="on">

                        <input type="hidden" name="csrf_token" value="<?= e($csrfToken) ?>">

                        <!-- HONEYPOT -->

                        <div class="contact-honeypot" aria-hidden="true">

                            <label for="contactWebsite">
                                Leave this field empty
                            </label>

                            <input type="text" id="contactWebsite" name="website" tabindex="-1" autocomplete="off">

                        </div>


                        <!-- NAME AND EMAIL -->

                        <div class="contact-form-row">

                            <div class="contact-form-field">

                                <label for="contactName">
                                    YOUR NAME <span>*</span>
                                </label>

                                <input type="text" id="contactName" name="name" placeholder="Enter your name" maxlength="100" autocomplete="name" required>

                            </div>


                            <div class="contact-form-field">

                                <label for="contactEmail">
                                    EMAIL ADDRESS <span>*</span>
                                </label>

                                <input type="email" id="contactEmail" name="email" placeholder="you@example.com" maxlength="254" autocomplete="email" required>

                            </div>

                        </div>


                        <!-- SUBJECT -->

                        <div class="contact-form-field">

                            <label for="contactSubject">
                                SUBJECT <span>*</span>
                            </label>

                            <input type="text" id="contactSubject" name="subject" placeholder="What is your inquiry about?" maxlength="150" required>

                        </div>


                        <!-- MESSAGE -->

                        <div class="contact-form-field">

                            <label for="contactMessage">
                                MESSAGE <span>*</span>
                            </label>

                            <textarea id="contactMessage" name="message" rows="6" maxlength="5000" placeholder="Describe your idea, project, question, or concern..." required></textarea>

                            <div class="contact-message-counter">

                                <span>MAXIMUM 5,000 CHARACTERS</span>

                                <span id="contactMessageCount">
                                    0 / 5000
                                </span>

                            </div>

                        </div>


                        <!-- FEEDBACK -->

                        <div id="contactFormFeedback" class="contact-form-feedback" role="status" aria-live="polite" hidden>
                        </div>


                        <!-- SUBMIT -->

                        <div class="contact-form-submit">

                            <span>
                                <i class="fa-solid fa-lock"></i>
                                SECURE FORM SUBMISSION
                            </span>

                            <button type="submit" class="btn-glow" id="contactSubmitButton">

                                <span class="contact-submit-text">
                                    Send message
                                </span>

                                <i class="fa-regular fa-paper-plane ms-2"></i>

                            </button>

                        </div>

                    </form>

                </div>

            </div>
        </div>
    </div>

    <!-- =====================================================
         CLOSING CTA
    ====================================================== -->

    <div class="contact-closing glass">

        <div class="contact-closing-content">

            <span class="section-index">
                ENDPOINT / READY FOR INPUT
            </span>

            <h2>Have something in mind?</h2>

            <p>
                Send a message with a brief description of your
                project, idea, or technical concern. Let's start
                with a conversation and see where it leads.
            </p>

            <a href="#" class="btn-glow contact-closing-button js-contact-scroll">
                <i class="fa-regular fa-paper-plane me-2"></i>
                Start a conversation
                <i class="fa-solid fa-arrow-up ms-2"></i>
            </a>

        </div>

        <div class="contact-closing-decoration">

            <i class="fa-solid fa-satellite-dish"></i>

            <span>AWAITING TRANSMISSION</span>

            <div class="contact-closing-line"></div>

        </div>

    </div>

</section>