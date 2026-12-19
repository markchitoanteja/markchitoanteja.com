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
            href="assets/docs/Mark_Chito_Anteja_CV.pdf?v=<?= filemtime(__DIR__ . '/../assets/docs/Mark_Chito_Anteja_CV.pdf') ?>"
            download="Mark_Chito_Anteja_CV.pdf"
        >
            <i class="fa-solid fa-download" aria-hidden="true"></i>
            Download CV
        </a>
    </div>

    <div class="cv-document-frame">
        <picture class="cv-preview-picture">
            <source
                type="image/webp"
                srcset="assets/docs/Mark_Chito_Anteja_CV-preview.webp?v=<?= filemtime(__DIR__ . '/../assets/docs/Mark_Chito_Anteja_CV-preview.webp') ?>"
            >
            <img
                src="assets/docs/Mark_Chito_Anteja_CV-preview.png?v=<?= filemtime(__DIR__ . '/../assets/docs/Mark_Chito_Anteja_CV-preview.png') ?>"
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
