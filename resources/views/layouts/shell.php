<?php
if (function_exists('ob_gzhandler') && !ini_get('zlib.output_compression')) {
    ob_start('ob_gzhandler');
}

if (($_GET['view'] ?? '') === 'developer-error') {
    ?>
    <section class="markos-developer-error" role="alert" aria-live="assertive">
        <div class="markos-developer-error-card">
            <span class="markos-developer-error-eyebrow">MARKOS SYSTEM / ACCESS RESTRICTION</span>
            <span class="markos-developer-error-icon" aria-hidden="true">
                <i class="fa-solid fa-triangle-exclamation"></i>
            </span>
            <p class="markos-developer-error-status">SYSTEM NAVIGATION PAUSED</p>
            <h1>Developer Options Detected</h1>
            <p>
                Developer mode is OFF. Close your browser's developer options
                to resume navigation of the system.
            </p>
        </div>
    </section>
    <?php
    return;
}

if (($_GET['view'] ?? '') === 'mobile') {
    ?>
    <!-- Mobile / Unsupported Screen Notice -->
    <div class="device-notice-card">
        <div class="device-notice-topline">
            <span class="device-brand">
                <i class="fa-solid fa-microchip"></i>
                <span class="device-brand-name">MARKOS SYSTEM</span>
            </span>

            <span class="device-status">
                <span class="device-status-dot"></span>
                DISPLAY RESTRICTION
            </span>
        </div>

        <div class="device-notice-content">
            <div class="device-notice-icon">
                <div class="device-icon-ring ring-primary"></div>
                <div class="device-icon-ring ring-secondary"></div>

                <div class="device-icon-core">
                    <i class="fa-solid fa-desktop"></i>
                </div>
            </div>

            <span class="device-notice-label">
                SYSTEM REQUIREMENTS <span>/ 001</span>
            </span>

            <h1>
                MOBILE VIEW
                <span>NOT YET SUPPORTED</span>
            </h1>

            <div class="device-notice-divider">
                <span></span>
            </div>

            <p class="device-notice-message">
                This portfolio is optimized for desktop and larger screens.
                Mobile viewing is not currently supported.
            </p>

            <div class="device-recommendation">
                <div class="recommendation-icon">
                    <i class="fa-solid fa-laptop"></i>
                </div>

                <div class="recommendation-content">
                    <strong>RECOMMENDED EXPERIENCE</strong>
                    <span>
                        Please access this portfolio using a desktop or laptop
                        for the best viewing experience.
                    </span>
                </div>
            </div>
        </div>

        <div class="device-notice-bottomline">
            <span>MARKOS / PERSONAL PORTFOLIO</span>
            <span class="device-build"><?= e('BUILD.' . str_pad((string) BUILD_NUMBER, 4, '0', STR_PAD_LEFT)) ?></span>
        </div>
    </div>
    <?php
    return;
}
?>

<section class="os-access" id="osAccess" aria-label="MARKOS system standby">
    <div class="access-grid" aria-hidden="true"></div>

    <div class="access-topline">
        <span data-no-markos-branding><i class="fa-solid fa-microchip"></i> MARKOS / PERSONAL COMPUTING ENVIRONMENT</span>
        <span data-no-markos-branding><?= e(buildVersionLabel()) ?> <b class="access-live-dot"></b> STANDBY</span>
    </div>

    <div class="access-center" id="standbyPanel">
        <div class="access-emblem">
            <span class="emblem-ring ring-a"></span>
            <span class="emblem-ring ring-b"></span>
            <span class="emblem-core"><i class="fa-solid fa-terminal"></i></span>
        </div>

        <div class="access-kicker" id="accessKicker">PERSONAL COMPUTING ENVIRONMENT</div>
        <h1 class="access-wordmark">MARK<span>OS</span></h1>
        <p class="access-description" id="accessDescription">An interactive portfolio showcasing Mark Chito Anteja’s work in PHP, Python, database systems, AI integration, networking and IT solutions. Initialize to explore.</p>

        <div class="access-state" id="accessState">
            <span class="state-indicator"></span>
            SYSTEM STANDBY <span class="state-divider">/</span> READY FOR INITIALIZATION
        </div>

        <button type="button" class="initialize-button" id="initializeSystem">
            <span class="button-icon"><i class="fa-solid fa-power-off"></i></span>
            <span>INITIALIZE SYSTEM</span>
            <i class="fa-solid fa-arrow-right button-arrow"></i>
        </button>

        <div class="boot-sequence" id="bootSequence" hidden aria-live="polite">
            <div class="boot-sequence-heading">
                <span>MARKOS KERNEL STARTUP</span>
                <b id="bootPercent">00%</b>
            </div>
            <div class="boot-sequence-track"><span id="bootProgress"></span></div>
            <div class="boot-sequence-output" id="bootSequenceOutput"></div>
            <div class="boot-sequence-status" id="bootSequenceStatus">WAITING FOR USER INITIALIZATION</div>
        </div>

        <div class="access-footnote" id="accessFootnote">
            <span>PUBLIC PORTFOLIO INTERFACE</span>
            <span>ASYNC MODULE LOADING</span>
            <span>MARKOS KERNEL</span>
        </div>
    </div>

    <div class="access-bottomline">
        <span data-no-markos-branding>MARKOS KERNEL INTERFACE</span>
        <span>INTERACTIVE DIGITAL PROFILE</span>
        <span id="accessClock">--:--:--</span>
    </div>
