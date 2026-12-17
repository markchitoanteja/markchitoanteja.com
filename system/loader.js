
(function () {
    "use strict";

    // =========================================================
    // MARKOS DEVICE DETECTION
    // =========================================================

    const MINIMUM_SCREEN_WIDTH = 992;

    const root = document.getElementById("root");

    if (!root) {
        console.error("MARKOS: Application root was not found.");
        return;
    }

    // Dynamically create the device restriction container.
    const deviceNotice = document.createElement("div");

    deviceNotice.id = "deviceNotice";
    deviceNotice.hidden = true;

    document.body.appendChild(deviceNotice);

    const screenQuery = window.matchMedia(
        `(max-width: ${MINIMUM_SCREEN_WIDTH - 1}px)`
    );

    let applicationLoaded = false;
    let applicationLoading = false;
    let applicationScript = null;
    let mobileController = null;
    let mobileRequestId = 0;

    // =========================================================
    // MOBILE NOTICE STYLES
    // =========================================================

    const noticeStyles = document.createElement("style");

    noticeStyles.id = "markosDeviceNoticeStyles";

    noticeStyles.textContent = `
        /* =====================================================
           MARKOS - DEVICE RESTRICTION SCREEN
        ===================================================== */

        #deviceNotice {
            --notice-cyan: #38bdf8;
            --notice-blue: #0ea5e9;
            --notice-text: #e2e8f0;
            --notice-muted: #94a3b8;

            position: fixed;
            inset: 0;
            z-index: 999999;

            display: flex;
            align-items: center;
            justify-content: center;

            width: 100%;
            min-height: 100vh;
            min-height: 100dvh;

            padding: 24px;

            overflow-x: hidden;
            overflow-y: auto;

            background:
                radial-gradient(
                    ellipse at 50% 40%,
                    rgba(14, 165, 233, 0.11),
                    transparent 48%
                ),
                radial-gradient(
                    ellipse at 50% 100%,
                    rgba(14, 165, 233, 0.05),
                    transparent 55%
                ),
                #030712;

            color: var(--notice-text);
            font-family: Arial, sans-serif;
            isolation: isolate;
        }

        #deviceNotice[hidden] {
            display: none !important;
        }

        #deviceNotice::before {
            content: "";
            position: absolute;
            inset: 0;
            z-index: -1;

            background-image:
                linear-gradient(
                    rgba(56, 189, 248, 0.035) 1px,
                    transparent 1px
                ),
                linear-gradient(
                    90deg,
                    rgba(56, 189, 248, 0.035) 1px,
                    transparent 1px
                );

            background-size: 35px 35px;

            mask-image: linear-gradient(
                to bottom,
                transparent,
                black 20%,
                black 80%,
                transparent
            );

            pointer-events: none;
        }

        /* MAIN CARD */

        .device-notice-card {
            position: relative;

            width: 100%;
            max-width: 460px;

            margin: auto;
            overflow: hidden;

            border: 1px solid rgba(56, 189, 248, 0.18);
            border-radius: 18px;

            background:
                linear-gradient(
                    145deg,
                    rgba(15, 23, 42, 0.97),
                    rgba(3, 7, 18, 0.98)
                );

            box-shadow:
                0 25px 80px rgba(0, 0, 0, 0.45),
                0 0 50px rgba(14, 165, 233, 0.055),
                inset 0 1px rgba(255, 255, 255, 0.035);

            animation: noticeAppear 0.7s ease both;
        }

        .device-notice-card::before {
            content: "";

            position: absolute;
            top: 0;
            left: 10%;

            width: 80%;
            height: 1px;

            background: linear-gradient(
                90deg,
                transparent,
                rgba(56, 189, 248, 0.7),
                transparent
            );
        }

        /* TOP BAR */

        .device-notice-topline {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;

            min-height: 52px;
            padding: 0 22px;

            border-bottom: 1px solid rgba(148, 163, 184, 0.1);

            background: rgba(2, 6, 23, 0.35);
        }

        .device-brand,
        .device-status {
            display: flex;
            align-items: center;
            gap: 8px;

            font-size: 9px;
            font-weight: 800;
            letter-spacing: 1.2px;
        }

        .device-brand {
            color: #cbd5e1;
        }

        .device-brand i {
            color: var(--notice-cyan);
            font-size: 12px;
        }

        .device-status {
            color: #64748b;
            font-size: 8px;
        }

        .device-status-dot {
            width: 6px;
            height: 6px;

            border-radius: 50%;
            background: var(--notice-cyan);

            box-shadow: 0 0 10px rgba(56, 189, 248, 0.8);

            animation: noticePulse 1.8s infinite;
        }

        /* CONTENT */

        .device-notice-content {
            padding: 42px 30px 36px;
            text-align: center;
        }

        /* DEVICE ICON */

        .device-notice-icon {
            position: relative;

            display: flex;
            align-items: center;
            justify-content: center;

            width: 112px;
            height: 112px;

            margin: 0 auto 30px;
        }

        .device-icon-core {
            position: relative;
            z-index: 2;

            display: flex;
            align-items: center;
            justify-content: center;

            width: 66px;
            height: 66px;

            border: 1px solid rgba(56, 189, 248, 0.4);
            border-radius: 20px;

            background: rgba(56, 189, 248, 0.08);

            color: var(--notice-cyan);
            font-size: 27px;

            box-shadow:
                0 0 25px rgba(56, 189, 248, 0.12),
                inset 0 0 15px rgba(56, 189, 248, 0.05);
        }

        .device-icon-ring {
            position: absolute;
            inset: 0;

            border: 1px solid rgba(56, 189, 248, 0.16);
            border-radius: 50%;
        }

        .device-icon-ring.ring-primary {
            animation: noticeRotate 12s linear infinite;
        }

        .device-icon-ring.ring-primary::before {
            content: "";

            position: absolute;
            top: 13px;
            left: 16px;

            width: 7px;
            height: 7px;

            border-radius: 50%;
            background: var(--notice-cyan);

            box-shadow: 0 0 12px var(--notice-cyan);
        }

        .device-icon-ring.ring-secondary {
            inset: 11px;

            border-style: dashed;
            border-color: rgba(56, 189, 248, 0.15);

            animation: noticeRotateReverse 18s linear infinite;
        }

        /* LABEL */

        .device-notice-label {
            display: block;

            margin-bottom: 14px;

            color: var(--notice-cyan);

            font-size: 9px;
            font-weight: 800;
            letter-spacing: 2px;
        }

        .device-notice-label span {
            color: #64748b;
        }

        /* HEADING */

        .device-notice-content h1 {
            margin: 0;

            color: #f8fafc;

            font-size: clamp(23px, 6vw, 29px);
            font-weight: 900;
            letter-spacing: 0.5px;
            line-height: 1.35;
        }

        .device-notice-content h1 span {
            display: block;

            color: var(--notice-cyan);

            font-size: 0.78em;
            letter-spacing: 1.4px;
        }

        /* DIVIDER */

        .device-notice-divider {
            display: flex;
            align-items: center;
            justify-content: center;

            width: 100%;
            margin: 23px 0;
        }

        .device-notice-divider::before,
        .device-notice-divider::after {
            content: "";

            flex: 1;
            height: 1px;

            background: linear-gradient(
                90deg,
                transparent,
                rgba(56, 189, 248, 0.18)
            );
        }

        .device-notice-divider::after {
            background: linear-gradient(
                90deg,
                rgba(56, 189, 248, 0.18),
                transparent
            );
        }

        .device-notice-divider span {
            width: 5px;
            height: 5px;

            margin: 0 12px;

            border-radius: 50%;
            background: var(--notice-cyan);

            box-shadow: 0 0 10px var(--notice-cyan);
        }

        /* MESSAGE */

        .device-notice-message {
            max-width: 340px;

            margin: 0 auto;

            color: var(--notice-muted);

            font-size: 13px;
            line-height: 1.9;
        }

        /* RECOMMENDATION PANEL */

        .device-recommendation {
            display: flex;
            align-items: center;
            gap: 15px;

            margin-top: 30px;
            padding: 17px;

            text-align: left;

            border: 1px solid rgba(56, 189, 248, 0.14);
            border-radius: 12px;

            background: rgba(56, 189, 248, 0.045);
        }

        .recommendation-icon {
            display: flex;
            align-items: center;
            justify-content: center;

            flex: 0 0 42px;
            width: 42px;
            height: 42px;

            border: 1px solid rgba(56, 189, 248, 0.2);
            border-radius: 10px;

            color: var(--notice-cyan);
            background: rgba(56, 189, 248, 0.08);

            font-size: 17px;
        }

        .recommendation-content {
            display: flex;
            flex-direction: column;
            gap: 6px;
        }

        .recommendation-content strong {
            color: #e2e8f0;

            font-size: 9px;
            font-weight: 800;
            letter-spacing: 1px;
        }

        .recommendation-content span {
            color: #94a3b8;

            font-size: 11px;
            line-height: 1.7;
        }

        /* BOTTOM BAR */

        .device-notice-bottomline {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;

            min-height: 48px;
            padding: 0 22px;

            border-top: 1px solid rgba(148, 163, 184, 0.1);

            background: rgba(2, 6, 23, 0.35);

            color: #64748b;

            font-size: 8px;
            font-weight: 800;
            letter-spacing: 1px;
        }

        .device-build {
            color: var(--notice-cyan);
        }

        /* ANIMATIONS */

        @keyframes noticeAppear {
            from {
                opacity: 0;
                transform: translateY(18px) scale(0.98);
            }

            to {
                opacity: 1;
                transform: translateY(0) scale(1);
            }
        }

        @keyframes noticePulse {
            50% {
                opacity: 0.4;
                box-shadow: 0 0 3px rgba(56, 189, 248, 0.4);
            }
        }

        @keyframes noticeRotate {
            to {
                transform: rotate(360deg);
            }
        }

        @keyframes noticeRotateReverse {
            to {
                transform: rotate(-360deg);
            }
        }

        /* SMALL MOBILE SCREENS */

        @media (max-width: 380px) {
            #deviceNotice {
                padding: 15px;
            }

            .device-notice-content {
                padding: 32px 20px 28px;
            }

            .device-notice-topline {
                padding: 0 15px;
            }

            .device-notice-bottomline {
                padding: 0 15px;
                font-size: 7px;
            }

            .device-recommendation {
                padding: 13px;
                gap: 11px;
            }
        }

        /* REDUCED MOTION ACCESSIBILITY */

        @media (prefers-reduced-motion: reduce) {
            .device-notice-card,
            .device-icon-ring,
            .device-status-dot {
                animation: none !important;
            }
        }
    `;

    document.head.appendChild(noticeStyles);

    // =========================================================
    // LOAD STYLESHEETS
    // =========================================================

    function loadStylesheets() {
        const stylesheets = [
            {
                id: "markos-main-styles",
                href: "assets/css/style.css?v=1.0.22"
            },
            {
                id: "markos-ai-styles",
                href: "assets/css/ai-assistant.css?v=1.0.7"
            }
        ];

        stylesheets.forEach(function (stylesheet) {
            if (document.getElementById(stylesheet.id)) {
                return;
            }

            const link = document.createElement("link");

            link.id = stylesheet.id;
            link.rel = "stylesheet";
            link.href = stylesheet.href;

            document.head.appendChild(link);
        });
    }

    // =========================================================
    // LOAD MAIN APPLICATION
    // =========================================================

    function loadApplication() {
        if (applicationLoaded || applicationLoading) {
            return;
        }

        applicationLoading = true;

        loadStylesheets();

        const script = document.createElement("script");

        script.id = "markos-main-script";
        script.src = "assets/js/main.js?v=1.0.37";
        script.async = false;

        applicationScript = script;

        script.onload = function () {
            applicationLoaded = true;
            applicationLoading = false;

            console.info("MARKOS: Application assets loaded.");
        };

        script.onerror = function () {
            applicationLoading = false;
            applicationLoaded = false;

            console.error(
                "MARKOS: Unable to load the main application."
            );

            script.remove();
            applicationScript = null;

            if (!screenQuery.matches) {
                showApplicationError();
            }
        };

        document.body.appendChild(script);
    }

    // =========================================================
    // APPLICATION ERROR
    // =========================================================

    function showApplicationError() {
        if (screenQuery.matches) {
            return;
        }

        root.hidden = false;

        root.innerHTML = `
            <main style="
                min-height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 30px;
                background: #030712;
                color: #e2e8f0;
                text-align: center;
                font-family: Arial, sans-serif;
            ">
                <div>
                    <i class="fa-solid fa-triangle-exclamation"
                       style="
                           color: #38bdf8;
                           font-size: 42px;
                           margin-bottom: 20px;
                       "></i>

                    <h2 style="font-size: 22px;">
                        MARKOS SYSTEM ERROR
                    </h2>

                    <p style="
                        color: #94a3b8;
                        margin: 12px 0 22px;
                    ">
                        Unable to load the application resources.
                    </p>

                    <button
                        type="button"
                        id="markosRetryButton"
                        style="
                            padding: 10px 22px;
                            border: 1px solid #38bdf8;
                            border-radius: 6px;
                            background: transparent;
                            color: #38bdf8;
                            cursor: pointer;
                        "
                    >
                        RETRY INITIALIZATION
                    </button>
                </div>
            </main>
        `;

        const retryButton = document.getElementById(
            "markosRetryButton"
        );

        if (retryButton) {
            retryButton.addEventListener("click", function () {
                root.innerHTML = "";
                loadApplication();
            });
        }
    }

    // =========================================================
    // LOAD MOBILE NOTICE FROM ROOT.PHP
    // =========================================================

    async function loadMobileNotice() {
        if (!screenQuery.matches) {
            return;
        }

        const requestId = ++mobileRequestId;

        if (mobileController) {
            mobileController.abort();
        }

        mobileController = new AbortController();

        try {
            const response = await fetch(
                "root.php?view=mobile",
                {
                    method: "GET",
                    cache: "no-store",
                    signal: mobileController.signal,
                    headers: {
                        "X-Requested-With": "XMLHttpRequest"
                    }
                }
            );

            if (!response.ok) {
                throw new Error(
                    "HTTP " + response.status
                );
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

        } catch (error) {
            if (error.name === "AbortError") {
                return;
            }

            console.error(
                "MARKOS: Unable to load mobile notice.",
                error
            );

            if (
                requestId === mobileRequestId &&
                screenQuery.matches
            ) {
                deviceNotice.innerHTML = `
                    <div style="
                        max-width: 420px;
                        padding: 30px;
                        text-align: center;
                        color: #e2e8f0;
                        font-family: Arial, sans-serif;
                    ">
                        <i class="fa-solid fa-triangle-exclamation"
                           style="
                               color: #38bdf8;
                               font-size: 32px;
                           "></i>

                        <h2 style="margin: 18px 0 10px;">
                            MARKOS SYSTEM
                        </h2>

                        <p style="color: #94a3b8;">
                            Unable to load the device restriction notice.
                        </p>
                    </div>
                `;
            }
        } finally {
            if (requestId === mobileRequestId) {
                mobileController = null;
            }
        }
    }

    // =========================================================
    // DEVICE / VIEWPORT CHECK
    // =========================================================

    function checkDevice() {
        const isSmallScreen = screenQuery.matches;

        if (isSmallScreen) {
            // Display the mobile restriction screen.
            deviceNotice.hidden = false;
            root.hidden = true;

            // Cancel any pending mobile request when switching
            // between viewport sizes.
            loadMobileNotice();

            return;
        }

        // Desktop / laptop viewport.
        deviceNotice.hidden = true;
        root.hidden = false;

        // Cancel an outdated mobile request.
        if (mobileController) {
            mobileController.abort();
            mobileController = null;
            mobileRequestId++;
        }

        // Load the portfolio only once.
        loadApplication();
    }

    // =========================================================
    // RETRY HANDLER
    // =========================================================

    window.addEventListener("online", function () {
        if (!screenQuery.matches && !applicationLoaded) {
            loadApplication();
        }
    });

    // =========================================================
    // INITIALIZATION
    // =========================================================

    checkDevice();

    // Detect viewport changes.
    screenQuery.addEventListener("change", checkDevice);

})();
