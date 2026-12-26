$(document).ready(function () {
    "use strict";

    const root = $("#root");

    if (!root.length) {
        console.error("MARKOS: Application root #root was not found.");
        return;
    }

    const runtime = window.MARKOSApplication = window.MARKOSApplication || {};
    if (runtime.initializationStarted) return;
    runtime.initializationStarted = true;

    document.addEventListener("click", function (event) {
        if (!(event.target instanceof Element)) return;

        const button = event.target.closest(".cv-download-button");

        if (!button) return;

        event.preventDefault();

        if (button.dataset.downloadProcessing === "true") return;

        const originalMarkup = button.innerHTML;

        function resetButton() {
            button.classList.remove("is-loading");
            button.removeAttribute("aria-disabled");
            button.removeAttribute("aria-busy");
            button.removeAttribute("aria-label");
            delete button.dataset.downloadProcessing;
            button.innerHTML = originalMarkup;
        }

        button.dataset.downloadProcessing = "true";
        button.classList.add("is-loading");
        button.setAttribute("aria-disabled", "true");
        button.setAttribute("aria-busy", "true");
        button.setAttribute("aria-label", "Preparing CV download");
        button.innerHTML =
            '<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>' +
            " Preparing download...";

        const downloadLink = document.createElement("a");
        downloadLink.href = button.href;
        downloadLink.download = "mark-chito-anteja-cv.pdf";
        downloadLink.hidden = true;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        downloadLink.remove();

        window.setTimeout(function () {
            button.classList.remove("is-loading");
            button.removeAttribute("aria-busy");
            button.setAttribute("aria-label", "CV download started");
            button.innerHTML =
                '<i class="fa-solid fa-check" aria-hidden="true"></i>' +
                " Download started";
            window.setTimeout(resetButton, 1500);
        }, 350);
    });

    $.ajax({
        url: "root.php",
        method: "GET",
        dataType: "html",
        cache: false,
        timeout: 20000
    })
        .done(function (html) {
            if (!html || !html.trim()) {
                runtime.initializationStarted = false;
                showRootError("The application template is empty.");
                return;
            }

            root.html(html);

            try {
                initializeMarkOS();
                runtime.initialized = true;
            } catch (error) {
                runtime.initializationStarted = false;
                console.error("MARKOS: Application initialization failed.", error);
                showRootError("Unable to initialize the MARKOS application.");
            }
        })
        .fail(function (xhr, status, error) {
            runtime.initializationStarted = false;
            console.error("MARKOS: Application loading failed.", {
                status: xhr.status,
                error: status,
                message: error,
                response: xhr.responseText
            });
            showRootError("Unable to load the MARKOS application.");
        });

    function showRootError(message) {
        root.html(`
            <main class="container py-5 text-center">
                <div class="mb-3">
                    <i class="fa-solid fa-triangle-exclamation fa-3x"></i>
                </div>
                <h2>MARKOS SYSTEM ERROR</h2>
                <p>${message}</p>
                <a href="index.php" class="btn btn-outline-info">Retry</a>
            </main>
        `);
    }

    function initializeMarkOS() {
        const CONFIG = {
            pageEndpoint: "api/page.php",
            storageMuteKey: "portfolio_hacker_sfx_muted",
            audioVersion: root[0].dataset.audioVersion || "",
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

        initializeApplication(CONFIG);
    }

    function initializeApplication(CONFIG) {
        const modules = window.MarkOSModules;
        const required = ["contact", "audio", "developerTools", "adminPanel", "visitorAnalytics", "matrix", "terminal", "aiChat", "projectGallery"];
        if (!modules || required.some(function (name) { return typeof modules[name] !== "function"; })) {
            throw new Error("One or more MARKOS application modules are unavailable.");
        }

        const app = { $: $, CONFIG: CONFIG };
        if (
            window.MarkOSLoader &&
            typeof window.MarkOSLoader.loadAiDependencies === "function"
        ) {
            app.loadAiDependencies = window.MarkOSLoader.loadAiDependencies;
        }
        app.audio = modules.audio(app);
        app.adminPanel = modules.adminPanel(app);
        app.visitorAnalytics = modules.visitorAnalytics(app);
        app.terminal = modules.terminal(app);
        app.developerTools = modules.developerTools(app);
        app.matrix = modules.matrix(app);
        app.aiChat = modules.aiChat(app);
        app.projectGallery = modules.projectGallery(app);

        modules.contact(app);
        app.visitorAnalytics.initialize();
        app.audio.initialize();
        app.developerTools.initialize();
        app.matrix.initialize();
        app.terminal.initialize();
        app.aiChat.initialize();
        app.projectGallery.initialize();
        app.adminPanel.restore();
    }
});
