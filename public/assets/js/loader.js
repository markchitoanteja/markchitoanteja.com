(function () {
    "use strict";

    // ==========================================
    // MARKOS CONFIGURATION
    // ==========================================

    const MINIMUM_SCREEN_WIDTH = 992;
    const MINIMUM_LOADER_DURATION = 3000;
    const RESOURCE_LOAD_TIMEOUT = 25000;

    const root = document.getElementById("root");

    if (!root || !document.body) {
        console.error("MARKOS: Root element or document body not found.");
        return;
    }

    const buildId = root.dataset.buildId || "";
    const buildNumber = root.dataset.buildNumber || "";
    let assetVersions = {};

    try {
        assetVersions = JSON.parse(root.dataset.assetVersions || "{}");
    } catch (error) {
        console.error("MARKOS: Asset version metadata is invalid.", error);
    }

    function assetVersionQuery(path) {
        const normalizedPath = String(path).replace(/^\/+/, "");
        const version = assetVersions[normalizedPath] || buildId;

        return version
            ? "?v=" + encodeURIComponent(version) +
                (buildNumber ? "&b=" + encodeURIComponent(buildNumber) : "")
            : "";
    }

    function versionedScriptUrl(path) {
        const query = "path=" + encodeURIComponent(path);
        const version = assetVersionQuery(path);

        return "assets/js/serve.php?" + query + (
            version
                ? "&" + version.slice(1)
                : ""
        );
    }

    const screenQuery = window.matchMedia(
        "(max-width: " + (MINIMUM_SCREEN_WIDTH - 1) + "px)"
    );

    function addPreconnect(origin, useCors) {
        const existing = document.querySelector(
            'link[rel="preconnect"][href="' + origin + '"]'
        );

        if (existing) return;

        const link = document.createElement("link");
        link.rel = "preconnect";
        link.href = origin;

        if (useCors) {
            link.crossOrigin = "anonymous";
        }

        document.head.appendChild(link);
    }

    function prepareDesktopResources() {
        if (screenQuery.matches) return;

        addPreconnect("https://cdnjs.cloudflare.com", false);
        addPreconnect("https://cdn.jsdelivr.net", false);
        addPreconnect("https://fonts.googleapis.com", false);
        addPreconnect("https://fonts.gstatic.com", true);

        if (document.getElementById("markos-google-fonts")) return;

        const fonts = document.createElement("link");
        fonts.id = "markos-google-fonts";
        fonts.rel = "stylesheet";
        fonts.href = "https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;600;700&display=swap";
        fonts.media = "print";
        fonts.onload = function () {
            fonts.media = "all";
        };
        fonts.onerror = function () {
            fonts.media = "all";
            console.warn("MARKOS: Web fonts are unavailable; using system fonts.");
        };

        document.head.appendChild(fonts);
    }

    let applicationLoaded = false;
    let applicationLoading = false;
    let applicationScript = null;
    let aiDependenciesPromise = null;

    let mobileController = null;
    let mobileRequestId = 0;

    let loaderStartedAt = 0;
    let loaderTimer = null;

    // ==========================================
    // FIRST-VISIT DETECTION
    // ==========================================

    let showInitialLoader = true;

    try {
        showInitialLoader =
            sessionStorage.getItem("markos_initialized") !== "true";
    } catch (error) {
        console.warn(
            "MARKOS: Session storage unavailable.",
            error
        );
    }

    // ==========================================
    // CRITICAL LOADER CSS
    // ==========================================

    function injectLoaderStyles() {
        if (document.getElementById("markos-loader-styles")) {
            return;
        }

        const style = document.createElement("style");

        style.id = "markos-loader-styles";

        style.textContent = `
            html, body {
                min-height: 100%;
                margin: 0;
                background: #030712 !important;
            }

            body.loader-active {
                overflow: hidden !important;
                background: #030712 !important;
            }

            body.loader-active #root,
            body.loader-active #deviceNotice {
                visibility: hidden !important;
            }

            .markos-loader {
                position: fixed;
                inset: 0;
                z-index: 2147483000;
                display: grid;
                place-items: center;
                overflow: hidden;
                color: #dffaff;

                background:
                    radial-gradient(
                        ellipse at 50% 45%,
                        rgba(8,145,178,.13),
                        transparent 48%
                    ),
                    radial-gradient(
                        ellipse at 50% 100%,
                        rgba(91,33,182,.13),
                        transparent 50%
                    ),
                    #030712;

                font-family:
                    ui-monospace,
                    SFMono-Regular,
                    Menlo,
                    Consolas,
                    monospace;

                opacity: 1;
                visibility: visible;

                transition:
                    opacity .45s ease,
                    visibility .45s ease;

                isolation: isolate;
            }

            .markos-loader::before {
                content: "";
                position: absolute;
                inset: 0;
                pointer-events: none;
                opacity: .22;

                background-image:
                    linear-gradient(
                        rgba(56,189,248,.10) 1px,
                        transparent 1px
                    ),
                    linear-gradient(
                        90deg,
                        rgba(56,189,248,.10) 1px,
                        transparent 1px
                    );

                background-size: 42px 42px;

                mask-image: linear-gradient(
                    to bottom,
                    transparent,
                    #000 20%,
                    #000 80%,
                    transparent
                );
            }

            .markos-loader::after {
                content: "";
                position: absolute;
                left: 0;
                right: 0;
                top: -20%;
                height: 20%;
                pointer-events: none;
                opacity: .45;

                background: linear-gradient(
                    transparent,
                    rgba(34,211,238,.12),
                    transparent
                );

                animation: markos-scan 3.8s linear infinite;
            }

            .markos-loader.loader-hidden {
                opacity: 0;
                visibility: hidden;
                pointer-events: none;
            }

            .markos-loader-content {
                position: relative;
                z-index: 1;
                width: min(390px, calc(100vw - 44px));
                text-align: center;
            }

            .markos-loader-hud {
                position: relative;
                width: 166px;
                height: 166px;
                margin: 0 auto 28px;
                display: grid;
                place-items: center;
            }

            .markos-loader-ring {
                position: absolute;
                inset: 0;
                border: 1px solid rgba(34,211,238,.23);
                border-radius: 50%;

                box-shadow:
                    0 0 24px rgba(6,182,212,.08),
                    inset 0 0 22px rgba(6,182,212,.05);
            }

            .markos-loader-ring.ring-one {
                border-top-color: #22d3ee;
                border-right-color: rgba(34,211,238,.55);
                animation: markos-spin 5s linear infinite;
            }

            .markos-loader-ring.ring-two {
                inset: 12px;
                border-bottom: 1px solid #8b5cf6;
                border-left: 1px solid rgba(139,92,246,.5);
                animation: markos-spin-reverse 7s linear infinite;
            }

            .markos-loader-ring.ring-three {
                inset: 27px;
                border-style: dashed;
                border-color: rgba(56,189,248,.28);
                animation: markos-spin 18s linear infinite;
            }

            .markos-loader-core {
                width: 82px;
                height: 82px;

                display: grid;
                place-items: center;

                border: 1px solid rgba(103,232,249,.5);
                border-radius: 22px;

                color: #a5f3fc;
                font-size: 29px;
                font-weight: 800;
                letter-spacing: -3px;

                background: linear-gradient(
                    145deg,
                    rgba(8,145,178,.22),
                    rgba(30,41,59,.72)
                );

                box-shadow:
                    0 0 32px rgba(34,211,238,.18),
                    inset 0 0 20px rgba(34,211,238,.08);

                text-shadow: 0 0 18px rgba(34,211,238,.8);

                animation: markos-pulse 2s ease-in-out infinite;
            }

            .markos-loader-brand {
                margin: 0;
                color: #e0faff;
                font-size: 25px;
                font-weight: 800;
                letter-spacing: .28em;
                padding-left: .28em;

                text-shadow: 0 0 18px rgba(34,211,238,.35);
            }

            .markos-loader-subtitle {
                margin: 9px 0 25px;
                color: #64748b;
                font-size: 9px;
                letter-spacing: .22em;
                text-transform: uppercase;
            }

            .markos-loader-status {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 9px;
                margin-bottom: 13px;

                color: #67e8f9;
                font-size: 10px;
                letter-spacing: .13em;
                text-transform: uppercase;
            }

            .markos-loader-dot {
                width: 6px;
                height: 6px;
                border-radius: 50%;

                background: #22d3ee;
                box-shadow: 0 0 10px #22d3ee;

                animation: markos-blink 1s steps(2,end) infinite;
            }

            .markos-loader-track {
                height: 2px;
                overflow: hidden;
                background: rgba(71,85,105,.45);

                box-shadow: 0 0 12px rgba(34,211,238,.08);
            }

            .markos-loader-progress {
                width: 35%;
                height: 100%;

                background: linear-gradient(
                    90deg,
                    transparent,
                    #22d3ee,
                    #a78bfa,
                    transparent
                );

                box-shadow: 0 0 12px #22d3ee;

                animation: markos-progress 1.65s ease-in-out infinite;
            }

            .markos-loader-footer {
                margin-top: 17px;
                color: #475569;
                font-size: 9px;
                letter-spacing: .12em;
                text-transform: uppercase;
            }

            @keyframes markos-spin {
                to { transform: rotate(360deg); }
            }

            @keyframes markos-spin-reverse {
                to { transform: rotate(-360deg); }
            }

            @keyframes markos-pulse {
                0%, 100% {
                    transform: scale(1);
                    filter: brightness(1);
                }

                50% {
                    transform: scale(1.045);
                    filter: brightness(1.3);
                }
            }

            @keyframes markos-progress {
                0% { transform: translateX(-120%); }
                100% { transform: translateX(310%); }
            }

            @keyframes markos-scan {
                from { transform: translateY(0); }
                to { transform: translateY(650%); }
            }

            @keyframes markos-blink {
                50% { opacity: .25; }
            }

            .loader-error-screen {
                min-height: 100vh;
                display: grid;
                place-items: center;
                padding: 30px;
                color: #e2e8f0;
                background: #030712;
                text-align: center;
                font-family: ui-monospace, monospace;
            }

            .loader-error-icon {
                color: #fb7185;
                font-size: 34px;
                margin-bottom: 18px;
            }

            .loader-error-title {
                color: #fda4af;
                letter-spacing: .12em;
                font-size: 19px;
            }

            .loader-error-message {
                color: #94a3b8;
                margin: 14px 0 22px;
            }

            .loader-retry-button {
                padding: 12px 18px;
                border: 1px solid #22d3ee;
                border-radius: 4px;
                color: #a5f3fc;
                background: rgba(8,145,178,.12);
                font: inherit;
                font-size: 11px;
                letter-spacing: .1em;
                cursor: pointer;
            }

            .loader-retry-button:hover {
                background: rgba(8,145,178,.25);
            }

            @media (max-width: 480px) {
                .markos-loader-hud {
                    width: 142px;
                    height: 142px;
                }

                .markos-loader-core {
                    width: 72px;
                    height: 72px;
                    font-size: 25px;
                }

                .markos-loader-brand {
                    font-size: 22px;
                }
            }

            @media (prefers-reduced-motion: reduce) {
                .markos-loader *,
                .markos-loader::after {
                    animation-duration: .01ms !important;
                    animation-iteration-count: 1 !important;
                }

                .markos-loader {
                    transition: none;
                }
            }
        `;

        (document.head || document.documentElement).appendChild(style);
    }

    // ==========================================
    // CREATE LOADER
    // ==========================================

    function createLoader() {
        let loader = document.getElementById("markosLoader");

        if (loader) return loader;

        loader = document.createElement("div");

        loader.id = "markosLoader";
        loader.className = "markos-loader";

        loader.setAttribute("role", "status");
        loader.setAttribute("aria-live", "polite");

        loader.innerHTML = `
            <div class="markos-loader-content">

                <div class="markos-loader-hud" aria-hidden="true">
                    <span class="markos-loader-ring ring-one"></span>
                    <span class="markos-loader-ring ring-two"></span>
                    <span class="markos-loader-ring ring-three"></span>
                    <span class="markos-loader-core">M</span>
                </div>

                <h1 class="markos-loader-brand">MARKOS</h1>

                <p class="markos-loader-subtitle">
                    Personal Technology Portfolio
                </p>

                <div class="markos-loader-status">
                    <span class="markos-loader-dot"></span>
                    <span id="markosLoaderMessage">
                        Initializing system
                    </span>
                </div>

                <div class="markos-loader-track">
                    <div class="markos-loader-progress"></div>
                </div>

                <div class="markos-loader-footer">
                    Secure environment · Please wait
                </div>

            </div>
        `;

        if (!showInitialLoader) {
            loader.classList.add("loader-hidden");
        }

        document.body.appendChild(loader);

        return loader;
    }

    injectLoaderStyles();

    const loader = createLoader();

    const deviceNotice = document.createElement("div");

    deviceNotice.id = "deviceNotice";
    deviceNotice.hidden = true;

    document.body.appendChild(deviceNotice);

    // ==========================================
    // LOADER CONTROLS
    // ==========================================

    function showLoader(message) {
        if (!showInitialLoader) return;

        clearTimeout(loaderTimer);

        loaderStartedAt = loaderStartedAt || Date.now();

        const messageNode = document.getElementById(
            "markosLoaderMessage"
        );

        if (messageNode && message) {
            messageNode.textContent = message;
        }

        document.body.classList.add("loader-active");
        document.body.classList.remove("loader-complete");

        loader.classList.remove("loader-hidden");
    }

    function hideLoader(force) {

        if (!showInitialLoader) {
            loader.classList.add("loader-hidden");

            document.body.classList.remove("loader-active");
            document.body.classList.add("loader-complete");

            return;
        }

        const elapsed = Date.now() - loaderStartedAt;

        const delay = force
            ? 0
            : Math.max(
                0,
                MINIMUM_LOADER_DURATION - elapsed
            );

        clearTimeout(loaderTimer);

        loaderTimer = setTimeout(function () {

            loader.classList.add("loader-hidden");

            document.body.classList.remove("loader-active");
            document.body.classList.add("loader-complete");

            loaderStartedAt = 0;

        }, delay);
    }

    // ==========================================
    // LOAD JAVASCRIPT DEPENDENCIES
    // ==========================================

    function loadDependency(id, src, isAvailable) {

        if (isAvailable()) {
            return Promise.resolve();
        }

        let script = document.getElementById(id);

        return new Promise(function (resolve, reject) {
            let timeoutId;

            if (script && script.dataset.markosLoaded === "true") {
                if (isAvailable()) {
                    resolve();
                    return;
                }
            }

            if (!script) {
                script = document.createElement("script");

                script.id = id;
                script.src = src;
                script.async = true;
            }

            function cleanup() {
                window.clearTimeout(timeoutId);
                script.removeEventListener("load", onLoad);
                script.removeEventListener("error", onError);
            }

            function onLoad() {
                cleanup();

                if (!isAvailable()) {
                    reject(
                        new Error(
                            "Dependency API unavailable: " + src
                        )
                    );

                    return;
                }

                script.dataset.markosLoaded = "true";

                resolve();
            }

            function onError() {
                cleanup();
                script.remove();

                reject(
                    new Error("Unable to load dependency: " + src)
                );
            }

            script.addEventListener("load", onLoad, { once: true });
            script.addEventListener("error", onError, { once: true });

            timeoutId = window.setTimeout(function () {
                cleanup();
                script.remove();
                reject(new Error("Timed out loading dependency: " + src));
            }, RESOURCE_LOAD_TIMEOUT);

            if (!script.isConnected) {
                document.head.appendChild(script);
            }
        });
    }

    function loadDependencies() {

        showLoader("Loading system dependencies");

        return loadDependency(
            "markos-jquery",
            "https://cdnjs.cloudflare.com/ajax/libs/jquery/3.7.1/jquery.min.js",
            function () {
                return typeof window.jQuery !== "undefined";
            }
        );
    }

    function loadAiDependencies() {
        if (
            typeof window.marked !== "undefined" &&
            typeof window.DOMPurify !== "undefined"
        ) {
            return Promise.resolve();
        }

        if (aiDependenciesPromise) {
            return aiDependenciesPromise;
        }

        const requiredDependencies = Promise.all([
            loadDependency(
                "markos-marked",
                "https://cdn.jsdelivr.net/npm/marked@15.0.12/marked.min.js",
                function () {
                    return typeof window.marked !== "undefined";
                }
            ),
            loadDependency(
                "markos-dompurify",
                "https://cdn.jsdelivr.net/npm/dompurify@3.5.1/dist/purify.min.js",
                function () {
                    return typeof window.DOMPurify !== "undefined";
                }
            )
        ]);

        const optionalHighlighter = Promise.all([
            loadDependency(
                "markos-highlightjs",
                "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/highlight.min.js",
                function () {
                    return (
                        typeof window.hljs !== "undefined" &&
                        typeof window.hljs.highlightElement === "function"
                    );
                }
            ),
            loadStylesheet(
                "markos-highlightjs-theme",
                "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/styles/github-dark.min.css"
            )
        ]).catch(function (error) {
            console.warn("MARKOS AI: Code highlighting is unavailable.", error);
        });

        aiDependenciesPromise = Promise.all([
            requiredDependencies,
            optionalHighlighter
        ]).catch(function (error) {
            aiDependenciesPromise = null;
            throw error;
        });

        return aiDependenciesPromise;
    }

    window.MarkOSLoader = window.MarkOSLoader || {};
    window.MarkOSLoader.loadAiDependencies = loadAiDependencies;

    // ==========================================
    // LOAD STYLESHEETS
    // ==========================================

    function loadStylesheet(id, href) {

        return new Promise(function (resolve, reject) {
            let timeoutId;

            let link = document.getElementById(id);

            if (link && link.dataset.markosLoaded === "true") {
                resolve();
                return;
            }

            if (!link) {
                link = document.createElement("link");

                link.id = id;
                link.rel = "stylesheet";
                link.href = href;
            }

            function cleanup() {
                window.clearTimeout(timeoutId);
                link.removeEventListener("load", onLoad);
                link.removeEventListener("error", onError);
            }

            function onLoad() {
                cleanup();
                link.dataset.markosLoaded = "true";
                resolve();
            }

            function onError() {
                cleanup();
                link.remove();

                reject(
                    new Error("Unable to load stylesheet: " + href)
                );
            }

            link.addEventListener("load", onLoad, { once: true });
            link.addEventListener("error", onError, { once: true });

            timeoutId = window.setTimeout(function () {
                cleanup();
                link.remove();
                reject(new Error("Timed out loading stylesheet: " + href));
            }, RESOURCE_LOAD_TIMEOUT);

            if (!link.isConnected) {
                document.head.appendChild(link);
            }
        });
    }

    function loadStylesheets() {

        showLoader("Loading visual interface");

        return Promise.all([

            loadStylesheet(
                "markos-bootstrap",
                "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css"
            ),

            loadStylesheet(
                "markos-fontawesome",
                "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css"
            ),

            loadStylesheet(
                "markos-main-styles",
                "assets/css/style-bundle.php" +
                assetVersionQuery("assets/css/style.css")
            )

        ]);
    }

    // ==========================================
    // LOAD APPLICATION MODULES
    // ==========================================

    function loadApplicationModule(id, path, isAvailable) {

        if (isAvailable()) {
            return Promise.resolve();
        }

        let script = document.getElementById(id);

        return new Promise(function (resolve, reject) {
            let timeoutId;

            if (script && script.dataset.markosLoaded === "true") {
                if (isAvailable()) {
                    resolve();
                    return;
                }

                script.remove();

                reject(
                    new Error("Application module API unavailable: " + path)
                );

                return;
            }

            if (!script) {
                script = document.createElement("script");
                script.id = id;
                script.src = versionedScriptUrl(path);
                script.async = true;
            }

            function cleanup() {
                window.clearTimeout(timeoutId);
                script.removeEventListener("load", onLoad);
                script.removeEventListener("error", onError);
            }

            function onLoad() {
                cleanup();

                if (!isAvailable()) {
                    script.remove();

                    reject(
                        new Error("Application module API unavailable: " + path)
                    );

                    return;
                }

                script.dataset.markosLoaded = "true";
                resolve();
            }

            function onError() {
                cleanup();
                script.remove();

                reject(
                    new Error("Unable to load application module: " + path)
                );
            }

            script.addEventListener("load", onLoad, { once: true });
            script.addEventListener("error", onError, { once: true });

            timeoutId = window.setTimeout(function () {
                cleanup();
                script.remove();
                reject(new Error("Timed out loading application module: " + path));
            }, RESOURCE_LOAD_TIMEOUT);

            if (!script.isConnected) {
                document.head.appendChild(script);
            }
        });
    }

    function loadApplicationModules() {

        showLoader("Loading application modules");

        const modules = [
            {
                id: "markos-contact-module",
                path: "assets/js/modules/contact.js",
                name: "contact"
            },
            {
                id: "markos-audio-module",
                path: "assets/js/modules/audio.js",
                name: "audio"
            },
            {
                id: "markos-developer-tools-module",
                path: "assets/js/modules/developer-tools.js",
                name: "developerTools"
            },
            {
                id: "markos-admin-panel-module",
                path: "assets/js/modules/admin-panel.js",
                name: "adminPanel"
            },
            {
                id: "markos-visitor-analytics-module",
                path: "assets/js/modules/visitor-analytics.js",
                name: "visitorAnalytics"
            },
            {
                id: "markos-terminal-module",
                path: "assets/js/modules/terminal.js",
                name: "terminal"
            },
            {
                id: "markos-matrix-module",
                path: "assets/js/modules/matrix.js",
                name: "matrix"
            },
            {
                id: "markos-ai-chat-module",
                path: "assets/js/modules/ai-chat.js",
                name: "aiChat"
            },
            {
                id: "markos-project-gallery-module",
                path: "assets/js/modules/project-gallery.js",
                name: "projectGallery"
            }
        ];

        return Promise.all(modules.map(function (module) {
            return loadApplicationModule(
                module.id,
                module.path,
                function () {
                    return Boolean(
                        window.MarkOSModules &&
                        typeof window.MarkOSModules[module.name] === "function"
                    );
                }
            );
        }));
    }

    // ==========================================
    // LOAD MAIN APPLICATION
    // ==========================================

    function loadMainScript() {

        if (applicationScript && applicationScript.dataset.markosLoaded === "true") {
            return Promise.resolve();
        }

        if (applicationScript && !applicationScript.isConnected) {
            applicationScript = null;
        }

        return new Promise(function (resolve, reject) {
            let timeoutId;

            let script = document.getElementById("markos-main-script");

            if (script && script.dataset.markosLoaded === "true") {
                applicationScript = script;
                resolve();
                return;
            }

            if (!script) {
                script = document.createElement("script");
                script.id = "markos-main-script";
                script.src = versionedScriptUrl("assets/js/main.js");
                script.async = true;
            }

            applicationScript = script;

            function cleanup() {
                window.clearTimeout(timeoutId);
                script.removeEventListener("load", onLoad);
                script.removeEventListener("error", onError);
            }

            function onLoad() {
                cleanup();
                script.dataset.markosLoaded = "true";
                resolve();
            }

            function onError() {
                cleanup();
                script.remove();

                if (applicationScript === script) {
                    applicationScript = null;
                }

                reject(
                    new Error("Unable to load main application script.")
                );
            }

            script.addEventListener("load", onLoad, { once: true });
            script.addEventListener("error", onError, { once: true });

            timeoutId = window.setTimeout(function () {
                cleanup();
                script.remove();

                if (applicationScript === script) {
                    applicationScript = null;
                }

                reject(new Error("Timed out loading the main application script."));
            }, RESOURCE_LOAD_TIMEOUT);

            if (!script.isConnected) {
                document.body.appendChild(script);
            }
        });
    }

    // ==========================================
    // ERROR HANDLING
    // ==========================================

    function showApplicationError(error) {

        console.error(
            "MARKOS: Application initialization failed.",
            error
        );

        if (screenQuery.matches) {

            deviceNotice.hidden = false;

            deviceNotice.innerHTML = `
                <div class="mobile-notice-fallback">
                    <h2>MARKOS SYSTEM</h2>
                    <p>Unable to load the device restriction notice.</p>
                    <button type="button" id="markosMobileRetry">
                        RETRY
                    </button>
                </div>
            `;

            document.getElementById(
                "markosMobileRetry"
            ).addEventListener("click", loadMobileNotice);

            hideLoader();

            return;
        }

        root.hidden = false;

        root.innerHTML = `
            <main class="loader-error-screen">
                <div>
                    <div class="loader-error-icon">⚠</div>

                    <h2 class="loader-error-title">
                        MARKOS SYSTEM ERROR
                    </h2>

                    <p class="loader-error-message">
                        Unable to load the application resources.
                    </p>

                    <button
                        type="button"
                        id="markosRetryButton"
                        class="loader-retry-button"
                    >
                        RETRY INITIALIZATION
                    </button>
                </div>
            </main>
        `;

        hideLoader(true);

        document.getElementById(
            "markosRetryButton"
        ).addEventListener("click", function () {

            root.innerHTML = "";

            loadApplication(true);
        });
    }

    // ==========================================
    // APPLICATION STARTUP
    // ==========================================

    function loadApplication(retry) {

        if (applicationLoading) return;

        if (applicationLoaded && !retry) {
            root.hidden = false;
            hideLoader();
            return;
        }

        applicationLoading = true;

        showLoader("Initializing MARKOS");

        root.hidden = true;

        const started = Date.now();

        loadDependencies()

            .then(function () {
                showLoader("Loading visual interface");

                return loadStylesheets();
            })

            .then(function () {
                return loadApplicationModules();
            })

            .then(function () {
                showLoader("Starting MARKOS interface");

                return loadMainScript();
            })

            .then(function () {

                const elapsed = Date.now() - started;

                const remaining = showInitialLoader
                    ? Math.max(
                        0,
                        MINIMUM_LOADER_DURATION - elapsed
                    )
                    : 0;

                return new Promise(function (resolve) {
                    setTimeout(resolve, remaining);
                });
            })

            .then(function () {

                applicationLoaded = true;
                applicationLoading = false;

                // Remember successful initialization for this tab.
                try {
                    sessionStorage.setItem(
                        "markos_initialized",
                        "true"
                    );
                } catch (error) {
                    console.warn(
                        "MARKOS: Unable to save initialization state.",
                        error
                    );
                }

                // Do not show the initial animation again in this tab.
                showInitialLoader = false;

                console.info(
                    "MARKOS: All application resources loaded successfully."
                );

                if (screenQuery.matches) {

                    root.hidden = true;
                    deviceNotice.hidden = false;

                    loadMobileNotice();

                } else {

                    root.hidden = false;

                    hideLoader();
                }
            })

            .catch(function (error) {

                applicationLoading = false;
                applicationLoaded = false;

                showApplicationError(error);
            });
    }

    // ==========================================
    // MOBILE NOTICE
    // ==========================================

    async function loadMobileNotice() {

        if (!screenQuery.matches) return;

        const requestId = ++mobileRequestId;

        if (mobileController) {
            mobileController.abort();
        }

        const controller = new AbortController();
        let mobileTimeoutId;
        let mobileRequestTimedOut = false;

        mobileController = controller;

        showLoader("Checking device compatibility");
        addPreconnect("https://cdnjs.cloudflare.com", false);

        mobileTimeoutId = window.setTimeout(function () {
            mobileRequestTimedOut = true;
            controller.abort();
        }, RESOURCE_LOAD_TIMEOUT);

        loadStylesheet(
            "markos-fontawesome",
            "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css"
        ).catch(function (error) {
            console.warn("MARKOS: Device notice icons are unavailable.", error);
        });

        try {

            const [response] = await Promise.all([
                fetch(
                    "root.php?view=mobile",
                    {
                        method: "GET",
                        cache: "no-store",
                        signal: controller.signal,
                        headers: {
                            "X-Requested-With": "XMLHttpRequest"
                        }
                    }
                ),
                loadStylesheet(
                    "markos-device-notice-styles",
                    "assets/css/modules/device-notice.css" +
                    assetVersionQuery("assets/css/modules/device-notice.css")
                )
            ]);

            if (!response.ok) {
                throw new Error("HTTP " + response.status);
            }

            const html = await response.text();

            if (
                requestId !== mobileRequestId ||
                !screenQuery.matches
            ) {
                return;
            }

            if (!html.trim()) {
                throw new Error("Mobile notice response is empty.");
            }

            deviceNotice.innerHTML = html;
            deviceNotice.hidden = false;

            hideLoader();

        } catch (error) {

            if (error.name === "AbortError" && !mobileRequestTimedOut) return;

            console.error(
                "MARKOS: Unable to load mobile notice.",
                error
            );

            if (
                requestId === mobileRequestId &&
                screenQuery.matches
            ) {

                deviceNotice.innerHTML = `
                    <div class="mobile-notice-fallback">
                        <h2>MARKOS SYSTEM</h2>
                        <p>Unable to load the device restriction notice.</p>
                        <button type="button" id="markosMobileRetry">
                            RETRY
                        </button>
                    </div>
                `;

                document.getElementById(
                    "markosMobileRetry"
                ).addEventListener("click", loadMobileNotice);

                hideLoader();
            }

        } finally {
            window.clearTimeout(mobileTimeoutId);

            if (mobileController === controller) {
                mobileController = null;
            }
        }
    }

    // ==========================================
    // DEVICE DETECTION
    // ==========================================

    function cancelMobileRequest() {

        mobileRequestId++;

        if (mobileController) {
            mobileController.abort();
            mobileController = null;
        }
    }

    function checkDevice() {

        if (screenQuery.matches) {

            root.hidden = true;
            deviceNotice.hidden = false;

            loadMobileNotice();

            return;
        }

        deviceNotice.hidden = true;

        cancelMobileRequest();
        prepareDesktopResources();

        loadApplication();
    }

    // ==========================================
    // NETWORK RECOVERY
    // ==========================================

    window.addEventListener("online", function () {

        if (!screenQuery.matches && !applicationLoaded) {
            loadApplication(true);
        }

        if (screenQuery.matches) {
            loadMobileNotice();
        }
    });

    // ==========================================
    // RESPONSIVE DETECTION
    // ==========================================

    if (typeof screenQuery.addEventListener === "function") {
        screenQuery.addEventListener("change", checkDevice);
    } else {
        screenQuery.addListener(checkDevice);
    }

    // ==========================================
    // INITIALIZE MARKOS
    // ==========================================

    showLoader("Initializing system");

    checkDevice();

    console.info(
        "MARKOS: Loader initialized.",
        showInitialLoader
            ? "First visit: animation enabled."
            : "Returning visit: animation skipped."
    );

})();