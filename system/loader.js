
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

    const appVersion = root.dataset.appVersion;

    const assetVersion = appVersion
        ? `?v=${encodeURIComponent(appVersion)}`
        : "";

    // =========================================================
    // DEVICE NOTICE CONTAINER
    // =========================================================

    const deviceNotice = document.createElement("div");

    deviceNotice.id = "deviceNotice";
    deviceNotice.hidden = true;

    document.body.appendChild(deviceNotice);

    // =========================================================
    // APPLICATION STATE
    // =========================================================

    const screenQuery = window.matchMedia(
        `(max-width: ${MINIMUM_SCREEN_WIDTH - 1}px)`
    );

    let applicationLoaded = false;
    let applicationLoading = false;
    let applicationScript = null;

    let mobileController = null;
    let mobileRequestId = 0;

    // =========================================================
    // LOAD STYLESHEETS
    // =========================================================

    function loadStylesheets() {
        const stylesheets = [
            {
                id: "markos-main-styles",
                href: `assets/css/style.css${assetVersion}`
            }
        ];

        stylesheets.forEach(function (stylesheet) {
            let link = document.getElementById(stylesheet.id);

            if (link) {
                return;
            }

            link = document.createElement("link");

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

        // Remove a previously failed script.
        if (applicationScript) {
            applicationScript.remove();
            applicationScript = null;
        }

        const script = document.createElement("script");

        script.id = "markos-main-script";
        script.src = `assets/js/main.js${assetVersion}`;
        script.async = false;

        applicationScript = script;

        // Application successfully loaded.
        script.onload = function () {
            applicationLoaded = true;
            applicationLoading = false;

            console.info(
                "MARKOS: Application assets loaded successfully."
            );
        };

        // Application failed to load.
        script.onerror = function () {
            applicationLoading = false;
            applicationLoaded = false;

            console.error(
                "MARKOS: Unable to load the main application."
            );

            script.remove();

            if (applicationScript === script) {
                applicationScript = null;
            }

            if (!screenQuery.matches) {
                showApplicationError();
            }
        };

        document.body.appendChild(script);
    }

    // =========================================================
    // APPLICATION ERROR SCREEN
    // =========================================================

    function showApplicationError() {
        if (screenQuery.matches) {
            return;
        }

        root.hidden = false;

        root.innerHTML = `
            <main class="loader-error-screen">
                <div>
                    <i class="fa-solid fa-triangle-exclamation loader-error-icon"></i>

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

        // Generate a unique request identifier.
        const requestId = ++mobileRequestId;

        // Cancel previous request.
        if (mobileController) {
            mobileController.abort();
        }

        const controller = new AbortController();

        mobileController = controller;

        try {
            const response = await fetch(
                "root.php?view=mobile",
                {
                    method: "GET",
                    cache: "no-store",
                    signal: controller.signal,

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

            // Ignore outdated requests.
            if (
                requestId !== mobileRequestId ||
                !screenQuery.matches
            ) {
                return;
            }

            if (!html.trim()) {
                throw new Error(
                    "Mobile notice response is empty."
                );
            }

            deviceNotice.innerHTML = html;

        } catch (error) {

            // Ignore intentionally cancelled requests.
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
                    <div class="mobile-notice-fallback">
                        <i class="fa-solid fa-triangle-exclamation mobile-notice-fallback-icon"></i>

                        <h2 class="mobile-notice-fallback-title">
                            MARKOS SYSTEM
                        </h2>

                        <p class="mobile-notice-fallback-message">
                            Unable to load the device restriction notice.
                        </p>
                    </div>
                `;
            }

        } finally {

            // Only clear the controller belonging to this request.
            if (mobileController === controller) {
                mobileController = null;
            }
        }
    }

    // =========================================================
    // CANCEL MOBILE REQUEST
    // =========================================================

    function cancelMobileRequest() {
        // Invalidate any pending response.
        mobileRequestId++;

        if (mobileController) {
            mobileController.abort();
            mobileController = null;
        }
    }

    // =========================================================
    // DEVICE / VIEWPORT CHECK
    // =========================================================

    function checkDevice() {
        const isSmallScreen = screenQuery.matches;

        if (isSmallScreen) {

            // Display the mobile restriction screen.
            loadStylesheets();

            deviceNotice.hidden = false;
            root.hidden = true;

            // Cancel outdated requests and load mobile notice.
            loadMobileNotice();

            return;
        }

        // Desktop / laptop viewport.
        deviceNotice.hidden = true;
        root.hidden = false;

        // Cancel outdated mobile requests.
        cancelMobileRequest();

        // Load the application only once.
        loadApplication();
    }

    // =========================================================
    // NETWORK RECOVERY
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
    if (typeof screenQuery.addEventListener === "function") {
        screenQuery.addEventListener("change", checkDevice);
    } else {
        // Compatibility with older browsers.
        screenQuery.addListener(checkDevice);
    }

    console.info(
        "MARKOS: Device detection initialized."
    );

})();