</section>

<canvas id="matrixCanvas" aria-hidden="true"></canvas>

<div class="bg-glows" aria-hidden="true">
    <div class="orb orb-1"></div>
    <div class="orb orb-2"></div>
</div>

<main class="terminal-main container-fluid">
    <div class="terminal-layout">

        <aside class="terminal-sidebar">
            <section class="shell-window" aria-label="Interactive portfolio terminal">
                <div class="shell-topbar">
                    <div class="window-controls">
                        <i></i>
                        <i></i>
                        <i></i>
                    </div>

                    <span class="shell-title">mark@markos: ~</span>

                    <span class="shell-live">
                        <span class="status-dot"></span>
                        ONLINE
                    </span>
                </div>

                <div class="shell-screen">
                    <div class="shell-session-label">
                        TERMINAL SESSION
                        <span>portfolio shell</span>
                    </div>

                    <div class="boot-output" id="bootOutput" aria-live="polite">
                        <div class="boot-line">
                            <span class="terminal-muted">[ OK ]</span>
                            Portfolio environment initialized.
                        </div>

                        <div class="boot-line">
                            <span class="terminal-muted">[ OK ]</span>
                            Database connection established.
                        </div>

                        <div class="boot-line">
                            <span class="terminal-muted">[ READY ]</span>
                            Shell session started.
                        </div>

                        <div class="welcome-line">
                            Type
                            <button type="button" class="inline-command" data-command="help">help</button>
                            to see available commands.
                        </div>
                    </div>

                    <div class="command-input-row">
                        <label for="commandInput">
                            <span class="prompt-user">mark@markos</span>
                            <span class="prompt-path">:~$</span>
                        </label>

                        <input type="text" id="commandInput" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type a Linux command..." aria-label="Enter a terminal command">

                        <button type="button" id="runCommand" aria-label="Execute command">
                            <i class="fa-solid fa-arrow-right"></i>
                        </button>
                    </div>

                    <div class="input-hint">
                        ENTER execute
                        <span>·</span>
                        ↑ ↓ history
                        <span>·</span>
                        TAB suggestions
                    </div>
                </div>
            </section>

            <section class="quick-command-panel">
                <div class="quick-panel-heading">
                    <span>COMMAND SHORTCUTS</span>
                    <!-- <button type="button" class="palette-open-trigger" id="openCommandPalette">
                        <kbd>CTRL</kbd> + <kbd>ALT</kbd> + <kbd>K</kbd>
                    </button> -->
                </div>

                <div class="command-suggestions">
                    <button type="button" class="command-chip" data-command="browser /var/www/html/home.html">
                        <i class="fa-solid fa-house"></i>
                        <span><b>HOME</b><small>Open homepage</small></span>
                    </button>

                    <button type="button" class="command-chip" data-command="browser /var/www/html/about.html">
                        <i class="fa-regular fa-user"></i>
                        <span><b>ABOUT</b><small>View my profile</small></span>
                    </button>

                    <button type="button" class="command-chip" data-command="browser /var/www/html/skills.html">
                        <i class="fa-solid fa-code"></i>
                        <span><b>SKILLS</b><small>Technical expertise</small></span>
                    </button>

                    <button type="button" class="command-chip" data-command="browser /var/www/html/projects.html">
                        <i class="fa-solid fa-folder-open"></i>
                        <span><b>PROJECTS</b><small>Explore projects</small></span>
                    </button>

                    <button type="button" class="command-chip" data-command="browser /var/www/html/journey.html">
                        <i class="fa-solid fa-route"></i>
                        <span><b>JOURNEY</b><small>Professional journey</small></span>
                    </button>

                    <button type="button" class="command-chip" data-command="browser /var/www/html/contact.html">
                        <i class="fa-regular fa-paper-plane"></i>
                        <span><b>CONTACT</b><small>Get in touch</small></span>
                    </button>

                    <button type="button" class="command-chip" data-command="launch ai">
                        <i class="fa-solid fa-robot"></i>
                        <span><b>AI ASSISTANT</b><small>Chat with my AI</small></span>
                    </button>

                    <button type="button" class="command-chip" data-command="browser /var/www/html/cv.html">
                        <i class="fa-solid fa-file-pdf"></i>
                        <span><b>SHOW MY CV</b><small>View my CV</small></span>
                    </button>
                </div>
            </section>
        </aside>

        <section class="output-panel" aria-label="Terminal output">
            <div class="output-topbar">
                <div>
                    <span class="status-dot"></span>
                    <span class="output-title">STANDARD OUTPUT</span>
                </div>

                <span class="output-path" id="outputPath">/home/mark</span>
            </div>

            <section class="result-area" id="resultArea" aria-live="polite" aria-atomic="false">

                <div class="result-placeholder standby-screen" id="resultPlaceholder" hidden>
                    <div class="standby-topline">
                        <span><i class="fa-solid fa-terminal" aria-hidden="true"></i> MARKOS SHELL</span>
                        <span class="standby-state"><i class="fa-solid fa-circle" aria-hidden="true"></i> READY</span>
                    </div>

                    <div class="standby-main">
                        <div class="placeholder-icon" aria-hidden="true">
                            <i class="fa-solid fa-terminal"></i>
                        </div>

                        <div class="standby-message">
                            <span class="standby-eyebrow">SESSION RESET / TTY 0</span>
                            <strong>Terminal cleared.</strong>
                            <p>Select a command below or type one in the terminal to continue.</p>
                        </div>
                    </div>

                    <div class="standby-command-area">
                        <span class="standby-command-heading">SELECT A COMMAND TO CONTINUE</span>

                        <div class="standby-command-grid">
                            <button type="button" class="standby-command" data-command="help">
                                <code>help</code>
                                <span>Browse available commands</span>
                                <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                            </button>
                            <button type="button" class="standby-command" data-command="ls -la">
                                <code>ls -la</code>
                                <span>Explore the workspace</span>
                                <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                            </button>
                            <button type="button" class="standby-command" data-command="neofetch">
                                <code>neofetch</code>
                                <span>View system information</span>
                                <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                            </button>
                        </div>
                    </div>

                    <div class="standby-footer">
                        <span><i class="fa-solid fa-circle" aria-hidden="true"></i> ALL SYSTEMS OPERATIONAL</span>
                        <span class="standby-prompt">mark@markos:~$ <b aria-hidden="true">_</b></span>
                    </div>
                </div>

                <div id="standardOutput" class="standard-output-view" hidden aria-live="polite">
                    <div class="standard-output-heading">
                        <div>
                            <span class="standard-output-indicator"></span>
                            <strong>COMMAND RESULT</strong>
                        </div>
                        <span class="standard-output-label">STDOUT</span>
                    </div>

                    <pre id="standardOutputText" class="standard-output-text"></pre>
                </div>

                <div id="preparationLog" class="preparation-log" hidden></div>

                <div id="pageContent" class="page-content" hidden></div>

                <div id="resultLoader" class="result-loader" hidden aria-live="polite">
                    <div class="result-loader-panel">
                        <div class="result-loader-emblem">
                            <span></span>
                            <i class="fa-solid fa-microchip"></i>
                        </div>

                        <strong>MARKOS SYSTEM</strong>
                        <small>LOADING ENVIRONMENT</small>

                        <div class="result-loader-track"><span></span></div>

                        <p id="resultLoaderMessage">Resolving requested module...</p>

                        <div class="result-loader-meta">
                            <span>MODULE</span>
                            <b id="resultLoaderPage">HOME</b>
                            <span class="result-loader-live">PROCESSING</span>
                        </div>
                    </div>
                </div>
            </section>
        </section>
    </div>
