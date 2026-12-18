$(document).ready(function () {
    "use strict";

    /* =========================================================
   PROJECT CARD — FLIP SOUND EFFECT
========================================================= */

    (function () {
        "use strict";

        const flipSound = new Audio("assets/audio/flip-card.mp3");

        flipSound.preload = "auto";
        flipSound.volume = 0.45;

        let lastFlipTime = 0;

        function playFlipSound() {
            const now = Date.now();

            // Prevent repeated playback from rapid hover events.
            if (now - lastFlipTime < 250) return;

            lastFlipTime = now;

            flipSound.currentTime = 0;

            flipSound.play().catch(() => {
                // Ignore browser autoplay restrictions.
            });
        }

        // Flip forward when hovering.
        $(document).on(
            "mouseenter",
            ".project-flip-container",
            playFlipSound
        );

        // Flip backward when leaving.
        $(document).on(
            "mouseleave",
            ".project-flip-container",
            playFlipSound
        );

    })();

    /*
    |--------------------------------------------------------------------------
    | AI PROMPT BUTTON STATE
    |--------------------------------------------------------------------------
    */

    function setAIPromptButtonsDisabled(disabled) {

        $(".ai-prompt-list button")
            .prop("disabled", disabled)
            .toggleClass("disabled", disabled)
            .attr("aria-disabled", disabled ? "true" : "false");

    }

    /*
    |--------------------------------------------------------------------------
    | MARKOS AI — LIVE MESSAGE TIMESTAMPS
    |--------------------------------------------------------------------------
    */

    (function () {
        "use strict";

        const TIMESTAMP_SELECTOR = ".ai-response-source";

        function formatAITimestamp(timestamp) {
            const date = new Date(Number(timestamp));
            const now = new Date();

            if (Number.isNaN(date.getTime())) {
                return "";
            }

            const elapsed = Math.max(0, now.getTime() - date.getTime());

            const seconds = Math.floor(elapsed / 1000);
            const minutes = Math.floor(elapsed / 60000);

            // Less than one minute
            if (minutes < 1) {
                return "Just now";
            }

            // Between one and 59 minutes
            if (minutes < 60) {
                return minutes === 1
                    ? "1 minute ago"
                    : `${minutes} minutes ago`;
            }

            const sameDay =
                date.getFullYear() === now.getFullYear() &&
                date.getMonth() === now.getMonth() &&
                date.getDate() === now.getDate();

            // Same day: show local time
            if (sameDay) {
                return new Intl.DateTimeFormat("en-PH", {
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: true
                }).format(date).toLowerCase();
            }

            // Previous seven days: show weekday and time
            if (elapsed < 7 * 24 * 60 * 60 * 1000) {
                return new Intl.DateTimeFormat("en-PH", {
                    weekday: "long",
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: true
                }).format(date);
            }

            // Older messages: show complete date and time
            return new Intl.DateTimeFormat("en-PH", {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
                hour12: true
            }).format(date);
        }

        function updateAITimestamps() {
            document.querySelectorAll(TIMESTAMP_SELECTOR).forEach(element => {
                const timestamp = element.dataset.timestamp;

                if (!timestamp) {
                    return;
                }

                const formatted = formatAITimestamp(timestamp);

                if (formatted && element.textContent !== formatted) {
                    element.textContent = formatted;
                }
            });
        }

        // Update immediately
        updateAITimestamps();

        // Keep timestamps updated while the page remains open
        setInterval(updateAITimestamps, 15000);

        // Make the updater available to the chat handler
        window.updateAITimestamps = updateAITimestamps;
        window.formatAITimestamp = formatAITimestamp;

    })();

    // =========================================================
    // 0. APPLICATION ROOT LOADER
    // =========================================================

    const root = $("#root");

    if (!root.length) {
        console.error("MARKOS: Application root #root was not found.");
        return;
    }

    // Load root.php before initializing application features.
    $.ajax({
        url: "root.php",
        method: "GET",
        dataType: "html",
        cache: false,
        timeout: 20000
    })

        .done(function (html) {

            if (!html || !html.trim()) {
                showRootError("The application template is empty.");
                return;
            }

            // Inject the application interface.
            root.html(html);

            // Initialize all application features after injection.
            initializeMarkOS();

        })

        .fail(function (xhr, status, error) {

            console.error("MARKOS: Application loading failed.", {
                status: xhr.status,
                error: status,
                message: error,
                response: xhr.responseText
            });

            showRootError("Unable to load the MARKOS application.");

        });

    // =========================================================
    // APPLICATION LOADING ERROR
    // =========================================================

    function showRootError(message) {

        root.html(`
            <main class="container py-5 text-center">
                <div class="mb-3">
                    <i class="fa-solid fa-triangle-exclamation fa-3x"></i>
                </div>

                <h2>MARKOS SYSTEM ERROR</h2>

                <p>${message}</p>

                <a href="index.php" class="btn btn-outline-info">
                    Retry
                </a>
            </main>
        `);

    }

    // =========================================================
    // MAIN APPLICATION
    // All existing JavaScript belongs inside this function.
    // =========================================================

    function initializeMarkOS() {
        "use strict";


        /* =========================================================
           MARKOS — COPY EMAIL ADDRESS
        ========================================================= */

        $(document)
            .off("click.contactCopy", ".contact-copy-button")
            .on("click.contactCopy", ".contact-copy-button", async function () {

                const button = $(this);
                const email = String(button.attr("data-copy") || "").trim();
                const icon = button.find("i");

                if (!email || button.data("copying")) return;

                const originalIcon = icon.attr("class");
                const originalTitle = button.attr("title");

                button.data("copying", true);

                // Clipboard fallback for HTTP / unsupported browsers.
                function fallbackCopy(text) {

                    const textarea = document.createElement("textarea");

                    textarea.value = text;
                    textarea.setAttribute("readonly", "");
                    textarea.style.position = "fixed";
                    textarea.style.left = "-9999px";
                    textarea.style.top = "0";
                    textarea.style.opacity = "0";

                    document.body.appendChild(textarea);

                    textarea.focus();
                    textarea.select();
                    textarea.setSelectionRange(0, textarea.value.length);

                    let successful = false;

                    try {
                        successful = document.execCommand("copy");
                    } catch (error) {
                        successful = false;
                    }

                    textarea.remove();

                    return successful;
                }

                try {

                    let copied = false;

                    // Try modern Clipboard API first.
                    if (navigator.clipboard && window.isSecureContext) {

                        try {
                            await navigator.clipboard.writeText(email);
                            copied = true;
                        } catch (error) {
                            copied = false;
                        }
                    }

                    // Use fallback if Clipboard API is unavailable.
                    if (!copied) {
                        copied = fallbackCopy(email);
                    }

                    if (!copied) {
                        throw new Error("Clipboard operation failed.");
                    }

                    // Success appearance.
                    icon.attr("class", "fa-solid fa-check");

                    button
                        .addClass("copied")
                        .attr({
                            title: "Email copied!",
                            "aria-label": "Email address copied"
                        });

                    if (typeof flashData === "function") {
                        flashData("Email address copied successfully.", "success");
                    }

                    // Restore original appearance.
                    setTimeout(function () {

                        icon.attr("class", originalIcon || "fa-regular fa-copy");

                        button
                            .removeClass("copied")
                            .attr({
                                title: originalTitle || "Copy email address",
                                "aria-label": "Copy email address"
                            });

                        button.removeData("copying");

                    }, 1800);

                } catch (error) {

                    console.error("MARKOS Clipboard Error:", error);

                    button.removeData("copying");

                    if (typeof flashData === "function") {
                        flashData("Unable to copy email address.", "error");
                    } else {
                        alert("Unable to copy email address.");
                    }
                }
            });

        /* =========================================================
        MARKOS — CONTACT FORM FEEDBACK ANIMATION
        ========================================================= */

        let contactFeedbackTimer = null;

        function showContactFeedback(type, message) {

            const feedback = $("#contactFormFeedback");

            if (!feedback.length) return;

            clearTimeout(contactFeedbackTimer);

            feedback
                .stop(true, true)
                .prop("hidden", false)
                .removeClass("success error")
                .addClass(type)
                .text(message)
                .css({
                    display: "block",
                    opacity: 0
                })
                .animate({
                    opacity: 1
                }, 300);

            contactFeedbackTimer = setTimeout(function () {

                feedback.animate({
                    opacity: 0
                }, 500, function () {

                    feedback
                        .hide()
                        .prop("hidden", true)
                        .css("opacity", "");

                });

            }, 3000);
        }

        /* =========================================================
           MARKOS — CONTACT FORM AJAX SUBMISSION
        ========================================================= */


        $(document)
            .off("submit.contactForm", "#contactMessageForm")
            .on("submit.contactForm", "#contactMessageForm", function (event) {

                event.preventDefault();

                const form = $(this);
                const formElement = form[0];

                const button = form.find("#contactSubmitButton");
                const feedback = form.find("#contactFormFeedback");
                const submitText = button.find(".contact-submit-text");
                const icon = button.find("> i");

                if (form.data("processing")) return;

                if (!formElement.checkValidity()) {
                    formElement.reportValidity();
                    return;
                }

                const originalText = submitText.text();
                const originalIcon = icon.attr("class") || "";

                const originalStates = [];

                form.find("input, textarea, select, button").each(function () {
                    originalStates.push({
                        element: this,
                        disabled: this.disabled
                    });
                });

                const formData = form.serialize();

                form.data("processing", true);

                form.find("input, textarea, select, button")
                    .prop("disabled", true);

                button.addClass("is-loading");

                submitText.text("Transmitting...");

                icon.attr("class", "fa-solid fa-spinner fa-spin ms-2");

                // Clear previous notification timer.
                clearTimeout(contactFeedbackTimer);

                feedback
                    .stop(true, true)
                    .hide()
                    .prop("hidden", true)
                    .removeClass("success error")
                    .css("opacity", "");

                $.ajax({
                    url: form.attr("action"),
                    method: "POST",
                    data: formData,
                    dataType: "json",
                    timeout: 30000,

                    success: function (response) {

                        if (!response || response.success !== true) {

                            showContactFeedback(
                                "error",
                                response?.message || "Unable to submit your message."
                            );

                            return;
                        }

                        // Update CSRF token.
                        if (response.csrf_token) {
                            form.find('[name="csrf_token"]')
                                .val(response.csrf_token);
                        }

                        // Reset form and character counter.
                        formElement.reset();

                        $("#contactMessageCount")
                            .text("0 / 5000")
                            .removeClass("limit-reached");

                        // Display animated success notification.
                        showContactFeedback("success", response.message);

                        if (typeof flashData === "function") {
                            flashData(
                                "Your message has been submitted successfully.",
                                "success"
                            );
                        }
                    },

                    error: function (xhr, textStatus) {

                        let errorMessage =
                            xhr.responseJSON?.message ||
                            "A server error occurred. Please try again later.";

                        if (textStatus === "timeout") {
                            errorMessage =
                                "The request timed out. Please check your connection and try again.";
                        }

                        if (textStatus === "parsererror") {
                            errorMessage =
                                "The server returned an invalid response. Please check the server logs.";
                        }

                        showContactFeedback("error", errorMessage);
                    },

                    complete: function (xhr) {

                        // Restore original disabled states.
                        originalStates.forEach(function (item) {
                            item.element.disabled = item.disabled;
                        });

                        // Restore button.
                        button.removeClass("is-loading");

                        submitText.text(originalText);

                        icon.attr("class", originalIcon);

                        // Handle expired CSRF session.
                        if (xhr.status === 419) {
                            button.prop("disabled", true);
                            submitText.text("Refresh required");
                        }

                        form.removeData("processing");
                    }
                });
            });


        /* =========================================================
           MARKOS — CONTACT FORM CHARACTER COUNTER
        ========================================================= */

        $(document)
            .off("input.contactCounter", "#contactMessageForm textarea[name='message']")
            .on("input.contactCounter", "#contactMessageForm textarea[name='message']", function () {

                const textarea = this;
                const maxLength = 5000;

                // Enforce maximum character limit.
                if (textarea.value.length > maxLength) {
                    textarea.value = textarea.value.substring(0, maxLength);
                }

                // Calculate current character count.
                const currentLength = textarea.value.length;

                // Update counter.
                $("#contactMessageCount").text(
                    currentLength + " / " + maxLength
                );

                // Update visual state.
                $("#contactMessageCount")
                    .toggleClass("limit-reached", currentLength >= maxLength);

            });

        /* =========================================================
           INITIALIZE CONTACT FORM CHARACTER COUNTER
        ========================================================= */

        function updateContactMessageCounter() {

            const textarea = document.querySelector(
                "#contactMessageForm textarea[name='message']"
            );

            if (!textarea) return;

            const currentLength = textarea.value.length;

            $("#contactMessageCount").text(
                currentLength + " / 5000"
            );

            $("#contactMessageCount")
                .toggleClass("limit-reached", currentLength >= 5000);
        }

        $(document).ready(function () {
            updateContactMessageCounter();
        });

        /* =========================================================
        CONTACT — SMOOTH SCROLL WITHOUT URL HASH
        ========================================================= */

        $(document)
            .off("click.contactScroll", ".js-contact-scroll")
            .on("click.contactScroll", ".js-contact-scroll", function (event) {

                event.preventDefault();

                const target = document.getElementById("contactMessage");

                if (!target) return;

                target.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

            });

        // =========================================================
        // 1. CONFIGURATION
        // =========================================================

        const CONFIG = {
            pageEndpoint: "api/page.php",
            storageMuteKey: "portfolio_hacker_sfx_muted",
            typingSpeed: 25,
            typingDelay: 120,
            commandDelay: 350,
            matrix: {
                fontSize: 16,
                interval: 50,
                color: "#38bdf8",
                background: "rgba(3, 7, 18, 0.08)"
            }
        };

        // =========================================================
        // 2. DOM ELEMENTS
        // =========================================================

        const elements = {
            canvas: document.getElementById("matrixCanvas"),
            commandInput: $("#commandInput"),
            runCommand: $("#runCommand"),
            bootOutput: $("#bootOutput"),
            preparationLog: $("#preparationLog"),
            pageContent: $("#pageContent"),
            resultArea: $("#resultArea"),
            resultPlaceholder: $("#resultPlaceholder"),
            standardOutput: $("#standardOutput"),
            standardOutputText: $("#standardOutputText"),
            outputPath: $("#outputPath"),
            year: $("#year"),
            resultLoader: $("#resultLoader"),
            bootSequenceOutput: $("#bootSequenceOutput")
        };

        // =========================================================
        // 3. APPLICATION STATE
        // =========================================================

        const state = {
            currentDirectory: "/home/mark",
            commandHistory: [],
            historyIndex: 0,
            requestToken: 0,
            typingInterval: null,
            executionTimers: [],
            activeRequest: null,
            loadingMessageTimer: null,
            loadingHideTimer: null,
            matrixInterval: null,
            bootTimers: [],
            bootStarted: false
        };

        // =========================================================
        // 4. VIRTUAL LINUX ENVIRONMENT
        // =========================================================

        const SYSTEM = {
            user: "mark",
            hostname: "markos",
            home: "/home/mark",
            shell: "/bin/bash",
            kernel: "6.8.0-markos-generic",
            architecture: "x86_64",
            distro: "MARKOS GNU/Linux",
            version: "1.0",
            uptime: "up 2 hours, 14 minutes",
            groups: ["mark", "users", "sudo", "developers"]
        };

        const FILES = {
            "/etc/os-release": [
                'NAME="MARKOS GNU/Linux"',
                'VERSION="1.0 (Portfolio Edition)"',
                'ID=markos',
                'ID_LIKE=debian',
                'PRETTY_NAME="MARKOS GNU/Linux 1.0"',
                'HOME_URL="https://example.com"',
                'ANSI_COLOR="0;36"',
                'LOGO=markos'
            ].join("\n"),

            "/etc/hostname": "markos",
            "/etc/issue": "MARKOS GNU/Linux 1.0 \\n \\l",

            "/etc/passwd": [
                "root:x:0:0:root:/root:/bin/bash",
                "mark:x:1000:1000:Mark:/home/mark:/bin/bash",
                "www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin"
            ].join("\n"),

            "/etc/group": [
                "root:x:0:",
                "users:x:100:",
                "sudo:x:27:mark",
                "developers:x:1001:mark"
            ].join("\n"),

            "/home/mark/.bashrc": [
                "# ~/.bashrc",
                "export USER=mark",
                "export HOME=/home/mark",
                "export SHELL=/bin/bash",
                "export TERM=xterm-256color",
                "alias ll='ls -lah'",
                "alias cls='clear'"
            ].join("\n"),

            "/home/mark/.profile": [
                "# ~/.profile",
                "if [ -n \"$BASH_VERSION\" ]; then",
                "    . ~/.bashrc",
                "fi"
            ].join("\n"),

            "/var/log/syslog": [
                "Dec 16 08:00:01 markos systemd[1]: System startup complete.",
                "Dec 16 08:00:03 markos systemd[1]: Started user session.",
                "Dec 16 08:00:04 markos kernel: Initializing virtual environment.",
                "Dec 16 08:00:05 markos systemd[1]: Portfolio services initialized."
            ].join("\n"),

            "/var/log/auth.log": [
                "Dec 16 08:00:01 markos login: Session opened for user mark.",
                "Dec 16 08:00:02 markos systemd: User session initialized."
            ].join("\n"),

            "/home/mark/README.md": [
                "# MARKOS",
                "",
                "Welcome to MARKOS GNU/Linux Portfolio Environment.",
                "",
                "This is an interactive Linux-style portfolio shell.",
                "",
                "Available directories:",
                "- about.txt",
                "- skills.txt",
                "- projects/",
                "- journey.log",
                "- contact.sh"
            ].join("\n"),

            "/home/mark/about.txt": [
                "MARK CHITO ANTEJA",
                "=================",
                "",
                "Web Developer | Software Engineer",
                "",
                "Welcome to my interactive portfolio.",
                "Use the Linux shell to explore my background,",
                "technical skills, projects, and professional journey.",
                "",
                "Run: cat skills.txt",
                "Run: tree projects/",
                "Run: cat journey.log"
            ].join("\n"),

            "/home/mark/skills.txt": [
                "TECHNICAL SKILLS",
                "================",
                "",
                "Web Development",
                "  PHP, HTML, CSS, JavaScript, jQuery, Bootstrap",
                "",
                "Programming",
                "  Python, JavaScript, PHP",
                "",
                "Database",
                "  MySQL, MariaDB, SQLite",
                "",
                "Networking",
                "  TCP/IP, Router Configuration, MikroTik",
                "",
                "Tools",
                "  Git, VS Code, XAMPP, Linux"
            ].join("\n"),

            "/home/mark/journey.log": [
                "PROFESSIONAL JOURNEY",
                "====================",
                "",
                "Education",
                "  Bachelor of Science in Information Technology",
                "",
                "Professional Development",
                "  Web Development",
                "  Software Engineering",
                "  Networking and IT Services",
                "",
                "Certifications and Qualifications",
                "  Civil Service Examination - Passed"
            ].join("\n"),

            "/home/mark/contact.sh": [
                "#!/bin/bash",
                "# MARKOS contact information",
                "",
                'echo "Contact through the portfolio contact page."'
            ].join("\n"),

            // Virtual application executable.
            // This is a simulated executable, not a real shell program.
            "/usr/bin/markos-ai": [
                "#!/bin/bash",
                "# MARKOS AI Application",
                "# Application launcher: MARKOS AI Assistant",
                "# Virtual executable managed by the MARKOS shell."
            ].join("\n"),

            // Virtual website resources.
            "/var/www/html/home.html": "<!-- MARKOS home page resource -->",
            "/var/www/html/about.html": "<!-- MARKOS about page resource -->",
            "/var/www/html/skills.html": "<!-- MARKOS skills page resource -->",
            "/var/www/html/projects.html": "<!-- MARKOS projects page resource -->",
            "/var/www/html/journey.html": "<!-- MARKOS journey page resource -->",
            "/var/www/html/contact.html": "<!-- MARKOS contact page resource -->",
            "/var/www/html/ai.html": "<!-- MARKOS AI Assistant resource -->",
            "/var/www/html/cv.html": "<!-- MARKOS CV viewer resource -->"
        };

        const DIRECTORIES = [
            "/",
            "/bin",
            "/boot",
            "/dev",
            "/etc",
            "/home",
            "/home/mark",
            "/home/mark/projects",
            "/home/mark/.config",
            "/home/mark/.local",
            "/lib",
            "/media",
            "/mnt",
            "/opt",
            "/proc",
            "/root",
            "/run",
            "/sbin",
            "/srv",
            "/sys",
            "/tmp",
            "/usr",
            "/usr/bin",
            "/usr/local",
            "/var",
            "/var/log",
            "/var/www",
            "/var/www/html"
        ];

        const WEB_ROOT = "/var/www/html";

        const WEB_PAGES = {
            "home.html": "home",
            "about.html": "about",
            "skills.html": "skills",
            "projects.html": "projects",
            "journey.html": "journey",
            "contact.html": "contact",
            "ai.html": "ai",
            "cv.html": "cv"
        };

        const PORTFOLIO_PAGES = {
            "index.html": "home",
            "home.html": "home",
            "about.txt": "about",
            "about.html": "about",
            "skills.txt": "skills",
            "skills.html": "skills",
            "projects.html": "projects",
            "journey.log": "journey",
            "journey.html": "journey",
            "contact.sh": "contact",
            "contact.html": "contact",
            "ai.html": "ai",
            "cv.html": "cv"
        };

        // =========================================================
        // 5. AUDIO ENGINE
        // =========================================================

        const AUDIO_CONFIG = {
            basePath: "assets/audio/",
            volume: 0.88,
            pools: {
                "ui-click": 3,
                "keyboard": 4,
                "command-execute": 2,
                "system-boot": 1
            }
        };

        const EXCLUSIVE_EFFECTS = [
            "command-execute",
            "system-boot"
        ];

        function loadMutePreference() {
            try {
                return localStorage.getItem(CONFIG.storageMuteKey) === "true";
            } catch (_) {
                return false;
            }
        }

        const sound = {
            enabled: !loadMutePreference(),
            unlocked: false,
            lastKeyTick: 0,
            clips: {},
            volume: AUDIO_CONFIG.volume
        };

        function initializeAudio() {
            Object.keys(AUDIO_CONFIG.pools).forEach(function (name) {
                sound.clips[name] = [];

                for (let i = 0; i < AUDIO_CONFIG.pools[name]; i++) {
                    const audio = new Audio(
                        AUDIO_CONFIG.basePath + name + ".mp3"
                    );

                    audio.preload = "auto";
                    audio.volume = sound.volume;

                    sound.clips[name].push(audio);
                }
            });
        }

        function unlockAudio() {
            sound.unlocked = true;
        }

        function playClip(name, options = {}) {
            if (!sound.enabled || !sound.unlocked) return;

            const pool = sound.clips[name];

            if (!pool || !pool.length) return;

            let audio = pool.find(item => item.paused || item.ended);

            if (!audio) {
                if (!options.restart) return;

                audio = pool[0];
                audio.pause();
            }

            try {
                audio.currentTime = 0;

                audio.volume = options.volume !== undefined
                    ? options.volume
                    : sound.volume;

                const promise = audio.play();

                if (promise && typeof promise.catch === "function") {
                    promise.catch(function () { });
                }
            } catch (_) { }
        }

        function stopExclusiveEffects(exceptName = null) {
            EXCLUSIVE_EFFECTS.forEach(function (name) {
                if (name === exceptName) return;

                (sound.clips[name] || []).forEach(function (audio) {
                    audio.pause();
                    audio.currentTime = 0;
                });
            });
        }

        function playExclusiveEffect(name, options = {}) {
            if (!EXCLUSIVE_EFFECTS.includes(name)) {
                playClip(name, options);
                return;
            }

            stopExclusiveEffects(name);
            playClip(name, { ...options, restart: true });
        }

        function playKeyTick() {
            if (!sound.enabled || !sound.unlocked) return;

            const now = performance.now();

            if (now - sound.lastKeyTick < 85) return;

            sound.lastKeyTick = now;

            playClip("keyboard", { volume: 0.62 });
        }

        function playSound(name) {
            if (name === "click" || name === "keyboard") {
                playClip(name === "click" ? "ui-click" : "keyboard");
            } else if (name === "run") {
                playExclusiveEffect("command-execute");
            } else {
                playClip(name);
            }
        }

        function stopAllAudio() {
            Object.values(sound.clips).forEach(pool => {
                pool.forEach(audio => {
                    audio.pause();
                    audio.currentTime = 0;
                });
            });
        }

        function syncSoundButtonUI() {
            const button = document.getElementById("soundToggle");

            if (!button) return;

            button.classList.toggle("is-muted", !sound.enabled);

            button.setAttribute(
                "aria-pressed",
                sound.enabled ? "true" : "false"
            );

            button.innerHTML = sound.enabled
                ? '<i class="fa-solid fa-volume-high"></i><span>SFX ON</span>'
                : '<i class="fa-solid fa-volume-xmark"></i><span>SFX OFF</span>';
        }

        function initializeCommandPalette() {
            const palette = document.getElementById("markosCommandPalette");
            const input = document.getElementById("markosCommandInput");
            const suggestions = document.getElementById("markosCommandSuggestions");
            const output = document.getElementById("markosCommandOutput");
            const developerStatus = document.getElementById("markosDeveloperStatus");
            const developerBadge = document.getElementById("markosDeveloperBadge");
            const debugPanel = document.getElementById("markosDebugPanel");
            const inspectOverlay = document.getElementById("markosInspectOverlay");
            const inspectFrame = document.getElementById("markosInspectFrame");
            const inspectLabel = document.getElementById("markosInspectLabel");

            if (
                !palette ||
                !input ||
                !suggestions ||
                !output ||
                palette.dataset.initialized === "true"
            ) {
                return;
            }

            palette.dataset.initialized = "true";

            const preferenceKeys = {
                developer: "markos_developer_mode",
                animations: "markos_ui_animations",
                theme: "markos_ui_theme"
            };

            function readPreference(key, fallback) {
                try {
                    return localStorage.getItem(key) || fallback;
                } catch (error) {
                    console.warn("MARKOS: Unable to read a UI preference.", error);
                    return fallback;
                }
            }

            function savePreference(key, value) {
                try {
                    localStorage.setItem(key, value);
                } catch (error) {
                    console.warn("MARKOS: Unable to save a UI preference.", error);
                }
            }

            const paletteState = {
                developer: readPreference(preferenceKeys.developer, "off") === "on",
                debug: false,
                inspect: false,
                animations: readPreference(preferenceKeys.animations, "on") !== "off",
                theme: readPreference(preferenceKeys.theme, "dark") === "light"
                    ? "light"
                    : "dark",
                history: [],
                historyIndex: 0,
                visibleSuggestions: [],
                selectedSuggestion: -1,
                previousFocus: null,
                closeTimer: null
            };

            const usageByNamespace = {
                dev: "dev <enable|disable|status>",
                developer: "dev <enable|disable|status>",
                debug: "debug <enable|disable|status>",
                diagnostics: "debug <enable|disable|status>",
                inspect: "inspect <enable|disable|status>",
                inspection: "inspect <enable|disable|status>",
                ui: "ui <animations|sounds|theme> <on|off|dark|light>",
                interface: "ui <animations|sounds|theme> <on|off|dark|light>",
                system: "system <info|status|help|clear>",
                sys: "system <info|status|help|clear>"
            };

            function currentPage() {
                const outputPath = document.getElementById("outputPath");
                const page = outputPath ? outputPath.textContent.trim() : "";

                return page || window.location.pathname || "/";
            }

            function updateDebugPanel() {
                const pageNode = document.getElementById("markosDebugPage");
                const viewportNode = document.getElementById("markosDebugViewport");
                const networkNode = document.getElementById("markosDebugNetwork");
                const themeNode = document.getElementById("markosDebugTheme");
                const soundNode = document.getElementById("markosDebugSound");

                if (pageNode) pageNode.textContent = currentPage();

                if (viewportNode) {
                    viewportNode.textContent =
                        window.innerWidth + " × " + window.innerHeight;
                }

                if (networkNode) {
                    networkNode.textContent = navigator.onLine ? "ONLINE" : "OFFLINE";
                }

                if (themeNode) {
                    themeNode.textContent =
                        paletteState.theme.toUpperCase() +
                        " / " +
                        (paletteState.animations ? "MOTION ON" : "MOTION OFF");
                }

                if (soundNode) {
                    soundNode.textContent = sound.enabled ? "ON" : "OFF";
                }
            }

            function updateDeveloperStatus() {
                if (developerStatus) {
                    developerStatus.classList.toggle(
                        "is-enabled",
                        paletteState.developer
                    );
                    developerStatus.innerHTML =
                        '<i class="fa-solid fa-circle" aria-hidden="true"></i> ' +
                        (paletteState.developer ? "DEV MODE ON" : "DEV MODE OFF");
                }

                if (developerBadge) {
                    developerBadge.hidden = !paletteState.developer;
                }
            }

            function setDeveloperMode(enabled) {
                paletteState.developer = enabled;
                savePreference(
                    preferenceKeys.developer,
                    enabled ? "on" : "off"
                );

                if (!enabled) {
                    setInspectionMode(false);
                    setDebugMode(false);
                }

                document.body.classList.toggle("markos-dev-mode", enabled);
                updateDeveloperStatus();
            }

            function setDebugMode(enabled) {
                paletteState.debug = enabled;

                if (debugPanel) {
                    debugPanel.hidden = !enabled;
                }

                document.body.classList.toggle("markos-debug-enabled", enabled);
                updateDebugPanel();
            }

            function inspectableElement(target) {
                if (!(target instanceof Element)) return null;
                if (target === document.body || target === document.documentElement) {
                    return null;
                }

                const ignored = target.closest(
                    "#markosCommandPalette, #markosDebugPanel, " +
                    "#markosInspectOverlay, #markosDeveloperBadge"
                );

                return ignored ? null : target;
            }

            function describeElement(element) {
                const tagName = element.tagName.toLowerCase();
                const classNames = Array.from(element.classList).slice(0, 3);
                const selector = "<" + tagName +
                    (element.id ? "#" + element.id : "") +
                    (classNames.length ? "." + classNames.join(".") : "") +
                    ">";
                const bounds = element.getBoundingClientRect();

                return selector + " · " +
                    Math.round(bounds.width) + " × " +
                    Math.round(bounds.height) + " px";
            }

            function moveInspectionFrame(event) {
                const element = inspectableElement(event.target);

                if (!element || !inspectFrame || !inspectLabel) return;

                const bounds = element.getBoundingClientRect();
                const labelWidth = Math.min(420, window.innerWidth - 24);
                const left = Math.max(
                    12,
                    Math.min(bounds.left, window.innerWidth - labelWidth - 12)
                );
                const top = Math.max(12, bounds.top - 34);

                inspectFrame.style.left = bounds.left + "px";
                inspectFrame.style.top = bounds.top + "px";
                inspectFrame.style.width = bounds.width + "px";
                inspectFrame.style.height = bounds.height + "px";
                inspectLabel.style.left = left + "px";
                inspectLabel.style.top = top + "px";
                inspectLabel.textContent = describeElement(element);
            }

            function selectInspectedElement(event) {
                const element = inspectableElement(event.target);

                if (!element || !inspectLabel) return;

                event.preventDefault();
                event.stopPropagation();
                event.stopImmediatePropagation();

                inspectLabel.textContent = "SELECTED · " + describeElement(element);
            }

            function setInspectionMode(enabled) {
                if (paletteState.inspect === enabled) return;

                paletteState.inspect = enabled;

                if (inspectOverlay) {
                    inspectOverlay.hidden = !enabled;
                    inspectOverlay.setAttribute(
                        "aria-hidden",
                        enabled ? "false" : "true"
                    );
                }

                if (enabled) {
                    document.addEventListener(
                        "pointermove",
                        moveInspectionFrame,
                        true
                    );
                    document.addEventListener(
                        "click",
                        selectInspectedElement,
                        true
                    );
                } else {
                    document.removeEventListener(
                        "pointermove",
                        moveInspectionFrame,
                        true
                    );
                    document.removeEventListener(
                        "click",
                        selectInspectedElement,
                        true
                    );

                    if (inspectFrame) {
                        inspectFrame.removeAttribute("style");
                    }

                    if (inspectLabel) {
                        inspectLabel.textContent = "";
                        inspectLabel.removeAttribute("style");
                    }
                }

                updateDebugPanel();
            }

            function setAnimations(enabled) {
                paletteState.animations = enabled;
                document.body.classList.toggle(
                    "markos-no-animations",
                    !enabled
                );
                savePreference(
                    preferenceKeys.animations,
                    enabled ? "on" : "off"
                );
                updateDebugPanel();
            }

            function setSounds(enabled) {
                sound.enabled = enabled;

                try {
                    localStorage.setItem(
                        CONFIG.storageMuteKey,
                        enabled ? "false" : "true"
                    );
                } catch (error) {
                    console.warn("MARKOS: Unable to save the sound preference.", error);
                }

                if (!enabled) {
                    stopAllAudio();
                }

                syncSoundButtonUI();
                updateDebugPanel();
            }

            function setTheme(theme) {
                paletteState.theme = theme;
                document.body.classList.toggle(
                    "markos-theme-light",
                    theme === "light"
                );
                savePreference(preferenceKeys.theme, theme);
                updateDebugPanel();
            }

            function success(message) {
                return { level: "SUCCESS", message: message };
            }

            function information(message) {
                return { level: "INFO", message: message };
            }

            const commands = [
                {
                    syntax: "dev enable",
                    aliases: ["developer enable", "dev on", "developer on"],
                    description: "Enable MARKOS developer mode.",
                    run: function () {
                        if (paletteState.developer) {
                            return information("Developer mode is already enabled.");
                        }

                        setDeveloperMode(true);
                        return success(
                            "Developer mode enabled. Website context-menu and supported shortcut restrictions are disabled; inspection and debugging tools are available."
                        );
                    }
                },
                {
                    syntax: "dev disable",
                    aliases: ["developer disable", "dev off", "developer off"],
                    description: "Disable MARKOS developer mode.",
                    run: function () {
                        if (!paletteState.developer) {
                            return information("Developer mode is already disabled.");
                        }

                        setDeveloperMode(false);
                        return success(
                            "Developer mode disabled. Website context-menu and supported shortcut restrictions are active."
                        );
                    }
                },
                {
                    syntax: "dev status",
                    aliases: ["developer status", "dev state"],
                    description: "Show developer-mode status.",
                    run: function () {
                        return information(
                            "Developer mode: " +
                            (paletteState.developer ? "ENABLED" : "DISABLED") +
                            ". Website restrictions: " +
                            (paletteState.developer ? "INACTIVE" : "ACTIVE") +
                            ". Browser controls may remain accessible."
                        );
                    }
                },
                {
                    syntax: "debug enable",
                    aliases: ["diagnostics enable", "debug on", "diagnostics on"],
                    description: "Show the website diagnostics panel.",
                    run: function () {
                        if (!paletteState.developer) {
                            return {
                                level: "ERROR",
                                message: "Developer mode is disabled. Run 'dev enable' first."
                            };
                        }

                        setDebugMode(true);
                        return success("Website debugging interface enabled.");
                    }
                },
                {
                    syntax: "debug disable",
                    aliases: ["diagnostics disable", "debug off", "diagnostics off"],
                    description: "Hide the website diagnostics panel.",
                    run: function () {
                        setDebugMode(false);
                        return success("Website debugging interface disabled.");
                    }
                },
                {
                    syntax: "debug status",
                    aliases: ["diagnostics status", "debug state"],
                    description: "Show website debugging status.",
                    run: function () {
                        return information(
                            "Website debugging: " +
                            (paletteState.debug ? "ENABLED" : "DISABLED") +
                            ". Browser Developer Tools are not controlled."
                        );
                    }
                },
                {
                    syntax: "inspect enable",
                    aliases: ["inspection enable", "inspect on", "inspection on"],
                    description: "Enable the in-page element inspection overlay.",
                    run: function () {
                        if (!paletteState.developer) {
                            return {
                                level: "ERROR",
                                message: "Developer mode is disabled. Run 'dev enable' before enabling inspection."
                            };
                        }

                        setInspectionMode(true);
                        return success(
                            "Website inspection overlay activated. Click an element to inspect its tag, classes, and dimensions."
                        );
                    }
                },
                {
                    syntax: "inspect disable",
                    aliases: ["inspection disable", "inspect off", "inspection off"],
                    description: "Disable the in-page element inspection overlay.",
                    run: function () {
                        setInspectionMode(false);
                        return success("Website inspection overlay deactivated.");
                    }
                },
                {
                    syntax: "inspect status",
                    aliases: ["inspection status", "inspect state"],
                    description: "Show inspection-overlay status.",
                    run: function () {
                        return information(
                            "Website inspection: " +
                            (paletteState.inspect ? "ENABLED" : "DISABLED") +
                            ". It does not expose form values or browser tools."
                        );
                    }
                },
                {
                    syntax: "ui animations on",
                    aliases: ["ui animation on", "ui motion on", "ui animations enable"],
                    description: "Enable website animations.",
                    run: function () {
                        setAnimations(true);
                        return success("Website animations enabled.");
                    }
                },
                {
                    syntax: "ui animations off",
                    aliases: ["ui animation off", "ui motion off", "ui animations disable"],
                    description: "Disable website animations.",
                    run: function () {
                        setAnimations(false);
                        return success("Website animations disabled.");
                    }
                },
                {
                    syntax: "ui sounds on",
                    aliases: ["ui sound on", "ui audio on"],
                    description: "Enable MARKOS sound effects.",
                    run: function () {
                        setSounds(true);
                        return success("MARKOS sound effects enabled.");
                    }
                },
                {
                    syntax: "ui sounds off",
                    aliases: ["ui sound off", "ui audio off"],
                    description: "Disable MARKOS sound effects.",
                    run: function () {
                        setSounds(false);
                        return success("MARKOS sound effects disabled.");
                    }
                },
                {
                    syntax: "ui theme dark",
                    aliases: ["theme dark", "ui dark"],
                    description: "Switch the MARKOS workspace to dark theme.",
                    run: function () {
                        setTheme("dark");
                        return success("Dark workspace theme applied.");
                    }
                },
                {
                    syntax: "ui theme light",
                    aliases: ["theme light", "ui light"],
                    description: "Switch the MARKOS workspace to light theme.",
                    run: function () {
                        setTheme("light");
                        return success("Light workspace theme applied.");
                    }
                },
                {
                    syntax: "system info",
                    aliases: ["sys info", "info"],
                    description: "Show safe browser and page information.",
                    run: function () {
                        const userAgent = navigator.userAgent || "";
                        let browserName = "Other browser";

                        if (/Edg\//.test(userAgent)) {
                            browserName = "Microsoft Edge";
                        } else if (/Firefox\//.test(userAgent)) {
                            browserName = "Mozilla Firefox";
                        } else if (/Chrome\//.test(userAgent)) {
                            browserName = "Google Chrome";
                        } else if (/Safari\//.test(userAgent)) {
                            browserName = "Safari";
                        }

                        return information([
                            "Browser: " + browserName,
                            "Page: " + currentPage(),
                            "Origin: " + window.location.origin,
                            "Viewport: " + window.innerWidth + " × " + window.innerHeight,
                            "Language: " + (navigator.language || "N/A"),
                            "Connection: " + (navigator.onLine ? "online" : "offline")
                        ].join("\n"));
                    }
                },
                {
                    syntax: "system status",
                    aliases: ["sys status", "status"],
                    description: "Show MARKOS developer and UI states.",
                    run: function () {
                        return information([
                            "Developer mode: " + (paletteState.developer ? "ON" : "OFF"),
                            "Debug interface: " + (paletteState.debug ? "ON" : "OFF"),
                            "Inspection overlay: " + (paletteState.inspect ? "ON" : "OFF"),
                            "Animations: " + (paletteState.animations ? "ON" : "OFF"),
                            "Sounds: " + (sound.enabled ? "ON" : "OFF"),
                            "Theme: " + paletteState.theme.toUpperCase()
                        ].join("\n"));
                    }
                },
                {
                    syntax: "system help",
                    aliases: ["sys help", "help"],
                    description: "List available palette commands.",
                    run: function () {
                        return information(
                            "AVAILABLE WEBSITE COMMANDS\n" +
                            commands.map(function (command) {
                                return command.syntax.padEnd(22) + command.description;
                            }).join("\n")
                        );
                    }
                },
                {
                    syntax: "system clear",
                    aliases: ["sys clear", "clear"],
                    description: "Clear command-palette output.",
                    run: function () {
                        output.replaceChildren();
                        return success("Command-palette output cleared.");
                    }
                }
            ];

            const commandByName = new Map();

            commands.forEach(function (command) {
                commandByName.set(command.syntax, command);
                command.aliases.forEach(function (alias) {
                    commandByName.set(alias, command);
                });
            });

            function clearOutputHint() {
                const hint = output.querySelector(".markos-command-output-hint");

                if (hint) {
                    hint.remove();
                }
            }

            function appendFeedback(commandText, result) {
                clearOutputHint();

                const entry = document.createElement("div");
                entry.className = "markos-command-entry";

                const commandLine = document.createElement("div");
                commandLine.className = "markos-command-echo";
                commandLine.textContent = "> " + commandText;

                const response = document.createElement("pre");
                response.className =
                    "markos-command-result is-" + result.level.toLowerCase();
                response.textContent = "[" + result.level + "] " + result.message;

                entry.append(commandLine, response);
                output.appendChild(entry);

                while (output.children.length > 24) {
                    output.firstElementChild.remove();
                }

                output.scrollTop = output.scrollHeight;
            }

            function renderSuggestions() {
                const query = input.value.trim().toLowerCase();
                const quickCommands = [
                    "system help",
                    "dev status",
                    "debug status",
                    "inspect status",
                    "ui animations off",
                    "ui sounds off",
                    "ui theme dark",
                    "system info"
                ];

                let matches = commands.filter(function (command) {
                    const candidates = [command.syntax].concat(command.aliases);

                    return !query || candidates.some(function (candidate) {
                        return candidate.startsWith(query);
                    });
                });

                if (!query) {
                    matches = quickCommands.map(function (syntax) {
                        return commandByName.get(syntax);
                    }).filter(Boolean);
                }

                paletteState.visibleSuggestions = matches.slice(0, 8);

                if (
                    paletteState.selectedSuggestion >=
                    paletteState.visibleSuggestions.length
                ) {
                    paletteState.selectedSuggestion = -1;
                }

                suggestions.replaceChildren();

                paletteState.visibleSuggestions.forEach(function (command, index) {
                    const option = document.createElement("button");
                    option.type = "button";
                    option.id = "markosCommandSuggestion" + index;
                    option.className = "markos-command-suggestion";
                    option.dataset.paletteCommand = command.syntax;
                    option.setAttribute("role", "option");
                    option.setAttribute(
                        "aria-selected",
                        index === paletteState.selectedSuggestion ? "true" : "false"
                    );

                    const syntax = document.createElement("code");
                    syntax.textContent = command.syntax;

                    const description = document.createElement("span");
                    description.textContent = command.description;

                    const arrow = document.createElement("i");
                    arrow.className = "fa-solid fa-arrow-turn-down";
                    arrow.setAttribute("aria-hidden", "true");

                    option.append(syntax, description, arrow);
                    suggestions.appendChild(option);
                });

                if (paletteState.selectedSuggestion >= 0) {
                    input.setAttribute(
                        "aria-activedescendant",
                        "markosCommandSuggestion" +
                        paletteState.selectedSuggestion
                    );
                } else {
                    input.removeAttribute("aria-activedescendant");
                }
            }

            function executePaletteCommand(rawCommand) {
                const commandText = String(rawCommand || "").trim();

                if (!commandText) {
                    appendFeedback("", {
                        level: "ERROR",
                        message: "Enter a command. Type 'system help' for available commands."
                    });
                    return;
                }

                const normalized = commandText
                    .toLowerCase()
                    .replace(/\s+/g, " ");
                const command = commandByName.get(normalized);
                let result;

                paletteState.history.push(commandText);
                paletteState.historyIndex = paletteState.history.length;

                if (command) {
                    result = command.run();
                    updateDebugPanel();
                } else {
                    const namespace = normalized.split(" ")[0];
                    const usage = usageByNamespace[namespace];

                    result = {
                        level: "ERROR",
                        message: usage
                            ? "Unknown command '" + commandText + "'. Usage: " +
                                usage + ". Type 'system help' for available commands."
                            : "Unknown command. Type 'system help' for available commands."
                    };
                }

                appendFeedback(commandText, result);
                input.value = "";
                paletteState.selectedSuggestion = -1;
                renderSuggestions();
                input.focus();

                if (command && command.syntax === "inspect enable") {
                    window.setTimeout(closePalette, 450);
                }
            }

            function openPalette() {
                if (!palette.hidden) {
                    window.clearTimeout(paletteState.closeTimer);
                    palette.classList.add("is-open");
                    input.focus();
                    return;
                }

                paletteState.previousFocus = document.activeElement;
                palette.hidden = false;
                palette.setAttribute("aria-hidden", "false");
                renderSuggestions();

                window.requestAnimationFrame(function () {
                    palette.classList.add("is-open");
                    input.focus();
                });
            }

            function closePalette() {
                if (palette.hidden) return;

                window.clearTimeout(paletteState.closeTimer);
                palette.classList.remove("is-open");
                palette.setAttribute("aria-hidden", "true");

                paletteState.closeTimer = window.setTimeout(function () {
                    if (palette.classList.contains("is-open")) return;

                    palette.hidden = true;

                    const previousFocus = paletteState.previousFocus;
                    if (
                        previousFocus &&
                        previousFocus !== document.body &&
                        previousFocus.isConnected &&
                        typeof previousFocus.focus === "function"
                    ) {
                        previousFocus.focus();
                    }
                }, 220);
            }

            function isEditableTarget(target) {
                if (!(target instanceof Element)) return false;

                return Boolean(target.closest(
                    "input, textarea, select, [contenteditable=''], " +
                    "[contenteditable='true'], [role='textbox']"
                ));
            }

            function moveHistory(direction) {
                if (!paletteState.history.length) return false;

                if (direction < 0) {
                    paletteState.historyIndex = Math.max(
                        0,
                        paletteState.historyIndex - 1
                    );
                } else {
                    paletteState.historyIndex = Math.min(
                        paletteState.history.length,
                        paletteState.historyIndex + 1
                    );
                }

                input.value = paletteState.historyIndex === paletteState.history.length
                    ? ""
                    : paletteState.history[paletteState.historyIndex];
                paletteState.selectedSuggestion = -1;
                renderSuggestions();
                input.setSelectionRange(input.value.length, input.value.length);
                return true;
            }

            function handlePaletteKeydown(event) {
                const paletteIsVisible = !palette.hidden;

                if (paletteIsVisible) {
                    if (event.key === "Escape") {
                        event.preventDefault();
                        closePalette();

                        if (paletteState.inspect) {
                            setInspectionMode(false);
                        }

                        return;
                    }

                    if (event.target !== input) return;

                    if (event.key === "Enter") {
                        event.preventDefault();

                        const selected = paletteState.visibleSuggestions[
                            paletteState.selectedSuggestion
                        ];

                        executePaletteCommand(
                            selected ? selected.syntax : input.value
                        );
                        return;
                    }

                    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                        event.preventDefault();

                        const direction = event.key === "ArrowDown" ? 1 : -1;
                        const queryIsEmpty = input.value.trim() === "";
                        const historyActive =
                            paletteState.historyIndex <
                            paletteState.history.length;

                        if (
                            (event.key === "ArrowUp" &&
                                (queryIsEmpty || historyActive)) ||
                            (event.key === "ArrowDown" && historyActive)
                        ) {
                            moveHistory(direction);
                            return;
                        }

                        if (paletteState.visibleSuggestions.length) {
                            const count = paletteState.visibleSuggestions.length;
                            const current = paletteState.selectedSuggestion;

                            paletteState.selectedSuggestion = current < 0
                                ? (direction > 0 ? 0 : count - 1)
                                : (current + direction + count) % count;

                            renderSuggestions();
                        }
                    }

                    return;
                }

                if (
                    event.key === "Escape" &&
                    paletteState.inspect
                ) {
                    event.preventDefault();
                    setInspectionMode(false);
                    return;
                }

                if (
                    event.key.toLowerCase() === "k" &&
                    event.ctrlKey &&
                    event.altKey &&
                    !event.shiftKey &&
                    !event.metaKey &&
                    !isEditableTarget(event.target)
                ) {
                    event.preventDefault();
                    openPalette();
                }
            }

            function isDeveloperToolsShortcut(event) {
                const key = event.key.toLowerCase();

                return key === "f12" ||
                    (
                        event.ctrlKey &&
                        event.shiftKey &&
                        (key === "i" || key === "j" || key === "c")
                    );
            }

            function handleRestrictedKeydown(event) {
                if (paletteState.developer) return;

                if (
                    event.ctrlKey &&
                    event.altKey &&
                    !event.shiftKey &&
                    !event.metaKey &&
                    event.key.toLowerCase() === "k"
                ) {
                    return;
                }

                if (!isDeveloperToolsShortcut(event)) return;

                event.preventDefault();
                event.stopPropagation();
                event.stopImmediatePropagation();
            }

            function handleRestrictedContextMenu(event) {
                if (!paletteState.developer) {
                    event.preventDefault();
                }
            }

            document.body.classList.toggle(
                "markos-no-animations",
                !paletteState.animations
            );
            document.body.classList.toggle(
                "markos-theme-light",
                paletteState.theme === "light"
            );
            setDeveloperMode(paletteState.developer);
            updateDeveloperStatus();
            updateDebugPanel();
            renderSuggestions();

            document
                .getElementById("openCommandPalette")
                ?.addEventListener("click", openPalette);

            document
                .getElementById("closeCommandPalette")
                ?.addEventListener("click", closePalette);

            document
                .getElementById("closeMarkosDebugPanel")
                ?.addEventListener("click", function () {
                    setDebugMode(false);
                });

            palette.addEventListener("click", function (event) {
                if (
                    event.target === palette ||
                    (event.target instanceof Element &&
                        event.target.closest("[data-palette-close]"))
                ) {
                    closePalette();
                }
            });

            input.addEventListener("input", function () {
                paletteState.historyIndex = paletteState.history.length;
                paletteState.selectedSuggestion = -1;
                renderSuggestions();
            });

            suggestions.addEventListener("click", function (event) {
                if (!(event.target instanceof Element)) return;

                const option = event.target.closest("[data-palette-command]");
                if (!option) return;

                executePaletteCommand(option.dataset.paletteCommand);
            });

            window.addEventListener(
                "keydown",
                handlePaletteKeydown,
                true
            );
            window.addEventListener(
                "keydown",
                handleRestrictedKeydown,
                true
            );
            window.addEventListener(
                "contextmenu",
                handleRestrictedContextMenu,
                true
            );

            window.addEventListener("resize", updateDebugPanel);
            window.addEventListener("online", updateDebugPanel);
            window.addEventListener("offline", updateDebugPanel);

            const outputPath = document.getElementById("outputPath");
            if (outputPath && "MutationObserver" in window) {
                const pageObserver = new MutationObserver(updateDebugPanel);
                pageObserver.observe(outputPath, {
                    childList: true,
                    characterData: true,
                    subtree: true
                });
            }
        }

        // =========================================================
        // 6. MATRIX BACKGROUND
        // =========================================================

        function initializeMatrix() {
            const canvas = elements.canvas;

            if (!canvas) return;

            const ctx = canvas.getContext("2d");

            if (!ctx) return;

            const fontSize = CONFIG.matrix.fontSize;

            let drops = [];
            let width = 0;
            let height = 0;

            function resize() {
                const ratio = Math.min(window.devicePixelRatio || 1, 2);

                width = window.innerWidth;
                height = window.innerHeight;

                canvas.width = width * ratio;
                canvas.height = height * ratio;

                canvas.style.width = width + "px";
                canvas.style.height = height + "px";

                ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

                drops = Array.from(
                    { length: Math.floor(width / fontSize) },
                    () => 1
                );
            }

            function draw() {
                ctx.fillStyle = CONFIG.matrix.background;
                ctx.fillRect(0, 0, width, height);

                ctx.fillStyle = CONFIG.matrix.color;
                ctx.font = fontSize + "px monospace";

                drops.forEach(function (position, index) {
                    ctx.fillText(
                        Math.random() > 0.5 ? "1" : "0",
                        index * fontSize,
                        position * fontSize
                    );

                    if (
                        position * fontSize > height &&
                        Math.random() > 0.975
                    ) {
                        drops[index] = 0;
                    }

                    drops[index]++;
                });
            }

            resize();

            window.addEventListener("resize", resize);

            if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                state.matrixInterval = setInterval(
                    draw,
                    CONFIG.matrix.interval
                );
            }
        }

        // =========================================================
        // 7. TERMINAL DISPLAY
        // =========================================================

        function escapeHTML(value) {
            return $("<div>").text(String(value)).html();
        }

        // =========================================================
        // MARKDOWN RESPONSE FORMATTER
        // =========================================================

        function formatAIResponse(response) {

            if (typeof response !== "string" || !response.trim()) {
                return '<p class="ai-empty-response">No response was generated.</p>';
            }

            // -----------------------------------------------------
            // FALLBACK IF MARKDOWN LIBRARIES ARE UNAVAILABLE
            // -----------------------------------------------------

            if (
                typeof marked === "undefined" ||
                typeof DOMPurify === "undefined"
            ) {

                console.error("MARKOS AI: Markdown libraries are unavailable.");

                return (
                    '<div class="ai-response-content">' +
                    '<p class="ai-plain-response">' +
                    escapeHTML(response).replace(/\n/g, "<br>") +
                    '</p>' +
                    '</div>'
                );
            }

            try {

                // -------------------------------------------------
                // MARKDOWN PARSING
                // -------------------------------------------------

                const rawHTML = marked.parse(response, {
                    gfm: true,
                    breaks: true,
                    pedantic: false
                });

                // -------------------------------------------------
                // SANITIZE GENERATED HTML
                // -------------------------------------------------

                const cleanHTML = DOMPurify.sanitize(rawHTML, {
                    USE_PROFILES: {
                        html: true
                    },

                    FORBID_TAGS: [
                        "script",
                        "iframe",
                        "object",
                        "embed",
                        "form",
                        "input",
                        "textarea",
                        "style"
                    ],

                    FORBID_ATTR: [
                        "onerror",
                        "onclick",
                        "onload",
                        "onmouseover",
                        "onfocus"
                    ]
                });

                // -------------------------------------------------
                // BUILD FORMATTED RESPONSE DOM
                // -------------------------------------------------

                const template = document.createElement("template");

                template.innerHTML = cleanHTML;

                const fragment = template.content;

                // -------------------------------------------------
                // HEADINGS
                // -------------------------------------------------

                fragment.querySelectorAll("h1, h2, h3, h4, h5, h6")
                    .forEach(function (heading) {

                        heading.classList.add("ai-response-heading");

                        heading.classList.add(
                            "ai-heading-" + heading.tagName.toLowerCase()
                        );
                    });

                // -------------------------------------------------
                // PARAGRAPHS
                // -------------------------------------------------

                fragment.querySelectorAll("p").forEach(function (paragraph) {

                    paragraph.classList.add("ai-response-paragraph");

                });

                // -------------------------------------------------
                // LISTS
                // -------------------------------------------------

                fragment.querySelectorAll("ul, ol").forEach(function (list) {

                    list.classList.add("ai-response-list");

                });

                // -------------------------------------------------
                // BLOCKQUOTES
                // -------------------------------------------------

                fragment.querySelectorAll("blockquote")
                    .forEach(function (quote) {

                        quote.classList.add("ai-response-quote");

                    });

                // -------------------------------------------------
                // TABLES
                // -------------------------------------------------

                fragment.querySelectorAll("table").forEach(function (table) {

                    table.classList.add("ai-response-table");

                    const wrapper = document.createElement("div");

                    wrapper.className = "ai-table-wrapper";

                    table.parentNode.insertBefore(wrapper, table);

                    wrapper.appendChild(table);

                });

                // -------------------------------------------------
                // LINKS
                // -------------------------------------------------

                fragment.querySelectorAll("a").forEach(function (link) {

                    const href = link.getAttribute("href") || "";

                    // Only allow safe URL protocols.
                    const safeURL = /^(https?:|mailto:|\/|#)/i.test(href);

                    if (!safeURL) {

                        link.removeAttribute("href");

                    } else if (/^https?:/i.test(href)) {

                        link.setAttribute("target", "_blank");

                        link.setAttribute("rel", "noopener noreferrer");

                    }

                    link.classList.add("ai-response-link");

                });

                // -------------------------------------------------
                // INLINE CODE
                // -------------------------------------------------

                fragment.querySelectorAll("code").forEach(function (code) {

                    if (!code.closest("pre")) {

                        code.classList.add("ai-inline-code");

                    }

                });

                // -------------------------------------------------
                // CODE BLOCKS
                // -------------------------------------------------

                fragment.querySelectorAll("pre").forEach(function (pre) {

                    const code = pre.querySelector("code");

                    if (!code) return;

                    const languageClass = Array.from(code.classList)
                        .find(function (className) {
                            return className.startsWith("language-");
                        });

                    const language = languageClass
                        ? languageClass.replace("language-", "")
                        : "CODE";

                    const wrapper = document.createElement("div");

                    wrapper.className = "ai-code-wrapper";

                    // Code header.
                    const header = document.createElement("div");

                    header.className = "ai-code-header";

                    const languageLabel = document.createElement("span");

                    languageLabel.className = "ai-code-language";

                    languageLabel.textContent = language.toUpperCase();

                    // Copy button.
                    const copyButton = document.createElement("button");

                    copyButton.type = "button";

                    copyButton.className = "ai-code-copy";

                    copyButton.setAttribute("data-copy-code", "");

                    copyButton.innerHTML =
                        '<i class="fa-regular fa-copy"></i>' +
                        '<span>Copy</span>';

                    header.appendChild(languageLabel);

                    header.appendChild(copyButton);

                    // Insert wrapper around the code block.
                    pre.parentNode.insertBefore(wrapper, pre);

                    wrapper.appendChild(header);

                    wrapper.appendChild(pre);

                    pre.classList.add("ai-code-block");

                    // Optional syntax highlighting.
                    if (
                        typeof hljs !== "undefined" &&
                        typeof hljs.highlightElement === "function"
                    ) {

                        try {
                            hljs.highlightElement(code);
                        } catch (error) {
                            console.warn(
                                "MARKOS AI: Syntax highlighting failed.",
                                error
                            );
                        }
                    }

                });

                // -------------------------------------------------
                // HORIZONTAL RULES
                // -------------------------------------------------

                fragment.querySelectorAll("hr").forEach(function (hr) {

                    hr.classList.add("ai-response-divider");

                });

                // -------------------------------------------------
                // RETURN FINAL HTML
                // -------------------------------------------------

                const output = document.createElement("div");

                output.className = "ai-response-content";

                output.appendChild(fragment);

                return output.innerHTML;

            } catch (error) {

                console.error(
                    "MARKOS AI: Response formatting failed.",
                    error
                );

                return (
                    '<div class="ai-response-content">' +
                    '<p class="ai-plain-response">' +
                    escapeHTML(response).replace(/\n/g, "<br>") +
                    '</p>' +
                    '</div>'
                );
            }
        }

        function terminal(message, type = "terminal-response") {
            if (!elements.bootOutput.length) return;

            const allowed = [
                "terminal-response",
                "terminal-command",
                "terminal-process",
                "terminal-stage",
                "terminal-error",
                "boot-line"
            ];

            if (!allowed.includes(type)) {
                type = "terminal-response";
            }

            elements.bootOutput.append(
                $("<div>").addClass(type).html(message)
            );

            const node = elements.bootOutput[0];

            node.scrollTop = node.scrollHeight;
        }

        function printOutput(value, type = "terminal-response") {
            const output = String(value == null ? "" : value);

            elements.pageContent
                .stop(true, true)
                .empty()
                .prop("hidden", true);

            elements.resultPlaceholder.prop("hidden", true);

            const outputPanel = elements.preparationLog;

            if (!outputPanel || !outputPanel.length) {
                console.error("MARKOS: #preparationLog was not found.");

                terminal(escapeHTML(output), type);

                return;
            }

            const outputElement = $("<pre>", {
                class: "standard-output-text"
            });

            outputElement.text(output);

            outputPanel
                .stop(true, true)
                .empty()
                .removeClass("is-error")
                .append(outputElement)
                .prop("hidden", false);

            if (type === "terminal-error") {
                outputPanel.addClass("is-error");
            }

            elements.outputPath.text("STDOUT");

            if (elements.resultArea.length) {
                elements.resultArea.scrollTop(0);
            }

            outputPanel.hide().fadeIn(200);
        }

        function printOutputToTerminal(output, type) {
            String(output).split("\n").forEach(function (line) {
                terminal(escapeHTML(line) || "&nbsp;", type);
            });
        }

        function showError(message) {
            printOutput(message, "terminal-error");
        }

        function showCommandPrompt(command) {
            const path = state.currentDirectory === SYSTEM.home
                ? "~"
                : state.currentDirectory.replace(SYSTEM.home, "~");

            terminal(
                '<span class="prompt-user">' +
                SYSTEM.user + '@' + SYSTEM.hostname +
                '</span>' +
                '<span class="prompt-path">:' +
                escapeHTML(path) +
                '$</span> ' +
                escapeHTML(command),
                "terminal-command"
            );
        }

        function updatePrompt() {
            const path = state.currentDirectory === SYSTEM.home
                ? "~"
                : state.currentDirectory.replace(SYSTEM.home, "~");

            $(".command-input-row .prompt-path").text(
                ":" + path + "$"
            );

            elements.outputPath.text(state.currentDirectory);
        }

        // =========================================================
        // 8. UNIVERSAL LOADING OVERLAY
        // =========================================================

        function positionResultLoader() {
            const resultArea = elements.resultArea[0];
            const resultLoader = elements.resultLoader[0];

            if (!resultArea || !resultLoader || resultLoader.hidden) return;

            resultLoader.style.top = resultArea.scrollTop + "px";
            resultLoader.style.bottom = "auto";
            resultLoader.style.height = resultArea.clientHeight + "px";
        }

        elements.resultArea
            .off("scroll.resultLoader")
            .on("scroll.resultLoader", positionResultLoader);

        $(window)
            .off("resize.resultLoader")
            .on("resize.resultLoader", positionResultLoader);

        function showResultLoader(command) {
            if (!elements.resultLoader.length) return;

            clearInterval(state.loadingMessageTimer);
            clearTimeout(state.loadingHideTimer);

            const messages = [
                "Reading command input...",
                "Resolving filesystem path...",
                "Accessing virtual filesystem...",
                "Processing command...",
                "Preparing terminal output...",
                "Updating display..."
            ];

            let index = 0;

            $("#resultLoaderPage").text(String(command).toUpperCase());
            $("#resultLoaderMessage").text(messages[0]);

            elements.resultLoader
                .prop("hidden", false)
                .removeClass("is-leaving");

            positionResultLoader();

            elements.resultArea.attr("aria-busy", "true");

            void elements.resultLoader[0].offsetHeight;

            requestAnimationFrame(function () {
                elements.resultLoader.addClass("is-visible");
            });

            state.loadingMessageTimer = setInterval(function () {
                index = (index + 1) % messages.length;

                $("#resultLoaderMessage")
                    .stop(true, true)
                    .fadeOut(80, function () {
                        $(this).text(messages[index]).fadeIn(120);
                    });
            }, 700);
        }

        function hideResultLoader() {
            clearInterval(state.loadingMessageTimer);

            if (!elements.resultLoader.length) return;

            if (elements.resultLoader.prop("hidden")) return;

            elements.resultLoader
                .removeClass("is-visible")
                .addClass("is-leaving");

            clearTimeout(state.loadingHideTimer);

            state.loadingHideTimer = setTimeout(function () {
                elements.resultLoader
                    .prop("hidden", true)
                    .removeClass("is-leaving");

                elements.resultLoader[0].style.top = "";
                elements.resultLoader[0].style.bottom = "";
                elements.resultLoader[0].style.height = "";
            }, 230);
        }

        // =========================================================
        // 9. COMMAND REQUEST CONTROL
        // =========================================================

        function clearExecutionTimers() {
            state.executionTimers.forEach(clearTimeout);
            state.executionTimers = [];
        }

        function cancelPreviousRequest() {
            state.requestToken++;

            clearExecutionTimers();

            if (
                state.activeRequest &&
                state.activeRequest.readyState !== 4
            ) {
                state.activeRequest.abort();
            }

            state.activeRequest = null;

            hideResultLoader();

            return state.requestToken;
        }

        function finishCommand(token) {
            if (token !== state.requestToken) return;

            elements.resultArea.attr("aria-busy", "false");

            hideResultLoader();
        }

        // =========================================================
        // 10. VIRTUAL FILESYSTEM FUNCTIONS
        // =========================================================

        function normalizePath(path, base = state.currentDirectory) {
            if (!path || path === "~") return SYSTEM.home;

            let result = path.startsWith("/")
                ? path
                : base + "/" + path;

            const parts = [];

            result.split("/").forEach(function (part) {
                if (!part || part === ".") return;

                if (part === "..") {
                    parts.pop();
                } else {
                    parts.push(part);
                }
            });

            return "/" + parts.join("/");
        }

        function basename(path) {
            return path.split("/").filter(Boolean).pop() || "/";
        }

        function isDirectory(path) {
            return DIRECTORIES.includes(path);
        }

        function getFileContent(path) {
            return Object.prototype.hasOwnProperty.call(FILES, path)
                ? FILES[path]
                : null;
        }

        function getDirectoryEntries(path) {
            const entries = new Set();

            DIRECTORIES.forEach(function (directory) {
                if (directory === path) return;

                const parent = directory.substring(
                    0,
                    directory.lastIndexOf("/")
                ) || "/";

                if (parent === path) {
                    entries.add(basename(directory) + "/");
                }
            });

            Object.keys(FILES).forEach(function (file) {
                const parent = file.substring(
                    0,
                    file.lastIndexOf("/")
                ) || "/";

                if (parent === path) {
                    entries.add(basename(file));
                }
            });

            return Array.from(entries).sort();
        }

        function resolvePath(path) {
            const resolved = normalizePath(path);

            if (isDirectory(resolved)) {
                return {
                    type: "directory",
                    path: resolved
                };
            }

            if (getFileContent(resolved) !== null) {
                return {
                    type: "file",
                    path: resolved
                };
            }

            return {
                type: "missing",
                path: resolved
            };
        }

        function getFileSize(path) {
            const content = getFileContent(path);

            return content === null
                ? 0
                : new Blob([content]).size;
        }

        function formatBytes(bytes) {
            if (bytes < 1024) return bytes + " B";

            if (bytes < 1048576) {
                return (bytes / 1024).toFixed(1) + " KB";
            }

            return (bytes / 1048576).toFixed(1) + " MB";
        }

        // =========================================================
        // 11. LINUX OUTPUT HELPERS
        // =========================================================

        function getLongListing(path, showHidden = false) {
            const entries = getDirectoryEntries(path);
            const rows = [];

            if (showHidden && path === SYSTEM.home) {
                rows.push(".bashrc", ".profile");
            }

            entries.forEach(function (name) {
                rows.push(name);
            });

            let output = "total " + rows.length + "\n";

            rows.forEach(function (name) {
                const hidden = name.startsWith(".");

                if (hidden && !showHidden) return;

                const directory = name.endsWith("/");
                const mode = directory ? "drwxr-xr-x" : "-rw-r--r--";

                const size = directory
                    ? 4096
                    : getFileSize(path + "/" + name);

                const formatted = String(size).padStart(7, " ");

                output += mode +
                    "  1 mark mark " +
                    formatted +
                    " Dec 16 08:00 " +
                    name +
                    "\n";
            });

            return output.trimEnd();
        }

        function humanList(path, options = {}) {
            const entries = getDirectoryEntries(path);
            const result = [];

            if (options.all && path === SYSTEM.home) {
                result.push(".", "..", ".bashrc", ".profile");
            }

            entries.forEach(function (entry) {
                if (options.all || !entry.startsWith(".")) {
                    result.push(entry);
                }
            });

            if (options.long) {
                return getLongListing(path, options.all);
            }

            return result.join("    ") || "";
        }

        // =========================================================
        // 12. SHELL PARSER
        // =========================================================

        function tokenize(input) {
            const tokens = [];
            const regex = /"([^"]*)"|'([^']*)'|(\S+)/g;

            let match;

            while ((match = regex.exec(input)) !== null) {
                tokens.push(
                    match[1] !== undefined
                        ? match[1]
                        : match[2] !== undefined
                            ? match[2]
                            : match[3]
                );
            }

            return tokens;
        }

        function parseOptions(args) {
            const result = {
                all: false,
                long: false,
                human: false,
                recursive: false,
                paths: []
            };

            args.forEach(function (arg) {
                if (arg.startsWith("-") && arg.length > 1) {
                    if (arg.startsWith("--")) {
                        if (arg === "--all") result.all = true;
                        if (arg === "--long") result.long = true;
                        if (arg === "--human-readable") result.human = true;
                        if (arg === "--recursive") result.recursive = true;

                        return;
                    }

                    for (const option of arg.substring(1)) {
                        if (option === "a") result.all = true;
                        if (option === "l") result.long = true;
                        if (option === "h") result.human = true;
                        if (option === "R") result.recursive = true;
                    }
                } else {
                    result.paths.push(arg);
                }
            });

            return result;
        }

        // =========================================================
        // 13. COMMAND: PWD
        // =========================================================

        function cmdPwd() {
            printOutput(state.currentDirectory);
        }

        // =========================================================
        // 14. COMMAND: CD
        // =========================================================

        function cmdCd(args) {
            const target = args[0] || SYSTEM.home;

            let destination;

            if (target === "-") {
                destination = SYSTEM.home;
            } else {
                destination = normalizePath(target);
            }

            if (!isDirectory(destination)) {
                showError(
                    "bash: cd: " +
                    target +
                    ": No such file or directory"
                );

                return;
            }

            state.currentDirectory = destination;

            updatePrompt();
        }

        // =========================================================
        // 15. COMMAND: LS
        // =========================================================

        function cmdLs(args) {
            const options = parseOptions(args);

            const targets = options.paths.length
                ? options.paths
                : [state.currentDirectory];

            targets.forEach(function (target) {
                const resolved = resolvePath(target);

                if (resolved.type === "missing") {
                    showError(
                        "ls: cannot access '" +
                        target +
                        "': No such file or directory"
                    );

                    return;
                }

                if (resolved.type === "file") {
                    printOutput(resolved.path);
                    return;
                }

                if (targets.length > 1) {
                    terminal(resolved.path + ":");
                }

                const result = humanList(resolved.path, options);

                if (result) printOutput(result);
            });
        }

        // =========================================================
        // 16. COMMAND: TREE
        // =========================================================

        function cmdTree(args) {
            const root = normalizePath(args[0] || ".");
            const maxDepth = 3;

            let totalFiles = 0;
            let totalDirectories = 0;

            const lines = [basename(root)];

            if (!isDirectory(root)) {
                showError(
                    "tree: '" +
                    (args[0] || ".") +
                    "': No such directory"
                );

                return;
            }

            function walk(path, prefix, depth) {
                if (depth > maxDepth) return;

                const entries = getDirectoryEntries(path);

                entries.forEach(function (entry, index) {
                    const last = index === entries.length - 1;

                    const branch = last
                        ? "└── "
                        : "├── ";

                    const fullPath = path === "/"
                        ? "/" + entry
                        : path + "/" + entry;

                    const directory = entry.endsWith("/");

                    lines.push(prefix + branch + entry);

                    if (directory) {
                        totalDirectories++;

                        walk(
                            fullPath.replace(/\/$/, ""),
                            prefix + (last ? "    " : "│   "),
                            depth + 1
                        );
                    } else {
                        totalFiles++;
                    }
                });
            }

            walk(root, "", 0);

            lines.push("");
            lines.push(
                totalDirectories +
                " directories, " +
                totalFiles +
                " files"
            );

            printOutput(lines.join("\n"));
        }

        // =========================================================
        // 17. COMMAND: CAT
        // =========================================================

        function cmdCat(args, token) {
            if (!args.length) {
                showError("cat: missing file operand");
                return false;
            }

            const portfolioFile = args.find(function (arg) {
                const path = normalizePath(arg);

                return Boolean(PORTFOLIO_PAGES[basename(path)]);
            });

            if (portfolioFile) {
                if (args.length > 1) {
                    showError(
                        "cat: portfolio page commands accept only one file at a time"
                    );

                    return false;
                }

                const path = normalizePath(portfolioFile);
                const page = PORTFOLIO_PAGES[basename(path)];

                loadPortfolioPage(page, token, {
                    commandName: "cat",
                    resourcePath: path
                });

                return true;
            }

            args.forEach(function (arg) {
                const path = normalizePath(arg);
                const resolved = resolvePath(path);

                if (resolved.type === "missing") {
                    showError(
                        "cat: " +
                        arg +
                        ": No such file or directory"
                    );

                    return;
                }

                if (resolved.type === "directory") {
                    showError(
                        "cat: " +
                        arg +
                        ": Is a directory"
                    );

                    return;
                }

                printOutput(getFileContent(path));
            });

            return false;
        }

        // =========================================================
        // 18. COMMAND: HEAD / TAIL
        // =========================================================

        function cmdHeadTail(args, mode) {
            let count = 10;
            let pathArg = args[0];

            if (args[0] === "-n" && args[1]) {
                count = Math.max(1, parseInt(args[1], 10) || 10);
                pathArg = args[2];
            } else if (args[0] && args[0].startsWith("-")) {
                count = Math.max(
                    1,
                    parseInt(args[0].substring(1), 10) || 10
                );

                pathArg = args[1];
            }

            if (!pathArg) {
                showError(mode + ": missing file operand");
                return;
            }

            const path = normalizePath(pathArg);
            const content = getFileContent(path);

            if (content === null) {
                showError(
                    mode +
                    ": cannot open '" +
                    pathArg +
                    "': No such file"
                );

                return;
            }

            const lines = content.split("\n");

            const selected = mode === "head"
                ? lines.slice(0, count)
                : lines.slice(-count);

            printOutput(selected.join("\n"));
        }

        // =========================================================
        // 19. COMMAND: WC
        // =========================================================

        function cmdWc(args) {
            const path = args[0];

            if (!path) {
                showError("wc: missing file operand");
                return;
            }

            const content = getFileContent(normalizePath(path));

            if (content === null) {
                showError("wc: " + path + ": No such file");
                return;
            }

            const lines = content.split("\n");

            const words = content.trim()
                ? content.trim().split(/\s+/).length
                : 0;

            const bytes = new Blob([content]).size;

            printOutput(
                String(lines.length).padStart(7) +
                String(words).padStart(8) +
                String(bytes).padStart(8) +
                " " + path
            );
        }

        // =========================================================
        // 20. COMMAND: STAT
        // =========================================================

        function cmdStat(args) {
            if (!args.length) {
                showError("stat: missing operand");
                return;
            }

            args.forEach(function (arg) {
                const path = normalizePath(arg);
                const resolved = resolvePath(path);

                if (resolved.type === "missing") {
                    showError(
                        "stat: cannot statx '" +
                        arg +
                        "': No such file or directory"
                    );

                    return;
                }

                const directory = resolved.type === "directory";
                const size = directory ? 4096 : getFileSize(path);

                printOutput([
                    "  File: " + path,
                    "  Size: " + size + "\tBlocks: " + Math.ceil(size / 512),
                    "Device: 0,0\tInode: 1000",
                    "Access: (" +
                    (directory ? "0755/drwxr-xr-x" : "0644/-rw-r--r--") +
                    ")",
                    "Uid: ( 1000/ mark)   Gid: ( 1000/ mark)",
                    "Access: 2026-12-16 08:00:00.000000000 +0800",
                    "Modify: 2026-12-16 08:00:00.000000000 +0800",
                    "Change: 2026-12-16 08:00:00.000000000 +0800"
                ].join("\n"));
            });
        }

        // =========================================================
        // 21. COMMAND: FILE
        // =========================================================

        // =========================================================
        // COMMAND: WGET
        // DOWNLOAD ALLOWED PUBLIC FILES
        // =========================================================

        function cmdWget(args) {
            if (!args.length) {
                showError("wget: missing URL or file operand");
                return;
            }

            const requestedPath = args[0];

            // Only allow explicitly approved downloadable files.
            const downloads = {
                "/var/www/html/assets/docs/Mark_Chito_Anteja_CV.pdf":
                    "assets/docs/Mark_Chito_Anteja_CV.pdf"
            };

            const fileUrl = downloads[requestedPath];

            if (!fileUrl) {
                showError(
                    "wget: " + requestedPath +
                    ": Permission denied or file not found"
                );
                return;
            }

            const filename = fileUrl.split("/").pop();

            terminal(
                '<span class="terminal-muted">Connecting...</span> ' +
                escapeHTML(requestedPath)
            );

            const link = document.createElement("a");

            link.href = fileUrl;
            link.download = filename;
            link.style.display = "none";

            document.body.appendChild(link);
            link.click();
            link.remove();

            terminal(
                '<span class="terminal-success">[ OK ]</span> ' +
                escapeHTML(filename) +
                ': download initiated'
            );

            printOutput([
                "HTTP request completed.",
                "File: " + filename,
                "Status: Download initiated"
            ].join("\n"));
        }

        function cmdFile(args) {
            if (!args.length) {
                showError("file: missing file operand");
                return;
            }

            args.forEach(function (arg) {
                const resolved = resolvePath(arg);

                if (resolved.type === "missing") {
                    printOutput(
                        arg +
                        ": cannot open: No such file or directory"
                    );
                } else if (resolved.type === "directory") {
                    printOutput(arg + ": directory");
                } else if (arg.endsWith(".sh")) {
                    printOutput(
                        arg +
                        ": Bourne-Again shell script, ASCII text executable"
                    );
                } else if (
                    arg.endsWith(".txt") ||
                    arg.endsWith(".log")
                ) {
                    printOutput(arg + ": ASCII text");
                } else if (arg.endsWith(".md")) {
                    printOutput(arg + ": Unicode text, UTF-8 text");
                } else {
                    printOutput(arg + ": regular file");
                }
            });
        }

        // =========================================================
        // 22. COMMAND: GREP
        // =========================================================

        function cmdGrep(args) {
            if (args.length < 2) {
                showError("grep: usage: grep [OPTION]... PATTERN FILE");
                return;
            }

            const pattern = args[0];
            const path = normalizePath(args[1]);
            const content = getFileContent(path);

            if (content === null) {
                showError(
                    "grep: " +
                    args[1] +
                    ": No such file or directory"
                );

                return;
            }

            let regex;

            try {
                regex = new RegExp(pattern, "i");
            } catch (_) {
                showError(
                    "grep: invalid regular expression: " +
                    pattern
                );

                return;
            }

            const matches = content
                .split("\n")
                .filter(line => regex.test(line));

            if (!matches.length) {
                printOutput("");
                return;
            }

            matches.forEach(function (line) {
                const escaped = escapeHTML(line);

                const highlighted = escaped.replace(
                    new RegExp(
                        "(" + escapeHTML(pattern) + ")",
                        "ig"
                    ),
                    '<span class="grep-match">$1</span>'
                );

                terminal(highlighted);
            });
        }

        // =========================================================
        // 23. COMMAND: FIND
        // =========================================================

        function cmdFind(args) {
            const root = normalizePath(args[0] || ".");
            const searchName = args.indexOf("-name");

            const pattern = searchName >= 0
                ? args[searchName + 1]
                : null;

            if (!isDirectory(root)) {
                showError(
                    "find: '" +
                    root +
                    "': No such file or directory"
                );

                return;
            }

            const results = [];

            function scan(path) {
                getDirectoryEntries(path).forEach(function (entry) {
                    const fullPath = path === "/"
                        ? "/" + entry
                        : path + "/" + entry;

                    const name = entry.replace(/\/$/, "");

                    if (
                        !pattern ||
                        name.includes(pattern.replace(/\*/g, ""))
                    ) {
                        results.push(fullPath);
                    }

                    if (entry.endsWith("/")) {
                        scan(fullPath.replace(/\/$/, ""));
                    }
                });
            }

            scan(root);

            printOutput(results.length ? results.join("\n") : "");
        }

        // =========================================================
        // 24. COMMAND: ECHO
        // =========================================================

        function cmdEcho(args) {
            const text = args.join(" ");

            const expanded = text
                .replace(/\$USER/g, SYSTEM.user)
                .replace(/\$HOME/g, SYSTEM.home)
                .replace(/\$HOSTNAME/g, SYSTEM.hostname)
                .replace(/\$SHELL/g, SYSTEM.shell)
                .replace(/\$PWD/g, state.currentDirectory);

            printOutput(expanded);
        }

        // =========================================================
        // 25. COMMAND: WHOAMI / ID / GROUPS
        // =========================================================

        function cmdWhoami() {
            printOutput(SYSTEM.user);
        }

        function cmdId() {
            printOutput(
                "uid=1000(mark) gid=1000(mark) groups=1000(mark)," +
                SYSTEM.groups.map(group => group).join(",")
            );
        }

        function cmdGroups() {
            printOutput(SYSTEM.groups.join(" "));
        }

        // =========================================================
        // 26. COMMAND: HOSTNAME
        // =========================================================

        function cmdHostname() {
            printOutput(SYSTEM.hostname);
        }

        // =========================================================
        // 27. COMMAND: DATE
        // =========================================================

        function cmdDate() {
            printOutput(new Date().toString());
        }

        // =========================================================
        // 28. COMMAND: UNAME
        // =========================================================

        function cmdUname(args) {
            if (args.includes("-a")) {
                printOutput(
                    "Linux " +
                    SYSTEM.hostname +
                    " " +
                    SYSTEM.kernel +
                    " #1 SMP PREEMPT_DYNAMIC " +
                    SYSTEM.architecture +
                    " GNU/Linux"
                );
            } else if (args.includes("-r")) {
                printOutput(SYSTEM.kernel);
            } else if (args.includes("-m")) {
                printOutput(SYSTEM.architecture);
            } else if (args.includes("-n")) {
                printOutput(SYSTEM.hostname);
            } else {
                printOutput("Linux");
            }
        }

        // =========================================================
        // 29. COMMAND: UPTIME
        // =========================================================

        function cmdUptime() {
            printOutput(
                new Date().toLocaleTimeString() +
                " " +
                SYSTEM.uptime +
                ", 1 user, load average: 0.08, 0.12, 0.09"
            );
        }

        // =========================================================
        // 30. COMMAND: FREE
        // =========================================================

        function cmdFree(args) {
            const human = args.includes("-h") || args.includes("-m");

            if (human) {
                printOutput([
                    "               total        used        free      shared  buff/cache   available",
                    "Mem:           7.7Gi       2.1Gi       3.8Gi       128Mi       1.8Gi       5.2Gi",
                    "Swap:          2.0Gi          0B       2.0Gi"
                ].join("\n"));
            } else {
                printOutput([
                    "              total        used        free      shared  buff/cache   available",
                    "Mem:        8060928     2202000     3980000      131072     1870000     5400000",
                    "Swap:       2097152           0     2097152"
                ].join("\n"));
            }
        }

        // =========================================================
        // 31. COMMAND: DF
        // =========================================================

        function cmdDf() {
            printOutput([
                "Filesystem      Size  Used Avail Use% Mounted on",
                "/dev/root        80G   24G   52G  32% /",
                "tmpfs           3.8G  128K  3.8G   1% /dev/shm",
                "tmpfs           1.6G  1.2M  1.6G   1% /run",
                "/dev/sda1       512M   78M  434M  16% /boot"
            ].join("\n"));
        }

        // =========================================================
        // 32. COMMAND: PS
        // =========================================================

        function cmdPs(args) {
            if (args.includes("aux")) {
                printOutput([
                    "USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND",
                    "root           1  0.0  0.1  22500  8200 ?        Ss   08:00   0:01 /sbin/init",
                    "root         412  0.0  0.2  85000 15000 ?        Ssl  08:00   0:00 systemd-journald",
                    "root         520  0.1  0.3 120000 24000 ?        Ss   08:00   0:02 /usr/sbin/cron",
                    "www-data     710  0.2  0.5 180000 42000 ?        S    08:01   0:03 php-fpm",
                    "mark         982  0.1  0.2  95000 18000 pts/0    Ss   08:02   0:01 /bin/bash",
                    "mark        1010  0.0  0.1  45000  9000 pts/0    R+   08:03   0:00 ps aux"
                ].join("\n"));
            } else {
                printOutput([
                    "    PID TTY          TIME CMD",
                    "    982 pts/0    00:00:01 bash",
                    "   1010 pts/0    00:00:00 ps"
                ].join("\n"));
            }
        }

        // =========================================================
        // 33. COMMAND: TOP
        // =========================================================

        function cmdTop() {
            printOutput([
                "top - " +
                new Date().toLocaleTimeString() +
                " up 2:14, 1 user, load average: 0.08, 0.12, 0.09",
                "Tasks:  78 total,   1 running,  77 sleeping,   0 stopped",
                "%Cpu(s):  2.1 us,  1.2 sy,  0.0 ni, 96.2 id",
                "MiB Mem :  7864.0 total,  2200.0 used,  3980.0 free",
                "",
                "  PID USER      PR  NI    VIRT    RES  S  %CPU  %MEM COMMAND",
                "  710 www-data  20   0  180000  42000 S   0.2   0.5 php-fpm",
                "  982 mark      20   0   95000  18000 S   0.1   0.2 bash",
                "    1 root      20   0   22500   8200 S   0.0   0.1 systemd"
            ].join("\n"));
        }

        // =========================================================
        // 34. COMMAND: ENV
        // =========================================================

        function cmdEnv() {
            printOutput([
                "USER=mark",
                "HOME=/home/mark",
                "SHELL=/bin/bash",
                "TERM=xterm-256color",
                "LANG=en_US.UTF-8",
                "HOSTNAME=markos",
                "PWD=" + state.currentDirectory,
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
            ].join("\n"));
        }

        // =========================================================
        // 35. COMMAND: HISTORY
        // =========================================================

        function cmdHistory() {
            if (!state.commandHistory.length) {
                printOutput("No commands in history.");
                return;
            }

            const history = state.commandHistory.map(function (command, index) {
                return String(index + 1).padStart(5) + "  " + command;
            });

            printOutput(history.join("\n"));
        }

        // =========================================================
        // 36. COMMAND: CLEAR
        // =========================================================

        function cmdClear() {
            elements.bootOutput.empty();

            elements.preparationLog
                .empty()
                .removeClass("is-error")
                .prop("hidden", true);

            elements.standardOutput
                .empty()
                .prop("hidden", true);

            elements.pageContent
                .empty()
                .prop("hidden", true);

            elements.resultPlaceholder.prop("hidden", false);

            elements.resultArea.scrollTop(0);
            elements.outputPath.text(state.currentDirectory);
        }

        // =========================================================
        // 37. COMMAND: MAN
        // =========================================================

        const MANUALS = {
            ls: "ls - list directory contents\n\nUsage: ls [OPTION]... [FILE]...\n\n-a, --all       do not ignore hidden entries\n-l              use long listing format\n-h              with -l, print sizes in human readable format\n-R              list subdirectories recursively",

            cd: "cd - change the shell working directory\n\nUsage: cd [DIRECTORY]\n\nWith no DIRECTORY, changes to the home directory.",

            pwd: "pwd - print name of current working directory\n\nUsage: pwd",

            cat: "cat - concatenate files and print on standard output\n\nUsage: cat [FILE]...",

            wget: "wget - download an approved public file\n\nUsage: wget FILE\n\nAvailable file:\n  /var/www/html/assets/docs/Mark_Chito_Anteja_CV.pdf\n\nDownloads the portfolio CV through the browser.",

            browser: "browser - render a portfolio HTML resource in the main display\n\nUsage: browser /var/www/html/FILE.html\n\nAvailable files:\n  home.html\n  about.html\n  skills.html\n  projects.html\n  journey.html\n  contact.html\n  ai.html\n  cv.html\n\nThis is a custom MARKOS command. It loads the selected portfolio page using AJAX in the existing display.",

            launch: "launch - start an installed MARKOS application\n\nUsage: launch APPLICATION\n\nAvailable applications:\n  ai              MARKOS AI Assistant\n  markos-ai       MARKOS AI Assistant\n\nOptions:\n  --list, -l      List installed applications\n\nExamples:\n  launch ai\n  launch markos-ai\n  launch --list",

            run: "run - execute an installed MARKOS application\n\nUsage: run APPLICATION\n\nAvailable applications:\n  ai              MARKOS AI Assistant\n  markos-ai       MARKOS AI Assistant\n\nExamples:\n  run ai\n  run markos-ai",

            "markos-ai": "markos-ai - launch the MARKOS AI Assistant\n\nUsage: markos-ai\n\nStarts the MARKOS AI Assistant interface in the main display.\n\nApplication location:\n  /usr/bin/markos-ai",

            grep: "grep - print lines that match patterns\n\nUsage: grep PATTERN FILE",

            find: "find - search for files in a directory hierarchy\n\nUsage: find [PATH] [-name PATTERN]",

            tree: "tree - list contents of directories in a tree-like format\n\nUsage: tree [DIRECTORY]",

            whoami: "whoami - print effective user name\n\nUsage: whoami",

            uname: "uname - print system information\n\nUsage: uname [-a] [-r] [-m] [-n]",

            df: "df - report file system disk space usage\n\nUsage: df -h",

            free: "free - display amount of free and used memory\n\nUsage: free [-h]",

            ps: "ps - report a snapshot of current processes\n\nUsage: ps [aux]",

            top: "top - display Linux processes\n\nUsage: top",

            history: "history - display command history\n\nUsage: history",

            echo: "echo - display a line of text\n\nUsage: echo [STRING]..."
        };

        function cmdMan(args) {
            const name = args[0];

            if (!name) {
                showError("What manual page do you want?");
                return;
            }

            if (!MANUALS[name]) {
                showError("No manual entry for " + name);
                return;
            }

            printOutput(MANUALS[name]);
        }

        // =========================================================
        // 38. COMMAND: HELP
        // =========================================================

        function cmdHelp() {
            printOutput([
                "MARKOS GNU/Linux - Available commands",
                "",
                "FILE AND DIRECTORY MANAGEMENT",
                "  pwd                 Print working directory",
                "  cd [DIR]            Change directory",
                "  ls [OPTIONS]        List directory contents",
                "  tree [DIR]          Display directory tree",
                "  find [PATH]         Search files",
                "  cat FILE            Display file contents",
                "  wget FILE           Download an approved public file",
                "  browser FILE        Render portfolio page in main display",
                "  head FILE           Display first lines",
                "  tail FILE           Display last lines",
                "  grep PATTERN FILE   Search text",
                "  wc FILE             Count lines, words and bytes",
                "  stat FILE           Display file information",
                "  file FILE           Determine file type",
                "",
                "APPLICATION MANAGEMENT",
                "  launch ai           Launch MARKOS AI Assistant",
                "  launch markos-ai    Launch MARKOS AI Assistant",
                "  run ai              Run MARKOS AI Assistant",
                "  run markos-ai       Run MARKOS AI Assistant",
                "  markos-ai           Execute MARKOS AI Assistant",
                "  launch --list       List installed applications",
                "",
                "SYSTEM INFORMATION",
                "  whoami              Display current user",
                "  id                  Display user identity",
                "  groups              Display group memberships",
                "  hostname            Display hostname",
                "  uname -a            Display system information",
                "  uptime              Display system uptime",
                "  date                Display date and time",
                "  free -h             Display memory usage",
                "  df -h               Display disk usage",
                "  ps aux              Display processes",
                "  top                 Process monitor",
                "  env                 Display environment",
                "",
                "SHELL",
                "  echo TEXT           Display text",
                "  history             Display command history",
                "  clear               Clear terminal",
                "  man COMMAND         Read command manual",
                "  help                Display this help",
                "",
                "PORTFOLIO WEB PAGES",
                "  browser /var/www/html/home.html",
                "  browser /var/www/html/about.html",
                "  browser /var/www/html/skills.html",
                "  browser /var/www/html/projects.html",
                "  browser /var/www/html/journey.html",
                "  browser /var/www/html/contact.html",
                "  browser /var/www/html/ai.html",
                "  browser /var/www/html/cv.html",
                "",
                "Note: This is a simulated Linux environment.",
                "Application commands are managed by the MARKOS shell.",
                "The browser command is a custom MARKOS command."
            ].join("\n"));
        }

        // =========================================================
        // 39. COMMAND: BROWSER
        // =========================================================

        function cmdBrowser(args, token) {
            if (!args.length) {
                showError(
                    "browser: missing file operand\n" +
                    "Usage: browser /var/www/html/home.html"
                );

                return false;
            }

            if (args.length > 1) {
                showError(
                    "browser: too many arguments\n" +
                    "Usage: browser /var/www/html/home.html"
                );

                return false;
            }

            const requestedPath = args[0];

            const path = requestedPath.startsWith("/")
                ? normalizePath(requestedPath)
                : normalizePath(requestedPath, WEB_ROOT);

            if (!path.startsWith(WEB_ROOT + "/")) {
                showError(
                    "browser: access denied: resource is outside " +
                    WEB_ROOT
                );

                return false;
            }

            const page = WEB_PAGES[basename(path)];

            if (
                !page ||
                path !== WEB_ROOT + "/" + basename(path)
            ) {
                showError(
                    "browser: cannot open '" +
                    requestedPath +
                    "': No such web document"
                );

                return false;
            }

            loadPortfolioPage(page, token, {
                commandName: "browser",
                resourcePath: path
            });

            return true;
        }

        // =========================================================
        // 40. APPLICATION LAUNCHER
        // =========================================================

        function listApplications() {
            printOutput([
                "INSTALLED APPLICATIONS",
                "======================",
                "",
                "APPLICATION     DESCRIPTION",
                "markos-ai       MARKOS AI Assistant",
                "",
                "Application executable:",
                "/usr/bin/markos-ai",
                "",
                "Usage:",
                "  launch ai",
                "  launch markos-ai",
                "  run ai",
                "  run markos-ai",
                "  markos-ai"
            ].join("\n"));
        }

        function cmdLaunch(args, token) {
            if (!args.length) {
                showError(
                    "launch: missing application name\n" +
                    "Usage: launch APPLICATION\n\n" +
                    "Available applications:\n" +
                    "  ai          MARKOS AI Assistant\n" +
                    "  markos-ai   MARKOS AI Assistant\n\n" +
                    "Use 'launch --list' to see installed applications."
                );

                return false;
            }

            if (args[0] === "--list" || args[0] === "-l") {
                if (args.length > 1) {
                    showError("launch: too many arguments");
                    return false;
                }

                listApplications();
                return false;
            }

            if (args.length > 1) {
                showError(
                    "launch: too many arguments\n" +
                    "Usage: launch APPLICATION"
                );

                return false;
            }

            const application = args[0].toLowerCase();

            switch (application) {
                case "ai":
                case "markos-ai":

                    terminal(
                        '<span class="terminal-success">[ OK ] </span>' +
                        'Initializing MARKOS AI Assistant...'
                    );

                    terminal(
                        '<span class="terminal-muted">[ APP ] </span>' +
                        'Loading application executable: /usr/bin/markos-ai'
                    );

                    terminal(
                        '<span class="terminal-muted">[ APP ] </span>' +
                        'Initializing AI workspace...'
                    );

                    return cmdBrowser(
                        ["/var/www/html/ai.html"],
                        token
                    );

                default:
                    showError(
                        "launch: " +
                        application +
                        ": application not found\n" +
                        "Try 'launch --list' to see available applications."
                    );

                    return false;
            }
        }

        function cmdRun(args, token) {
            if (!args.length) {
                showError(
                    "run: missing application name\n" +
                    "Usage: run APPLICATION\n\n" +
                    "Available applications:\n" +
                    "  ai          MARKOS AI Assistant\n" +
                    "  markos-ai   MARKOS AI Assistant"
                );

                return false;
            }

            if (args.length > 1) {
                showError(
                    "run: too many arguments\n" +
                    "Usage: run APPLICATION"
                );

                return false;
            }

            return cmdLaunch(args, token);
        }

        function cmdMarkosAI(args, token) {
            if (args.length) {
                showError(
                    "markos-ai: this application does not accept arguments"
                );

                return false;
            }

            return cmdLaunch(["markos-ai"], token);
        }

        // =========================================================
        // 41. PORTFOLIO PAGE LOADER
        // =========================================================

        function loadPortfolioPage(page, token, options = {}) {
            const allowed = [
                "home",
                "about",
                "skills",
                "projects",
                "journey",
                "contact",
                "ai",
                "cv"
            ];

            const commandName = options.commandName || "cat";

            const resourcePath = options.resourcePath ||
                (state.currentDirectory + "/" + page);

            if (!allowed.includes(page)) {
                showError(commandName + ": invalid portfolio resource");

                finishCommand(token);

                return;
            }

            elements.resultPlaceholder.prop("hidden", true);

            elements.preparationLog
                .empty()
                .prop("hidden", true);

            elements.standardOutput
                .empty()
                .prop("hidden", true);

            state.activeRequest = $.ajax({
                url: CONFIG.pageEndpoint,
                method: "GET",
                data: { page: page },
                dataType: "html",
                cache: false,
                timeout: 20000
            });

            state.activeRequest.done(function (html) {
                if (token !== state.requestToken) return;

                window.scrollTo({
                    top: 0,
                    left: 0,
                    behavior: "instant"
                });

                document.documentElement.scrollTop = 0;
                document.body.scrollTop = 0;

                elements.resultArea.scrollTop(0);
                elements.pageContent.scrollTop(0);

                if (!html || !html.trim()) {
                    showError(
                        commandName +
                        ": " +
                        resourcePath +
                        ": Empty response"
                    );

                    return;
                }

                elements.pageContent
                    .stop(true, true)
                    .html(html)
                    .prop("hidden", false)
                    .hide()
                    .fadeIn(250);

                elements.outputPath.text(resourcePath);

                terminal(
                    '<span class="terminal-success">[ OK ] </span>' +
                    escapeHTML(resourcePath) +
                    ': displayed successfully'
                );

            }).fail(function (xhr, status) {
                if (
                    token !== state.requestToken ||
                    status === "abort"
                ) {
                    return;
                }

                if (xhr.status === 404) {
                    showError(
                        commandName +
                        ": " +
                        resourcePath +
                        ": No such file or directory"
                    );
                } else if (xhr.status === 500) {
                    showError(
                        commandName +
                        ": " +
                        resourcePath +
                        ": Internal server error"
                    );
                } else if (status === "timeout") {
                    showError(
                        commandName +
                        ": " +
                        resourcePath +
                        ": Operation timed out"
                    );
                } else {
                    showError(
                        commandName +
                        ": " +
                        resourcePath +
                        ": Failed to read resource"
                    );
                }

            }).always(function () {
                if (token !== state.requestToken) return;

                state.activeRequest = null;

                finishCommand(token);
            });
        }

        // =========================================================
        // 42. COMMAND DISPATCHER
        // =========================================================

        function executeCommand(command, token) {
            const tokens = tokenize(command);

            if (!tokens.length) {
                finishCommand(token);
                return;
            }

            const name = tokens.shift();
            const args = tokens;

            switch (name) {
                case "pwd":
                    cmdPwd();
                    break;

                case "cd":
                    cmdCd(args);
                    break;

                case "ls":
                    cmdLs(args);
                    break;

                case "tree":
                    cmdTree(args);
                    break;

                case "cat":
                    if (cmdCat(args, token)) return;
                    break;

                case "wget":
                    cmdWget(args);
                    break;

                case "browser":
                    if (cmdBrowser(args, token)) return;
                    break;

                case "launch":
                    if (cmdLaunch(args, token)) return;
                    break;

                case "run":
                    if (cmdRun(args, token)) return;
                    break;

                case "markos-ai":
                    if (cmdMarkosAI(args, token)) return;
                    break;

                case "head":
                    cmdHeadTail(args, "head");
                    break;

                case "tail":
                    cmdHeadTail(args, "tail");
                    break;

                case "wc":
                    cmdWc(args);
                    break;

                case "stat":
                    cmdStat(args);
                    break;

                case "file":
                    cmdFile(args);
                    break;

                case "grep":
                    cmdGrep(args);
                    break;

                case "find":
                    cmdFind(args);
                    break;

                case "echo":
                    cmdEcho(args);
                    break;

                case "whoami":
                    cmdWhoami();
                    break;

                case "id":
                    cmdId();
                    break;

                case "groups":
                    cmdGroups();
                    break;

                case "hostname":
                    cmdHostname();
                    break;

                case "date":
                    cmdDate();
                    break;

                case "uname":
                    cmdUname(args);
                    break;

                case "uptime":
                    cmdUptime();
                    break;

                case "free":
                    cmdFree(args);
                    break;

                case "df":
                    cmdDf();
                    break;

                case "ps":
                    cmdPs(args);
                    break;

                case "top":
                    cmdTop();
                    break;

                case "env":
                    cmdEnv();
                    break;

                case "history":
                    cmdHistory();
                    break;

                case "clear":
                case "reset":
                    cmdClear();
                    break;

                case "help":
                    cmdHelp();
                    break;

                case "man":
                    cmdMan(args);
                    break;


                case "neofetch": {

                    const logo = [
                        "███╗   ███╗ █████╗ ██████╗ ██╗  ██╗ ██████╗ ███████╗",
                        "████╗ ████║██╔══██╗██╔══██╗██║ ██╔╝██╔═══██╗██╔════╝",
                        "██╔████╔██║███████║██████╔╝█████╔╝ ██║   ██║███████╗",
                        "██║╚██╔╝██║██╔══██║██╔══██╗██╔═██╗ ██║   ██║╚════██║",
                        "██║ ╚═╝ ██║██║  ██║██║  ██║██║  ██╗╚██████╔╝███████║",
                        "╚═╝     ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝"
                    ];

                    const info = [
                        "mark@markos",
                        "──────────────────────────────────",
                        "OS:           MARKOS GNU/Linux 1.0",
                        "Host:         " + SYSTEM.hostname,
                        "Kernel:       " + SYSTEM.kernel,
                        "Shell:        " + SYSTEM.shell,
                        "User:         " + SYSTEM.user,
                        "Architecture: " + SYSTEM.architecture,
                        "Environment:  Browser Simulator",
                        "Platform:     Web Runtime",
                        "Interface:    MARKOS Terminal",
                        "Status:       Operational",
                        "Uptime:       " + (typeof getUptime === "function" ? getUptime() : "Active")
                    ];

                    const logoWidth = 56;
                    const output = [];

                    const totalLines = Math.max(logo.length, info.length);

                    for (let i = 0; i < totalLines; i++) {
                        const left = logo[i] || "";
                        const right = info[i] || "";

                        output.push(left.padEnd(logoWidth, " ") + "   " + right);
                    }

                    output.push("● ● ● ● ● ● ● ● ● ● ● ● ● ● ● ● ● ● ● ● ● ● ● ● ● ● ●");

                    printOutput(output.join("\n"));
                    break;
                }

                default:
                    showError(
                        "bash: " +
                        name +
                        ": command not found\n" +
                        "Try 'help' to see available commands."
                    );

                    break;
            }

            finishCommand(token);
        }

        // =========================================================
        // 43. COMMAND PROCESSING
        // =========================================================

        function execute(rawCommand) {
            const command = String(rawCommand || "").trim();

            if (!command) return;

            unlockAudio();

            const token = cancelPreviousRequest();

            state.commandHistory.push(command);

            state.historyIndex = state.commandHistory.length;

            elements.commandInput.val("");

            showResultLoader(command);

            showCommandPrompt(command);

            playSound("run");

            const timer = setTimeout(function () {
                if (token !== state.requestToken) return;

                terminal(
                    '<span class="terminal-muted">Executing:</span> ' +
                    escapeHTML(command),
                    "terminal-process"
                );

                executeCommand(command, token);

            }, CONFIG.commandDelay);

            state.executionTimers.push(timer);
        }

        // =========================================================
        // 44. COMMAND TYPING
        // =========================================================

        function stopTyping() {
            if (state.typingInterval !== null) {
                clearInterval(state.typingInterval);
                state.typingInterval = null;
            }
        }

        function typeRun(command) {
            stopTyping();

            elements.commandInput.val("").focus();

            let index = 0;

            state.typingInterval = setInterval(function () {
                index++;

                elements.commandInput.val(
                    command.substring(0, index)
                );

                playKeyTick();

                if (index >= command.length) {
                    stopTyping();

                    setTimeout(function () {
                        execute(elements.commandInput.val());
                    }, CONFIG.typingDelay);
                }
            }, CONFIG.typingSpeed);
        }

        // =========================================================
        // 45. INPUT EVENTS
        // =========================================================

        $("#commandInput").on("input", function () {
            playKeyTick();
        });

        $("#runCommand").on("click", function () {
            stopTyping();

            execute($("#commandInput").val());
        });

        $("#commandInput").on("keydown", function (event) {
            if (event.key === "Enter") {
                event.preventDefault();

                stopTyping();

                execute(this.value);

                return;
            }

            if (event.key === "ArrowUp") {
                event.preventDefault();

                if (state.commandHistory.length) {
                    state.historyIndex = Math.max(
                        0,
                        state.historyIndex - 1
                    );

                    $("#commandInput").val(
                        state.commandHistory[state.historyIndex]
                    );
                }

                return;
            }

            if (event.key === "ArrowDown") {
                event.preventDefault();

                state.historyIndex = Math.min(
                    state.commandHistory.length,
                    state.historyIndex + 1
                );

                $("#commandInput").val(
                    state.commandHistory[state.historyIndex] || ""
                );

                return;
            }

            if (event.key === "Tab") {
                event.preventDefault();

                const available = [
                    "pwd",
                    "cd",
                    "ls",
                    "ls -la",
                    "ls -lah",
                    "tree",
                    "cat",
                    "wget",
                    "browser",
                    "head",
                    "tail",
                    "grep",
                    "find",
                    "wc",
                    "stat",
                    "file",
                    "echo",
                    "whoami",
                    "id",
                    "groups",
                    "hostname",
                    "date",
                    "uname",
                    "uptime",
                    "free",
                    "df",
                    "ps",
                    "top",
                    "env",
                    "history",
                    "clear",
                    "reset",
                    "help",
                    "man",
                    "neofetch",

                    // Application commands.
                    "launch",
                    "launch ai",
                    "launch markos-ai",
                    "launch --list",
                    "run",
                    "run ai",
                    "run markos-ai",
                    "markos-ai"
                ];

                const value = this.value.trim();

                if (!value) return;

                const matches = available.filter(item =>
                    item.startsWith(value)
                );

                if (matches.length === 1) {
                    $("#commandInput").val(matches[0]);
                }
            }
        });

        // =========================================================
        // 46. CLICKABLE COMMANDS
        // =========================================================

        $(document).on("click", "[data-command]", function () {
            const command = $(this).attr("data-command");

            if (command) {
                typeRun(command);
            }
        });


        // =========================================================
        // 47. AI ASSISTANT INTERACTIONS
        // =========================================================

        // One delegated click handler prevents duplicate click sounds.
        $(document).on(
            "click",
            "#pageContent .ai-playground button, " +
            "#pageContent .ai-playground [data-ai-click], " +
            "#pageContent .ai-playground [data-ai-prompt]",
            function () {
                playSound("click");
            }
        );

        // AI prompt buttons.
        $(document).on(
            "click",
            "#pageContent [data-ai-prompt]",
            function () {
                const prompt = $(this).attr("data-ai-prompt");

                $("#aiPlaygroundInput")
                    .val(prompt)
                    .trigger("focus");

                $("#aiPlaygroundForm").trigger("submit");
            }
        );



        // =========================================================
        // MARKOS AI — CLEAR CONVERSATION
        // RESTORE ORIGINAL WELCOME STATE
        // =========================================================

        $(document).on(
            "click",
            "#pageContent #aiClearChat",
            function () {

                const messages = $("#aiPlaygroundMessages");
                const form = $("#pageContent #aiPlaygroundForm");
                const input = form.find("#aiPlaygroundInput");
                const button = form.find("#aiSendButton");

                if (!messages.length) return;

                // Restore the original welcome screen.
                messages.empty();

                const welcomeState = $(`
            <div class="ai-welcome-state">

                <div class="ai-welcome-orb">
                    <div class="ai-welcome-orb-inner">
                        <i class="fa-solid fa-robot"></i>
                    </div>
                    <span class="ai-welcome-orb-ring"></span>
                    <span class="ai-welcome-orb-ring ring-two"></span>
                </div>

                <div class="ai-welcome-status">
                    <span class="ai-welcome-status-dot"></span>
                    MARKOS INTELLIGENCE SYSTEM
                </div>

                <h2>How can I help you today?</h2>

                <p>
                    I'm <strong>MARKOS AI</strong>, your personal portfolio
                    assistant. Explore my knowledge about Mark's background,
                    technical expertise, education, and development projects.
                </p>

                <div class="ai-welcome-divider">
                    <span></span>
                    <i class="fa-solid fa-terminal"></i>
                    <span></span>
                </div>

                <div class="ai-welcome-hint">
                    <i class="fa-regular fa-lightbulb"></i>
                    <span>
                        Choose a suggested prompt or type your own question below.
                    </span>
                </div>

            </div>
        `);

                messages.append(welcomeState);

                // Reset input and button.
                form.data("processing", false);

                input
                    .val("")
                    .prop("disabled", false);

                button.prop("disabled", false);

                // Restore original scroll position.
                messages.scrollTop(0);
            }
        );

        // AI playground keyboard sound.
        $(document).on(
            "input",
            "#pageContent #aiPlaygroundInput",
            function () {
                playKeyTick();
            }
        );




        // =========================================================
        // MARKOS AI — SMOOTH REAL-TIME STREAMING CHAT
        // Supports:
        // - Ollama NDJSON streaming
        // - Groq JSON responses
        // - Local FAQ fallback
        // - Immediate auto-scroll
        // - Smooth batched text rendering
        // - Live Markdown formatting
        // - Futuristic typing sound effects
        // =========================================================

        $(document).on(
            "submit",
            "#pageContent #aiPlaygroundForm",
            async function (event) {

                event.preventDefault();

                const form = $(this);
                const input = form.find("#aiPlaygroundInput");
                const button = form.find("#aiSendButton");
                const messages = $("#aiPlaygroundMessages");

                if (form.data("processing")) return;

                const message = String(input.val() || "").trim();

                if (!message || !messages.length) return;

                form.data("processing", true);

                const messageContainer = messages[0];

                // -----------------------------------------------------
                // SCROLL MANAGEMENT
                // -----------------------------------------------------

                function scrollToBottom(smooth = false) {

                    if (!messageContainer) return;

                    messageContainer.scrollTo({
                        top: messageContainer.scrollHeight,
                        behavior: smooth ? "smooth" : "auto"
                    });
                }

                function scrollAfterLayout(smooth = false) {

                    requestAnimationFrame(function () {
                        scrollToBottom(smooth);
                    });
                }

                // -----------------------------------------------------
                // FUTURISTIC TYPING SOUND
                // Uses Web Audio API. No external audio files needed.
                // -----------------------------------------------------

                let audioContext = null;
                let lastSoundTime = 0;
                let soundCounter = 0;

                function initializeAudio() {

                    try {

                        const AudioContextClass =
                            window.AudioContext || window.webkitAudioContext;

                        if (!AudioContextClass) return;

                        if (!audioContext) {
                            audioContext = new AudioContextClass();
                        }

                        if (audioContext.state === "suspended") {
                            audioContext.resume().catch(() => { });
                        }

                    } catch (error) {

                        console.warn("MARKOS AI: Audio unavailable.", error);
                    }
                }

                // Initialize audio during the user's submit interaction.
                initializeAudio();

                // -----------------------------------------------------
                // USER MESSAGE
                // -----------------------------------------------------

                const userMessage = $(`
                    <div class="ai-message ai-message-user">
                        <div class="ai-message-avatar">
                            <i class="fa-solid fa-user"></i>
                        </div>

                        <div class="ai-message-content">
                            <div class="ai-message-label">
                                YOU
                                <span class="ai-response-source">Just now</span>
                            </div>

                            <div class="ai-message-bubble"></div>
                        </div>
                    </div>
                `);

                userMessage.find(".ai-message-bubble").text(message);

                messages.append(userMessage);

                // Initialize timestamp
                userMessage.find(".ai-response-source")
                    .attr("data-timestamp", Date.now());

                if (window.updateAITimestamps) {
                    window.updateAITimestamps();
                }

                scrollAfterLayout(true);

                input.val("").prop("disabled", true);
                button.prop("disabled", true);

                setAIPromptButtonsDisabled(true);

                // -----------------------------------------------------
                // TYPING INDICATOR
                // -----------------------------------------------------

                const typingIndicator = $(`
                    <div class="ai-message ai-message-assistant ai-typing">
                        <div class="ai-message-avatar">
                            <i class="fa-solid fa-robot"></i>
                        </div>

                        <div class="ai-message-content">
                            <div class="ai-message-label">MARKOS AI</div>

                            <div class="ai-message-bubble ai-typing-bubble">
                                <span class="ai-typing-dots">
                                    <i></i>
                                    <i></i>
                                    <i></i>
                                </span>
                            </div>
                        </div>
                    </div>
                `);

                messages.append(typingIndicator);

                // Scroll again after the typing indicator is inserted.
                scrollAfterLayout(false);

                function removeTypingIndicator() {
                    typingIndicator.stop(true, true).remove();
                }

                // -----------------------------------------------------
                // ASSISTANT MESSAGE
                // -----------------------------------------------------

                let assistantMessage = null;

                let finalText = "";
                let responseSource = "ollama";

                let streamCompleted = false;
                let streamError = false;
                let telemetryTimer = null;
                let telemetryStartedAt = null;
                let telemetryData = {
                    provider: null,
                    model: null,
                    status: "INITIALIZING",
                    elapsed_ms: null,
                    input_tokens: null,
                    output_tokens: null,
                    total_tokens: null,
                    throughput_tps: null,
                    throughput_label: null,
                    temperature: null,
                    context_window: null,
                    output_limit_tokens: null,
                    model_load_ms: null,
                    prompt_eval_time_ms: null,
                    generation_time_ms: null,
                    output_tokens_estimated: false
                };

                function formatTelemetryTime(milliseconds) {

                    if (
                        milliseconds === null ||
                        milliseconds === undefined ||
                        milliseconds === "" ||
                        !Number.isFinite(Number(milliseconds)) ||
                        Number(milliseconds) < 0
                    ) {
                        return "N/A";
                    }

                    const totalMilliseconds = Math.round(Number(milliseconds));
                    const minutes = Math.floor(totalMilliseconds / 60000);
                    const seconds = Math.floor((totalMilliseconds % 60000) / 1000);
                    const remainder = totalMilliseconds % 1000;

                    if (minutes > 0) {
                        return `${minutes}:${String(seconds).padStart(2, "0")}.${String(remainder).padStart(3, "0")}`;
                    }

                    return `${seconds}.${String(remainder).padStart(3, "0")} s`;
                }

                function renderTelemetry() {

                    const panel = $("#pageContent #aiTelemetryPanel");

                    if (!panel.length) return;

                    const status = [
                        "INITIALIZING",
                        "GENERATING",
                        "COMPLETED",
                        "FALLBACK",
                        "FAILED"
                    ].includes(telemetryData.status)
                        ? telemetryData.status
                        : "INITIALIZING";

                    panel
                        .removeClass("is-initializing is-generating is-completed is-fallback is-failed")
                        .addClass(`is-${status.toLowerCase()}`);

                    panel.find("[data-telemetry-status]").text(status);

                    const formatCount = function (value, estimated) {
                        if (!Number.isFinite(Number(value))) return "N/A";
                        const count = Number(value).toLocaleString();
                        return estimated
                            ? `~ ${count} tokens`
                            : `${count} tokens`;
                    };

                    const formatValue = function (key, value) {

                        if (value === null || value === undefined || value === "") {
                            return "N/A";
                        }

                        switch (key) {
                            case "input_tokens":
                            case "output_tokens":
                            case "total_tokens":
                                return formatCount(
                                    value,
                                    key === "output_tokens" &&
                                    telemetryData.output_tokens_estimated
                                );
                            case "elapsed_ms":
                            case "model_load_ms":
                            case "prompt_eval_time_ms":
                            case "generation_time_ms":
                                return formatTelemetryTime(value);
                            case "throughput_tps":
                                return Number.isFinite(Number(value))
                                    ? `${Number(value).toFixed(2)} tok/s`
                                    : "N/A";
                            case "context_window":
                                return `${Number(value).toLocaleString()} tokens`;
                            case "output_limit_tokens":
                                return typeof value === "number"
                                    ? `${value.toLocaleString()} tokens`
                                    : String(value);
                            case "temperature":
                                return Number.isFinite(Number(value))
                                    ? Number(value).toFixed(2)
                                    : String(value);
                            default:
                                return String(value);
                        }
                    };

                    [
                        "provider",
                        "model",
                        "elapsed_ms",
                        "input_tokens",
                        "output_tokens",
                        "total_tokens",
                        "throughput_tps",
                        "temperature",
                        "context_window",
                        "output_limit_tokens",
                        "model_load_ms",
                        "prompt_eval_time_ms",
                        "generation_time_ms"
                    ].forEach(function (key) {
                        panel
                            .find(`[data-telemetry-value="${key}"]`)
                            .text(formatValue(key, telemetryData[key]));
                    });

                    panel
                        .find("[data-telemetry-throughput-label]")
                        .text(telemetryData.throughput_label || "");
                }

                function updateTelemetry(data) {

                    if (!data || typeof data !== "object") return;

                    Object.keys(data).forEach(function (key) {

                        const value = data[key];

                        if (value === null || value === undefined) return;

                        if (key === "output_tokens_estimated") {
                            telemetryData.output_tokens_estimated = value === true;
                            return;
                        }

                        if (key === "output_tokens") {
                            if (!Number.isFinite(Number(value))) return;
                            telemetryData.output_tokens = Number(value);
                            telemetryData.output_tokens_estimated = false;
                            return;
                        }

                        telemetryData[key] = value;
                    });

                    renderTelemetry();
                }

                function startTelemetryTimer() {

                    stopTelemetryTimer();
                    telemetryStartedAt = performance.now();

                    const refreshElapsedTime = function () {
                        updateTelemetry({
                            elapsed_ms: performance.now() - telemetryStartedAt
                        });
                    };

                    refreshElapsedTime();
                    telemetryTimer = setInterval(refreshElapsedTime, 250);
                }

                function stopTelemetryTimer() {

                    if (telemetryTimer !== null) {
                        clearInterval(telemetryTimer);
                        telemetryTimer = null;
                    }

                    if (
                        telemetryStartedAt !== null &&
                        !Number.isFinite(Number(telemetryData.elapsed_ms))
                    ) {
                        telemetryData.elapsed_ms = performance.now() - telemetryStartedAt;
                        renderTelemetry();
                    }

                    telemetryStartedAt = null;
                }

                function createFinalMessage() {

                    if (assistantMessage) return;

                    assistantMessage = $(`
                        <div class="ai-message ai-message-assistant">
                            <div class="ai-message-avatar">
                                <i class="fa-solid fa-robot"></i>
                            </div>

                            <div class="ai-message-content">
                                <div class="ai-message-label">
                                    MARKOS AI
                                    <span class="ai-response-source">
                                        Just now
                                    </span>
                                </div>

                                <div class="ai-message-bubble ai-message-formatted"></div>
                            </div>
                        </div>
                    `);

                    messages.append(assistantMessage);

                    scrollAfterLayout(false);
                }

                // -----------------------------------------------------
                // SMOOTH TEXT RENDERING
                //
                // Ollama can send many tiny chunks.
                // Instead of redrawing for every chunk, we collect them
                // and update the display at controlled intervals.
                // -----------------------------------------------------

                let renderTimer = null;

                function renderAssistantText() {

                    if (!assistantMessage || !finalText) return;

                    const bubble = assistantMessage.find(
                        ".ai-message-bubble"
                    );

                    // Format the accumulated response immediately.
                    if (typeof formatAIResponse === "function") {

                        bubble.html(formatAIResponse(finalText));

                    } else {

                        // Safe fallback if the formatter is unavailable.
                        bubble.text(finalText);
                    }

                    scrollToBottom(false);
                }

                function scheduleRender() {

                    if (renderTimer !== null) return;

                    // Batch incoming chunks to reduce unnecessary DOM updates.
                    renderTimer = setTimeout(function () {

                        renderTimer = null;

                        requestAnimationFrame(function () {
                            renderAssistantText();
                        });

                    }, 45);
                }

                function flushPendingRender() {

                    if (renderTimer !== null) {

                        clearTimeout(renderTimer);
                        renderTimer = null;
                    }

                    renderAssistantText();
                }

                // -----------------------------------------------------
                // APPEND GENERATED TEXT
                // -----------------------------------------------------

                function appendFinalContent(text) {

                    if (typeof text !== "string" || !text) return;

                    removeTypingIndicator();
                    createFinalMessage();

                    // Accumulate incoming text.
                    finalText += text;

                    updateTelemetry({
                        status: "GENERATING",
                        output_tokens: Math.ceil(finalText.length / 4),
                        output_tokens_estimated: true
                    });

                    // Schedule smooth rendering.
                    scheduleRender();
                }

                // -----------------------------------------------------
                // FINISH RESPONSE
                // -----------------------------------------------------


                function finishFinalMessage(source) {

                    if (!finalText || !assistantMessage) return;

                    stopTelemetryTimer();
                    updateTelemetry({
                        status: source === "local_fallback" ? "FALLBACK" : "COMPLETED"
                    });

                    // Flush the remaining streamed content.
                    flushPendingRender();

                    const isFallback = source === "local_fallback";

                    const timestampElement = assistantMessage.find(
                        ".ai-response-source"
                    );

                    if (isFallback) {

                        timestampElement
                            .text("LOCAL KNOWLEDGE")
                            .removeAttr("data-timestamp");

                    } else {

                        timestampElement.attr(
                            "data-timestamp",
                            Date.now()
                        );

                        if (window.updateAITimestamps) {
                            window.updateAITimestamps();
                        }
                    }

                    // Final formatting pass.
                    if (typeof formatAIResponse === "function") {

                        assistantMessage
                            .find(".ai-message-bubble")
                            .html(formatAIResponse(finalText));

                    }

                    if (isFallback) {
                        assistantMessage.addClass("ai-local-response");
                    }

                    scrollAfterLayout(false);

                    // Re-enable controls ONLY after final rendering.
                    input.prop("disabled", false);
                    button.prop("disabled", false);

                    setAIPromptButtonsDisabled(false);
                }

                // -----------------------------------------------------
                // ERROR MESSAGE
                // -----------------------------------------------------

                function displayError(errorMessage) {

                    if (streamError) return;

                    streamError = true;

                    stopTelemetryTimer();
                    updateTelemetry({ status: "FAILED" });
                    flushPendingRender();

                    removeTypingIndicator();

                    const errorElement = $(`
                <div class="ai-message ai-message-assistant error-message">
                    <div class="ai-message-avatar">
                        <i class="fa-solid fa-triangle-exclamation"></i>
                    </div>

                    <div class="ai-message-content">
                        <div class="ai-message-label">SYSTEM ERROR</div>

                        <div class="ai-message-bubble"></div>
                    </div>
                </div>
            `);

                    errorElement
                        .find(".ai-message-bubble")
                        .text(errorMessage);

                    messages.append(errorElement);

                    scrollAfterLayout(false);
                }

                // -----------------------------------------------------
                // NORMAL JSON RESPONSE
                // Groq + local fallback
                // -----------------------------------------------------

                function handleJsonResponse(response) {

                    if (
                        !response ||
                        response.success !== true ||
                        !response.reply
                    ) {

                        displayError(
                            response && response.reply
                                ? response.reply
                                : "MARKOS AI could not generate a response."
                        );

                        return;
                    }

                    responseSource = response.source || "unknown";

                    if (response.telemetry) {
                        updateTelemetry(response.telemetry);
                    } else if (responseSource === "local_fallback") {
                        updateTelemetry({
                            provider: "LOCAL KNOWLEDGE",
                            model: "No model inference",
                            status: "FALLBACK",
                            input_tokens: null,
                            output_tokens: null,
                            total_tokens: null,
                            throughput_tps: null,
                            temperature: null,
                            context_window: null,
                            output_limit_tokens: null,
                            model_load_ms: null,
                            generation_time_ms: null,
                            output_tokens_estimated: false
                        });
                    }

                    finalText = String(response.reply);

                    removeTypingIndicator();
                    createFinalMessage();

                    finishFinalMessage(responseSource);
                }

                // -----------------------------------------------------
                // STREAM EVENT PROCESSOR
                // Ollama sends NDJSON events.
                // -----------------------------------------------------

                function processStreamEvent(line) {

                    line = line.trim();

                    if (!line) return;

                    let event;

                    try {

                        event = JSON.parse(line);

                    } catch (error) {

                        console.warn(
                            "MARKOS AI: Invalid stream event.",
                            line
                        );

                        return;
                    }

                    switch (event.type) {

                        case "meta":
                        case "telemetry":

                            updateTelemetry(event.telemetry);

                            break;

                        case "content":

                            if (typeof event.content === "string") {
                                appendFinalContent(event.content);
                            }

                            break;

                        case "done":

                            responseSource = event.source || "ollama";

                            if (event.telemetry) {
                                updateTelemetry(event.telemetry);
                            }

                            streamCompleted = true;

                            if (finalText) {
                                finishFinalMessage(responseSource);
                            } else {
                                displayError("MARKOS AI returned an empty response.");
                            }

                            break;

                        case "error":

                            displayError(
                                event.message ||
                                "The AI request encountered an error."
                            );

                            break;

                        // Thinking events are intentionally ignored.
                    }
                }

                // -----------------------------------------------------
                // REQUEST
                // -----------------------------------------------------

                const controller = new AbortController();

                const timeoutId = setTimeout(function () {
                    controller.abort();
                }, 180000);

                try {

                    renderTelemetry();
                    startTelemetryTimer();

                    const response = await fetch("api/assistant.php", {

                        method: "POST",

                        headers: {
                            "Content-Type":
                                "application/x-www-form-urlencoded;charset=UTF-8"
                        },

                        body: new URLSearchParams({
                            message: message
                        }),

                        signal: controller.signal
                    });

                    if (!response.ok) {

                        throw new Error(
                            "Server returned HTTP " + response.status
                        );
                    }

                    const contentType = (
                        response.headers.get("content-type") || ""
                    ).toLowerCase();

                    // -------------------------------------------------
                    // JSON RESPONSE
                    // -------------------------------------------------

                    if (
                        contentType.includes("application/json") ||
                        !response.body
                    ) {

                        const json = await response.json();

                        handleJsonResponse(json);

                    } else {

                        // ---------------------------------------------
                        // REAL-TIME STREAMING RESPONSE
                        // ---------------------------------------------

                        const reader = response.body.getReader();
                        const decoder = new TextDecoder();

                        let streamBuffer = "";

                        while (true) {

                            const result = await reader.read();

                            if (result.done) break;

                            streamBuffer += decoder.decode(
                                result.value,
                                { stream: true }
                            );

                            const lines = streamBuffer.split("\n");

                            streamBuffer = lines.pop() || "";

                            lines.forEach(processStreamEvent);
                        }

                        // Process remaining decoder data.
                        streamBuffer += decoder.decode();

                        if (streamBuffer.trim()) {
                            processStreamEvent(streamBuffer);
                        }

                        // ---------------------------------------------
                        // FINAL STREAM VALIDATION
                        // ---------------------------------------------

                        if (!streamError && !streamCompleted) {
                            displayError(
                                finalText
                                    ? "The AI stream ended before completion. The response may be incomplete."
                                    : "MARKOS AI finished without returning a final answer."
                            );
                        }
                    }

                } catch (error) {

                    console.error("MARKOS AI Error:", error);

                    if (error.name === "AbortError") {

                        displayError(
                            "The AI request timed out. Please try again."
                        );

                    } else {

                        displayError(
                            error.message ||
                            "Unable to connect to MARKOS AI."
                        );
                    }

                } finally {

                    clearTimeout(timeoutId);
                    stopTelemetryTimer();

                    // Cancel any pending rendering timer.
                    if (renderTimer !== null) {

                        clearTimeout(renderTimer);
                        renderTimer = null;
                    }

                    removeTypingIndicator();

                    form.data("processing", false);

                    input
                        .prop("disabled", false)
                        .trigger("focus");

                    button.prop("disabled", false);
                    setAIPromptButtonsDisabled(false);

                    scrollAfterLayout(false);
                }
            }
        );


        // =========================================================
        // MARKOS AI — CODE BLOCK COPY BUTTON
        // =========================================================

        $(document).on(
            "click",
            "#pageContent .ai-code-copy",
            async function () {

                const button = $(this);

                const code = button
                    .closest(".ai-code-wrapper")
                    .find("pre code")
                    .first()
                    .text();

                if (!code) return;

                const originalHTML = button.html();

                try {

                    if (navigator.clipboard && window.isSecureContext) {

                        await navigator.clipboard.writeText(code);

                    } else {

                        // Fallback for local HTTP development.
                        const textarea = document.createElement("textarea");

                        textarea.value = code;

                        textarea.style.position = "fixed";
                        textarea.style.opacity = "0";

                        document.body.appendChild(textarea);

                        textarea.select();

                        const copied = document.execCommand("copy");

                        textarea.remove();

                        if (!copied) {
                            throw new Error("Copy operation failed.");
                        }
                    }

                    button.html(
                        '<i class="fa-solid fa-check"></i><span>Copied</span>'
                    );

                    button.addClass("copied");

                    setTimeout(function () {

                        button.html(originalHTML);

                        button.removeClass("copied");

                    }, 1800);

                } catch (error) {

                    console.error("MARKOS AI: Copy failed.", error);

                    button.html(
                        '<i class="fa-solid fa-xmark"></i><span>Failed</span>'
                    );

                    setTimeout(function () {
                        button.html(originalHTML);
                    }, 1800);
                }
            }
        );

        // =========================================================
        // 48. SOUND CONTROLS
        // =========================================================

        $(document).on("pointerdown keydown", function () {
            unlockAudio();
        });

        $(document).on("click", "#soundToggle", function () {
            sound.enabled = !sound.enabled;

            try {
                localStorage.setItem(
                    CONFIG.storageMuteKey,
                    sound.enabled ? "false" : "true"
                );
            } catch (_) { }

            if (!sound.enabled) {
                stopAllAudio();
            }

            syncSoundButtonUI();
        });

        // =========================================================
        // 49. STANDBY / BOOT SEQUENCE
        // =========================================================

        const BOOT_DURATION = 5040;

        const bootLines = [
            "Power interface detected",
            "MARKOS kernel image loaded",
            "CPU architecture verified",
            "Memory map initialized",
            "RAM allocation verified",
            "System environment configured",
            "Filesystem mounted",
            "Storage devices scanned",
            "Directory structure indexed",
            "Configuration files loaded",
            "System variables registered",
            "Command interpreter initialized",
            "Terminal interface prepared",
            "Shell environment configured",
            "Display engine synchronized",
            "Graphics subsystem initialized",
            "Rendering pipeline prepared",
            "Visual components registered",
            "Audio interface initialized",
            "Sound controller synchronized",
            "Input devices detected",
            "Keyboard interface prepared",
            "Pointer interface initialized",
            "JavaScript runtime initialized",
            "Application modules registered",
            "AJAX communication initialized",
            "Network interface prepared",
            "Navigation engine initialized",
            "Virtual filesystem mounted",
            "Command registry loaded",
            "System utilities registered",
            "Security policies loaded",
            "Session environment verified",
            "Resource manager initialized",
            "Background services started",
            "Interface components loaded",
            "Animation engine synchronized",
            "Portfolio resources indexed",
            "Project database initialized",
            "Profile information loaded",
            "Skills registry synchronized",
            "Experience records loaded",
            "AI interface prepared",
            "AI communication module loaded",
            "System diagnostics completed",
            "Application integrity verified",
            "Startup configuration validated",
            "All system modules operational",
            "MARKOS initialization complete"
        ];

        function initializeAccessClock() {
            const node = document.getElementById("accessClock");

            if (!node) return;

            const update = function () {
                node.textContent = new Date().toLocaleTimeString(
                    "en-GB",
                    { hour12: false }
                );
            };

            update();

            window.setInterval(update, 1000);
        }

        function startSystemBoot() {
            if (state.bootStarted) return;

            state.bootStarted = true;

            unlockAudio();

            playExclusiveEffect("system-boot", {
                volume: 0.9,
                restart: true
            });

            const button = $("#initializeSystem");

            button
                .prop("disabled", true)
                .addClass("is-initializing");

            button.hide();

            $("#accessKicker").text(
                "STARTING MARKOS ENVIRONMENT"
            );

            $("#accessDescription").text(
                "Loading system services and preparing the workspace..."
            );

            $("#accessState").html(
                '<span class="state-indicator"></span> SYSTEM STARTUP'
            );

            $("#accessFootnote").hide();

            elements.bootSequenceOutput.empty();

            $("#bootSequence").prop("hidden", false);

            $("#bootSequenceStatus").text("INITIALIZING");

            const lineInterval = BOOT_DURATION / bootLines.length;

            elements.bootSequenceOutput.css({
                maxHeight: "190px",
                overflowY: "auto",
                overflowX: "hidden",
                scrollbarWidth: "none",
                msOverflowStyle: "none"
            });

            bootLines.forEach(function (line, index) {

                const timer = setTimeout(function () {

                    const row = $('<div class="boot-sequence-line"></div>');

                    row.css({
                        fontSize: "0.75rem",
                        lineHeight: "1.25",
                        marginBottom: "1px"
                    });

                    row.append(
                        '<b>[ OK ]</b> ',
                        document.createTextNode(line)
                    );

                    elements.bootSequenceOutput.append(row);

                    playKeyTick();

                    // Auto-scroll to the latest message.
                    const output = elements.bootSequenceOutput[0];

                    if (output) {
                        output.scrollTop = output.scrollHeight;
                    }

                    // Update progress.
                    const progress = Math.min(
                        100,
                        Math.round(((index + 1) / bootLines.length) * 100)
                    );

                    $("#bootProgress").css("width", progress + "%");
                    $("#bootPercent").text(
                        String(progress).padStart(2, "0") + "%"
                    );

                }, index * lineInterval);

                state.bootTimers.push(timer);
            });

            const finishTimer = setTimeout(function () {
                $("#bootSequenceStatus").text("SYSTEM READY");

                document.body.classList.remove("os-locked");

                document.body.classList.add("os-authenticated");

                $("#osAccess").addClass("access-exit");

                setTimeout(function () {
                    $("#osAccess").remove();

                    state.currentDirectory = SYSTEM.home;

                    updatePrompt();

                    execute("browser /var/www/html/home.html");

                }, 560);

            }, BOOT_DURATION);

            state.bootTimers.push(finishTimer);
        }

        $(document).on(
            "click",
            "#initializeSystem",
            startSystemBoot
        );

        // =========================================================
        // 50. INITIALIZATION
        // =========================================================

        function initializeApplication() {
            initializeMatrix();

            initializeAudio();

            syncSoundButtonUI();
            initializeCommandPalette();

            initializeAccessClock();

            if (elements.year.length) {
                elements.year.text(new Date().getFullYear());
            }

            updatePrompt();

            // No automatic boot.
            // The user must click INITIALIZE SYSTEM.
        }

        initializeApplication();
    }
});
