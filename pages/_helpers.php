<?php

/**
 * Shared presentation helpers for AJAX-loaded portfolio modules.
 */

function portfolioHeader($number, $title, $description)
{
    ?>
    <div class="section-band">
        <span class="section-index"><?= e($number) ?> / <?= e($title) ?></span>
        <span class="band-note"><?= e($description) ?></span>
    </div>
    <?php
}

function portfolioTags($value)
{
    $items = preg_split('/[,|·]+/', (string) $value);
    ?>
    <div class="portfolio-tags">
        <?php foreach ($items as $item): ?>
            <?php $item = trim($item); ?>
            <?php if ($item !== ''): ?>
                <span><?= e($item) ?></span>
            <?php endif; ?>
        <?php endforeach; ?>
    </div>
    <?php
}

function portfolioSectionTitle($eyebrow, $title, $description = '')
{
    ?>
    <div class="portfolio-section-heading">
        <span class="section-index"><?= e($eyebrow) ?></span>
        <h2><?= e($title) ?></h2>
        <?php if ($description !== ''): ?>
            <p><?= e($description) ?></p>
        <?php endif; ?>
    </div>
    <?php
}

function portfolioIcon($icon)
{
    ?>
    <span class="portfolio-icon"><i class="<?= e($icon) ?>"></i></span>
    <?php
}