</main>

<div class="screen-flash" id="screenFlash" aria-hidden="true"></div>

<div
    class="project-image-viewer"
    id="projectImageViewer"
    aria-hidden="true"
    data-fallback-src="<?= e(rtrim(BASE_URL, '/') . '/' . PROJECT_IMAGE_PLACEHOLDER . '?v=' . BUILD_NUMBER) ?>"
    hidden
>
    <button
        type="button"
        class="project-image-viewer-backdrop"
        data-gallery-close
        aria-label="Close project image viewer"
        tabindex="-1"
    ></button>

    <section
        class="project-image-viewer-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="projectImageViewerTitle"
        tabindex="-1"
    >
        <header class="project-image-viewer-header">
            <div class="project-image-viewer-heading">
                <span class="section-index">PROJECT ARCHIVE / IMAGE VIEWER</span>
                <h2 id="projectImageViewerTitle"></h2>
            </div>

            <div class="project-image-viewer-actions">
                <span
                    class="project-image-viewer-counter"
                    id="projectImageViewerCounter"
                    aria-live="polite"
                ></span>
                <button
                    type="button"
                    class="project-image-viewer-close"
                    data-gallery-close
                    aria-label="Close image viewer"
                    title="Close image viewer (Escape)"
                >
                    <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                </button>
            </div>
        </header>

        <div class="project-image-viewer-stage" id="projectImageViewerStage">
            <button
                type="button"
                class="project-image-viewer-nav project-image-viewer-previous"
                id="projectImageViewerPrevious"
                aria-label="Previous project image"
                title="Previous image (Left Arrow)"
            >
                <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
            </button>

            <img
                class="project-image-viewer-image"
                id="projectImageViewerImage"
                alt=""
                decoding="async"
                data-fallback-src="<?= e(rtrim(BASE_URL, '/') . '/' . PROJECT_IMAGE_PLACEHOLDER . '?v=' . BUILD_NUMBER) ?>"
            >

            <p class="project-image-viewer-unavailable" id="projectImageViewerUnavailable" hidden>
                This project image could not be displayed.
            </p>

            <button
                type="button"
                class="project-image-viewer-nav project-image-viewer-next"
                id="projectImageViewerNext"
                aria-label="Next project image"
                title="Next image (Right Arrow)"
            >
                <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
            </button>
        </div>

        <footer class="project-image-viewer-footer">
            <span>ESC TO CLOSE</span>
            <span>← / → TO BROWSE</span>
            <span>SWIPE TO BROWSE</span>
        </footer>
    </section>
