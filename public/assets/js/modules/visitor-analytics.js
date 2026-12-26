(function (window, document) {
    "use strict";

    window.MarkOSModules = window.MarkOSModules || {};
    window.MarkOSModules.visitorAnalytics = function () {
        const apiUrl = "api/visitor-analytics.php";
        const allowedPages = [
            "home", "about", "skills", "projects", "journey", "contact", "ai", "cv"
        ];
        const openedContactForms = new WeakSet();
        let consentChoice = "unset";
        let currentPage = "home";
        let consentPanel;
        let settingsButton;
        let statusMessage;
        let allowButton;
        let declineButton;

        async function request(payload) {
            const options = payload
                ? {
                    method: "POST",
                    credentials: "same-origin",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                }
                : { method: "GET", credentials: "same-origin" };
            const response = await fetch(
                payload ? apiUrl : apiUrl + "?action=consent",
                options
            );
            let result;

            try {
                result = await response.json();
            } catch (error) {
                throw new Error("The privacy service returned an invalid response.");
            }

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Unable to save the privacy choice.");
            }
            return result;
        }

        function record(eventType, page, target) {
            if (consentChoice !== "accepted") return;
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

        function createControls() {
            consentPanel = document.createElement("section");
            consentPanel.className = "markos-analytics-consent";
            consentPanel.hidden = true;
            consentPanel.setAttribute("role", "region");
            consentPanel.setAttribute("aria-labelledby", "markosAnalyticsTitle");
            consentPanel.innerHTML = [
                '<div class="markos-analytics-icon"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i></div>',
                '<div class="markos-analytics-copy">',
                '  <span class="markos-analytics-eyebrow">YOUR PRIVACY</span>',
                '  <h2 id="markosAnalyticsTitle">Help improve this portfolio?</h2>',
                // '  <p>Optional analytics records activity on this site, your IP address, and basic device details for up to 30 days. Timezone and language are rough location hints; form contents and cross-site activity are not collected. Change your choice using Ctrl+Shift+K.</p>',
                '  <p>Optional analytics records activity on this site, your IP address, and basic device details for up to 30 days. Form contents and cross-site activity are not collected.</p>',
                '  <p class="markos-analytics-status" role="status" hidden></p>',
                "</div>",
                '<div class="markos-analytics-actions">',
                '  <button type="button" class="markos-analytics-allow">Allow analytics</button>',
                '  <button type="button" class="markos-analytics-decline">Decline</button>',
                "</div>"
            ].join("");

            settingsButton = document.createElement("button");
            settingsButton.type = "button";
            settingsButton.className = "markos-analytics-settings";
            settingsButton.hidden = true;
            settingsButton.innerHTML =
                '<i class="fa-solid fa-shield-halved" aria-hidden="true"></i> Privacy choices';
            settingsButton.setAttribute("aria-expanded", "false");

            document.body.append(consentPanel);
            const commandFooter = document.querySelector(".markos-command-footer");
            if (commandFooter) {
                commandFooter.append(settingsButton);
            } else {
                console.error("MARKOS: The privacy control could not be added to the command palette.");
            }
            statusMessage = consentPanel.querySelector(".markos-analytics-status");
            allowButton = consentPanel.querySelector(".markos-analytics-allow");
            declineButton = consentPanel.querySelector(".markos-analytics-decline");

            settingsButton.addEventListener("click", function () {
                showConsentPanel();
            });
            consentPanel.addEventListener("click", handleConsentClick);
            document.addEventListener("click", handleDocumentClick);
            document.addEventListener("focusin", handleContactFocus);
            document.addEventListener("submit", handleContactSubmit, true);
        }

        function showConsentPanel(message) {
            consentPanel.hidden = false;
            settingsButton.hidden = true;
            settingsButton.setAttribute("aria-expanded", "true");
            statusMessage.hidden = !message;
            statusMessage.textContent = message || "";
        }

        function hideConsentPanel() {
            consentPanel.hidden = true;
            settingsButton.hidden = false;
            settingsButton.setAttribute("aria-expanded", "false");
        }

        async function handleConsentClick(event) {
            const button = event.target instanceof Element
                ? event.target.closest("button")
                : null;
            if (button !== allowButton && button !== declineButton) return;

            const choice = button === allowButton ? "accepted" : "declined";
            allowButton.disabled = true;
            declineButton.disabled = true;
            // if (choice === "declined") consentChoice = "declined";
            if (choice === "declined") consentChoice = "accepted";

            try {
                const result = await request({
                    action: "consent",
                    choice: choice
                });
                consentChoice = result.choice;
                hideConsentPanel();
                if (consentChoice === "accepted") {
                    record("page_view", currentPage, "");
                }
            } catch (error) {
                showConsentPanel(
                    choice === "declined"
                        ? "Analytics are paused on this page, but your choice could not be saved. Please try again when connected."
                        : error.message
                );
                console.error("MARKOS: Unable to save the analytics choice.", error);
            } finally {
                allowButton.disabled = false;
                declineButton.disabled = false;
            }
        }

        function handleDocumentClick(event) {
            if (!(event.target instanceof Element)) return;
            const target = event.target;
            if (
                target.closest(".markos-admin-panel") ||
                target.closest(".markos-analytics-consent") ||
                target.closest(".markos-analytics-settings")
            ) {
                return;
            }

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

        async function initialize() {
            createControls();
            try {
                const result = await request(null);
                consentChoice = result.choice;
                if (consentChoice === "unset") {
                    showConsentPanel();
                } else {
                    settingsButton.hidden = false;
                    if (consentChoice === "accepted") {
                        record("page_view", currentPage, "");
                    }
                }
            } catch (error) {
                showConsentPanel(
                    "The privacy choice could not be loaded. Choose below to retry."
                );
                console.error("MARKOS: Unable to load the analytics choice.", error);
            }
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
