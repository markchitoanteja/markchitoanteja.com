<?php
portfolioHeader(
    '07',
    'CURRICULUM VITAE',
    'VIEW MY PROFESSIONAL PROFILE AND EXPERIENCE'
);
?>

<section class="cv-page glass">
    <div class="cv-page-heading">
        <div>
            <span class="section-index">MARK CHITO ANTEJA / CV</span>
            <h1>My Curriculum Vitae</h1>
            <p>Review my CV below or download a copy for later.</p>
        </div>

        <a
            class="btn-glow cv-download-button"
            href="assets/documents/mark-chito-anteja-cv.pdf?v=<?= filemtime(PUBLIC_PATH . '/assets/documents/mark-chito-anteja-cv.pdf') ?>"
            download="mark-chito-anteja-cv.pdf"
        >
            <i class="fa-solid fa-download" aria-hidden="true"></i>
            Download CV
        </a>
    </div>

    <div class="cv-document-frame">
        <picture class="cv-preview-picture">
            <source
                type="image/webp"
                srcset="assets/documents/mark-chito-anteja-cv-preview.webp?v=<?= filemtime(PUBLIC_PATH . '/assets/documents/mark-chito-anteja-cv-preview.webp') ?>"
            >
            <img
                src="assets/documents/mark-chito-anteja-cv-preview.png?v=<?= filemtime(PUBLIC_PATH . '/assets/documents/mark-chito-anteja-cv-preview.png') ?>"
                alt="Preview of Mark Chito Anteja's curriculum vitae"
                width="816"
                height="1037"
                loading="eager"
                decoding="async"
                fetchpriority="high"
            >
        </picture>
    </div>
</section>