</div>

<div
    class="markos-command-palette"
    id="markosCommandPalette"
    role="presentation"
    aria-hidden="true"
    hidden
>
    <div class="markos-command-backdrop" data-palette-close></div>

    <section
        class="markos-command-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="markosCommandTitle"
        aria-describedby="markosCommandDescription"
    >
        <header class="markos-command-header">
            <div class="markos-command-brand">
                <span class="markos-command-emblem" aria-hidden="true">
                    <i class="fa-solid fa-terminal"></i>
                </span>
                <div>
                    <span class="markos-command-eyebrow">MARKOS / DEVELOPER TOOLS</span>
                    <h2 id="markosCommandTitle">Command Palette</h2>
                </div>
            </div>

            <div class="markos-command-header-actions">
                <span class="markos-dev-status" id="markosDeveloperStatus">
                    <i class="fa-solid fa-circle" aria-hidden="true"></i>
                    DEV MODE OFF
                </span>
                <button
                    type="button"
                    class="markos-command-close"
                    id="closeCommandPalette"
                    aria-label="Close command palette"
                    title="Close palette"
                >
                    <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                </button>
            </div>
        </header>

        <p class="markos-command-description" id="markosCommandDescription">
            Run website-only controls. This palette does not open or control browser Developer Tools.
        </p>

        <label class="markos-command-input-wrap" for="markosCommandInput">
            <span class="markos-command-prompt" aria-hidden="true">&gt;</span>
            <input
                id="markosCommandInput"
                type="text"
                autocomplete="off"
                autocapitalize="off"
                spellcheck="false"
                placeholder="Type a command, e.g. system help"
                aria-autocomplete="list"
                aria-controls="markosCommandSuggestions"
            >
            <kbd class="markos-command-escape">ESC</kbd>
        </label>

        <div
            class="markos-command-suggestions"
            id="markosCommandSuggestions"
            role="listbox"
            aria-label="Command suggestions"
        ></div>

        <div
            class="markos-command-output"
            id="markosCommandOutput"
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            aria-label="Command results"
        >
            <p class="markos-command-output-hint">Try <code>system help</code> to browse available controls.</p>
        </div>

        <footer class="markos-command-footer">
            <span><kbd>↑</kbd><kbd>↓</kbd> suggestions / history</span>
            <span><kbd>ENTER</kbd> run</span>
            <span><kbd>ESC</kbd> close</span>
        </footer>
    </section>
