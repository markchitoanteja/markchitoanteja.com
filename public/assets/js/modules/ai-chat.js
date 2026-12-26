(function (window, document) {
    "use strict";

    window.MarkOSModules = window.MarkOSModules || {};
    window.MarkOSModules.aiChat = function (app) {
        const $ = app.$;
        const escapeHTML = app.terminal.escapeHTML;
        const playKeyTick = app.audio.playKeyTick;
        const TIME_ZONE = "Asia/Manila";

        function manilaDateKey(date) {
            return new Intl.DateTimeFormat("en-CA", {
                timeZone: TIME_ZONE,
                year: "numeric",
                month: "2-digit",
                day: "2-digit"
            }).format(date);
        }

        function setAIPromptButtonsDisabled(disabled) {
            $(".ai-prompt-list button")
                .prop("disabled", disabled)
                .toggleClass("disabled", disabled)
                .attr("aria-disabled", disabled ? "true" : "false");
        }

        const TIMESTAMP_SELECTOR = ".ai-response-source";

        function formatAITimestamp(timestamp) {
            const date = new Date(Number(timestamp));
            const now = new Date();
            if (Number.isNaN(date.getTime())) return "";
            const elapsed = Math.max(0, now.getTime() - date.getTime());
            const minutes = Math.floor(elapsed / 60000);
            if (minutes < 1) return "Just now";
            if (minutes < 60) return minutes === 1 ? "1 minute ago" : `${minutes} minutes ago`;
            const sameDay = manilaDateKey(date) === manilaDateKey(now);
            if (sameDay) {
                return new Intl.DateTimeFormat("en-PH", {
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: true,
                    timeZone: TIME_ZONE
                }).format(date).toLowerCase();
            }
            if (elapsed < 7 * 24 * 60 * 60 * 1000) {
                return new Intl.DateTimeFormat("en-PH", {
                    weekday: "long",
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: true,
                    timeZone: TIME_ZONE
                }).format(date);
            }
            return new Intl.DateTimeFormat("en-PH", {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
                hour12: true,
                timeZone: TIME_ZONE
            }).format(date);
        }

        function updateAITimestamps() {
            document.querySelectorAll(TIMESTAMP_SELECTOR).forEach(function (element) {
                const timestamp = element.dataset.timestamp;
                if (!timestamp) return;
                const formatted = formatAITimestamp(timestamp);
                if (formatted && element.textContent !== formatted) element.textContent = formatted;
            });
        }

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

                    if (href.startsWith("#ask:")) {
                        link.classList.add("ai-fallback-topic");
                    }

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

                fragment.querySelectorAll("ul").forEach(function (list) {
                    if (list.querySelector(".ai-fallback-topic")) {
                        list.classList.add("ai-fallback-topic-list");
                    }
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

        function initialize() {
            updateAITimestamps();
            window.setInterval(updateAITimestamps, 15000);
            window.updateAITimestamps = updateAITimestamps;
            window.formatAITimestamp = formatAITimestamp;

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

            // Clickable topics in the offline fallback answer.
            $(document).on(
                "click",
                "#pageContent #aiPlaygroundMessages a.ai-fallback-topic",
                function (event) {
                    event.preventDefault();

                    const href = $(this).attr("href") || "";
                    const encodedPrompt = href.slice("#ask:".length);
                    const prompt = new URLSearchParams(
                        "prompt=" + encodedPrompt
                    ).get("prompt");

                    if (!prompt) return;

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

                    let shouldFollowOutput = true;
                    let previousTouchY = null;
                    let previousPointerScrollTop = messageContainer.scrollTop;
                    let pointerIsDown = false;

                    function isNearBottom() {
                        return (
                            messageContainer.scrollHeight -
                            messageContainer.scrollTop -
                            messageContainer.clientHeight
                        ) <= 16;
                    }

                    function resumeOutputFollowAtBottom() {
                        requestAnimationFrame(function () {
                            if (isNearBottom()) {
                                shouldFollowOutput = true;
                            }
                        });
                    }

                    function handleUserWheel(event) {
                        if (event.deltaY < 0) {
                            shouldFollowOutput = false;
                        } else if (event.deltaY > 0) {
                            resumeOutputFollowAtBottom();
                        }
                    }

                    function handleTouchStart(event) {
                        previousTouchY = event.touches.length
                            ? event.touches[0].clientY
                            : null;
                    }

                    function handleTouchMove(event) {
                        if (!event.touches.length || previousTouchY === null) return;

                        const currentTouchY = event.touches[0].clientY;
                        if (currentTouchY > previousTouchY) {
                            shouldFollowOutput = false;
                        } else if (currentTouchY < previousTouchY) {
                            resumeOutputFollowAtBottom();
                        }

                        previousTouchY = currentTouchY;
                    }

                    function handleTouchEnd() {
                        previousTouchY = null;
                    }

                    function handlePointerDown() {
                        pointerIsDown = true;
                        previousPointerScrollTop = messageContainer.scrollTop;
                    }

                    function handlePointerUp() {
                        pointerIsDown = false;
                    }

                    function handlePointerScroll() {
                        if (!pointerIsDown) return;

                        const currentScrollTop = messageContainer.scrollTop;
                        if (currentScrollTop < previousPointerScrollTop) {
                            shouldFollowOutput = false;
                        } else if (isNearBottom()) {
                            shouldFollowOutput = true;
                        }

                        previousPointerScrollTop = currentScrollTop;
                    }

                    messageContainer.addEventListener(
                        "wheel",
                        handleUserWheel,
                        { passive: true }
                    );
                    messageContainer.addEventListener(
                        "touchstart",
                        handleTouchStart,
                        { passive: true }
                    );
                    messageContainer.addEventListener(
                        "touchmove",
                        handleTouchMove,
                        { passive: true }
                    );
                    messageContainer.addEventListener(
                        "touchend",
                        handleTouchEnd,
                        { passive: true }
                    );
                    messageContainer.addEventListener(
                        "pointerdown",
                        handlePointerDown
                    );
                    messageContainer.addEventListener(
                        "scroll",
                        handlePointerScroll,
                        { passive: true }
                    );
                    window.addEventListener("pointerup", handlePointerUp);

                    function scrollToBottom(smooth = false) {

                        if (!messageContainer) return;

                        messageContainer.scrollTo({
                            top: messageContainer.scrollHeight,
                            behavior: smooth ? "smooth" : "auto"
                        });
                    }

                    function scrollAfterLayout(smooth = false, shouldFollow = true) {

                        if (!shouldFollow) return;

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
                    const defaultOfflineFallbackPrefix =
                        "I’m currently operating in offline fallback mode.";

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

                        const shouldFollow =
                            shouldFollowOutput && isNearBottom();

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

                        scrollAfterLayout(false, shouldFollow);
                    }

                    // -----------------------------------------------------
                    // SMOOTH TEXT RENDERING
                    //
                    // Ollama can send many tiny chunks.
                    // Instead of redrawing for every chunk, we collect them
                    // and update the display at controlled intervals.
                    // -----------------------------------------------------

                    let renderTimer = null;

                    function brandMarkosText(container) {
                        const root = container && container[0] ? container[0] : container;
                        if (!root) return;

                        const walker = document.createTreeWalker(
                            root,
                            NodeFilter.SHOW_TEXT,
                            {
                                acceptNode(textNode) {
                                    if (!textNode.nodeValue.includes("MARKOS")) {
                                        return NodeFilter.FILTER_REJECT;
                                    }

                                    const parent = textNode.parentElement;
                                    if (
                                        parent &&
                                        (parent.closest("pre, code, .ai-brand-os") ||
                                            parent.classList.contains("ai-brand-os"))
                                    ) {
                                        return NodeFilter.FILTER_REJECT;
                                    }

                                    return NodeFilter.FILTER_ACCEPT;
                                }
                            }
                        );

                        let textNode;
                        while ((textNode = walker.nextNode())) {
                            const parts = textNode.nodeValue.split("MARKOS");
                            if (parts.length < 2) continue;

                            const fragment = document.createDocumentFragment();
                            parts.forEach(function (part, index) {
                                fragment.append(document.createTextNode(part));
                                if (index < parts.length - 1) {
                                    fragment.append(document.createTextNode("MARK"));
                                    const os = document.createElement("span");
                                    os.className = "ai-brand-os";
                                    os.textContent = "OS";
                                    fragment.append(os);
                                }
                            });
                            textNode.replaceWith(fragment);
                        }
                    }

                    function renderAssistantText() {

                        if (!assistantMessage || !finalText) return;

                        const shouldFollow =
                            shouldFollowOutput && isNearBottom();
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
                        brandMarkosText(bubble);

                        if (shouldFollow) {
                            scrollToBottom(false);
                        }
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


                    function finishFinalMessage(source, responseAlreadyRendered = false) {

                        if (!finalText || !assistantMessage) return;

                        stopTelemetryTimer();
                        updateTelemetry({
                            status: source === "local_fallback" ? "FALLBACK" : "COMPLETED"
                        });

                        if (!responseAlreadyRendered) {
                            // Flush the remaining streamed content.
                            flushPendingRender();
                        }

                        const shouldFollow =
                            shouldFollowOutput && isNearBottom();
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
                        if (
                            !responseAlreadyRendered &&
                            typeof formatAIResponse === "function"
                        ) {

                            const finalBubble = assistantMessage.find(
                                ".ai-message-bubble"
                            );
                            finalBubble.html(formatAIResponse(finalText));
                            brandMarkosText(finalBubble);

                        }

                        if (isFallback) {
                            assistantMessage.addClass("ai-local-response");
                        }

                        scrollAfterLayout(false, shouldFollow);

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

                        const shouldFollow =
                            shouldFollowOutput && isNearBottom();
                        messages.append(errorElement);

                        scrollAfterLayout(false, shouldFollow);
                    }

                    // -----------------------------------------------------
                    // NORMAL JSON RESPONSE
                    // Groq + local fallback
                    // -----------------------------------------------------

                    async function handleJsonResponse(response) {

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

                        const responseText = String(response.reply);
                        const isDefaultOfflineFallback =
                            response.default_fallback === true ||
                            responseText.startsWith(defaultOfflineFallbackPrefix);

                        if (isDefaultOfflineFallback) {
                            finalText = responseText;
                            removeTypingIndicator();
                            createFinalMessage();
                            renderAssistantText();
                            finishFinalMessage(responseSource, true);
                            return;
                        }

                        const words = responseText.match(/\S+\s*/g) || [];

                        if (!words.length) {
                            finalText = responseText;
                            removeTypingIndicator();
                            createFinalMessage();
                            finishFinalMessage(responseSource);
                            return;
                        }

                        for (let index = 0; index < words.length; index++) {
                            appendFinalContent(words[index]);

                            if (index < words.length - 1) {
                                await new Promise(function (resolve) {
                                    window.setTimeout(resolve, 55);
                                });
                            }
                        }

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

                        if (typeof app.loadAiDependencies === "function") {
                            await app.loadAiDependencies();
                        }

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

                            await handleJsonResponse(json);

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
                        messageContainer.removeEventListener(
                            "wheel",
                            handleUserWheel
                        );
                        messageContainer.removeEventListener(
                            "touchstart",
                            handleTouchStart
                        );
                        messageContainer.removeEventListener(
                            "touchmove",
                            handleTouchMove
                        );
                        messageContainer.removeEventListener(
                            "touchend",
                            handleTouchEnd
                        );
                        messageContainer.removeEventListener(
                            "pointerdown",
                            handlePointerDown
                        );
                        messageContainer.removeEventListener(
                            "scroll",
                            handlePointerScroll
                        );
                        window.removeEventListener("pointerup", handlePointerUp);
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
        }

        return { initialize: initialize, updateAITimestamps: updateAITimestamps };
    };
})(window, document);
