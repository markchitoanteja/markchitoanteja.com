(function (window, document) {
    "use strict";

    window.MarkOSModules = window.MarkOSModules || {};
    window.MarkOSModules.visitorAnalytics = function () {
        const apiUrl = "api/visitor-analytics.php";
        const allowedPages = [
            "home", "about", "skills", "projects", "journey", "contact", "ai", "cv"
        ];
        const openedContactForms = new WeakSet();
        let currentPage = "home";

        function record(eventType, page, target) {
            const clientContext = {
                timezone: window.Intl && window.Intl.DateTimeFormat
                    ? window.Intl.DateTimeFormat().resolvedOptions().timeZone || ""
                    : "",
                language: typeof window.navigator.language === "string"
                    ? window.navigator.language
                    : ""
            };

            fetch(apiUrl, {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                keepalive: true,
                body: JSON.stringify({
                    action: "event",
                    event_type: eventType,
                    page: page,
                    target: target || "",
                    timezone: clientContext.timezone,
                    language: clientContext.language
                })
            }).then(async function (response) {
                let result;
                try {
                    result = await response.json();
                } catch (error) {
                    throw new Error("The analytics service returned an invalid response.");
                }
                if (!response.ok || !result.success) {
                    throw new Error(result.message || "Unable to record the activity.");
                }
            }).catch(function (error) {
                console.warn("MARKOS: Visitor activity was not recorded.", error);
            });
        }

        function handleDocumentClick(event) {
            if (!(event.target instanceof Element)) return;
            const target = event.target;
            if (target.closest(".markos-admin-panel")) return;

            const projectLink = target.closest(
                ".project-detail-card .project-actions a"
            );
            if (projectLink) {
                const project = projectLink.closest(".project-detail-card");
                const slug = project ? project.dataset.projectSlug : "";
                if (slug) record("project_link", "projects", slug);
                return;
            }

            const download = target.closest("a[download]");
            if (download && !download.hidden) {
                record(
                    "download",
                    currentPage,
                    download.classList.contains("cv-download-button") ? "cv" : "file"
                );
            }
        }

        function handleContactFocus(event) {
            if (!(event.target instanceof Element)) return;
            const form = event.target.closest("#contactMessageForm");
            if (!form || openedContactForms.has(form)) return;
            openedContactForms.add(form);
            record("contact_open", "contact", "");
        }

        function handleContactSubmit(event) {
            if (
                event.target instanceof HTMLFormElement &&
                event.target.id === "contactMessageForm"
            ) {
                record("contact_submit", "contact", "");
            }
        }

        function initialize() {
            document.addEventListener("click", handleDocumentClick);
            document.addEventListener("focusin", handleContactFocus);
            document.addEventListener("submit", handleContactSubmit, true);
            record("page_view", currentPage, "");
        }

        function trackNavigation(page) {
            if (typeof page !== "string" || !allowedPages.includes(page)) return;
            currentPage = page;
            record("navigation", page, "");
        }

        return {
            initialize: initialize,
            trackNavigation: trackNavigation
        };
    };
})(window, document);