</div>

<div class="markos-dev-badge" id="markosDeveloperBadge" hidden>
    <i class="fa-solid fa-code" aria-hidden="true"></i>
    DEVELOPER MODE
</div>

<aside class="markos-debug-panel" id="markosDebugPanel" aria-label="MARKOS debug interface" hidden>
    <header>
        <div>
            <span class="markos-debug-eyebrow">WEBSITE DIAGNOSTICS</span>
            <strong><i class="fa-solid fa-bug" aria-hidden="true"></i> Debug Interface</strong>
        </div>
        <button type="button" id="closeMarkosDebugPanel" aria-label="Close debug interface">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
    </header>
    <dl>
        <div><dt>Current page</dt><dd id="markosDebugPage">N/A</dd></div>
        <div><dt>Viewport</dt><dd id="markosDebugViewport">N/A</dd></div>
        <div><dt>Network</dt><dd id="markosDebugNetwork">N/A</dd></div>
        <div><dt>Theme / Motion</dt><dd id="markosDebugTheme">N/A</dd></div>
        <div><dt>Sound</dt><dd id="markosDebugSound">N/A</dd></div>
    </dl>
    <section class="markos-build-monitor" id="markosBuildMonitor" aria-label="System build monitor">
        <header>
            <div>
                <span class="markos-build-eyebrow">SYSTEM BUILD MONITOR</span>
                <strong id="markosBuildDisplay">Loading build information</strong>
            </div>
            <span class="markos-build-status" id="markosBuildMonitorStatus" data-state="unknown">CHECKING</span>
        </header>
        <dl class="markos-build-metadata">
            <div><dt>Application</dt><dd id="markosBuildApplication">N/A</dd></div>
            <div><dt>Semantic version</dt><dd id="markosBuildVersion">N/A</dd></div>
            <div><dt>Build number</dt><dd id="markosBuildNumber">N/A</dd></div>
            <div><dt>Build identifier</dt><dd id="markosBuildId">N/A</dd></div>
            <div><dt>Last build</dt><dd id="markosBuildTimestamp">N/A</dd></div>
            <div><dt>Last modified file</dt><dd id="markosBuildLastFile">N/A</dd></div>
            <div><dt>Build reason</dt><dd id="markosBuildReason">N/A</dd></div>
            <div><dt>Total builds</dt><dd id="markosBuildTotal">N/A</dd></div>
            <div><dt>Files changed</dt><dd id="markosBuildFileCount">N/A</dd></div>
            <div><dt>Change categories</dt><dd id="markosBuildCategories">N/A</dd></div>
        </dl>
        <div class="markos-build-history">
            <strong>BUILD HISTORY</strong>
            <ol id="markosBuildHistory" aria-live="polite">
                <li>Loading recorded builds...</li>
            </ol>
        </div>
    </section>
    <p>Website state only. No form values, credentials, or browser tools are inspected.</p>
</aside>

<div class="markos-inspect-overlay" id="markosInspectOverlay" aria-hidden="true" hidden>
    <div class="markos-inspect-badge">
        <i class="fa-solid fa-crosshairs" aria-hidden="true"></i>
        INSPECTION MODE <span>Click an element · ESC exits</span>
    </div>
    <div class="markos-inspect-frame" id="markosInspectFrame"></div>
    <div class="markos-inspect-label" id="markosInspectLabel"></div>
</div>