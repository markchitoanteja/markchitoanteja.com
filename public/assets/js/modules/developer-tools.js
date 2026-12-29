(function (window, document) {
    "use strict";

    window.MarkOSModules = window.MarkOSModules || {};
    window.MarkOSModules.developerTools = function (app) {
        const CONFIG = app.CONFIG;
        const sound = app.audio.sound;
        const stopAllAudio = app.audio.stopAllAudio;
        const syncSoundButtonUI = app.audio.syncSoundButtonUI;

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
            const buildMonitorState = {
                intervalId: null,
                controller: null,
                requestPending: false
            };
            const browserDeveloperToolsState = {
                requestPending: false,
                requestAttempted: false,
                errorPage: null
            };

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
                builder: "builder",
                admin: "admin",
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

            function setBuildMonitorStatus(state, label) {
                const status = document.getElementById("markosBuildMonitorStatus");

                if (!status) return;

                status.textContent = label;
                status.dataset.state = state;
            }

            function formatBuildTimestamp(value) {
                if (!value) return "N/A";

                const timestamp = new Date(value);
                if (Number.isNaN(timestamp.getTime())) return String(value);

                return new Intl.DateTimeFormat(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Manila"
                }).format(timestamp);
            }

            function renderBuildHistory(records) {
                const history = document.getElementById("markosBuildHistory");
                if (!history) return;

                history.replaceChildren();

                if (!Array.isArray(records) || records.length === 0) {
                    const empty = document.createElement("li");
                    empty.textContent = "No recorded builds.";
                    history.appendChild(empty);
                    return;
                }

                records.forEach(function (record) {
                    const item = document.createElement("li");
                    const identifier = document.createElement("strong");
                    const details = document.createElement("span");
                    const files = Array.isArray(record.modified_files)
                        ? record.modified_files.map(function (file) {
                            return file.path + " (" + file.change + ")";
                        })
                        : [];
                    const categories = Array.isArray(record.categories)
                        ? record.categories.join(", ")
                        : "";

                    identifier.textContent = record.build_id || "Unknown build";
                    details.textContent = [
                        formatBuildTimestamp(record.built_at),
                        files.length ? files.join(", ") : "Initial baseline",
                        categories || "No source categories",
                        record.reason || "No reason recorded"
                    ].join(" · ");

                    item.append(identifier, details);
                    history.appendChild(item);
                });
            }

            function renderBuildMonitor(data) {
                const fields = {
                    markosBuildDisplay: data.display_version,
                    markosBuildApplication: data.application,
                    markosBuildVersion: data.version,
                    markosBuildNumber: data.build_number,
                    markosBuildId: data.build_id,
                    markosBuildTimestamp: formatBuildTimestamp(data.built_at),
                    markosBuildLastFile: data.last_modified_file,
                    markosBuildReason: data.build_reason,
                    markosBuildTotal: data.total_builds,
                    markosBuildFileCount: data.latest_file_count,
                    markosBuildCategories: Array.isArray(data.latest_categories)
                        ? data.latest_categories.join(", ")
                        : ""
                };

                Object.keys(fields).forEach(function (id) {
                    const node = document.getElementById(id);
                    if (node) {
                        const value = fields[id];
                        node.textContent =
                            value === null || value === undefined || value === ""
                                ? "N/A"
                                : String(value);
                    }
                });

                setBuildMonitorStatus(
                    String(data.monitoring_status || "UNKNOWN").toLowerCase(),
                    data.monitoring_status || "UNKNOWN"
                );
                renderBuildHistory(data.history);
            }

            async function refreshBuildMonitor() {
                if (
                    !debugPanel ||
                    debugPanel.hidden ||
                    document.visibilityState === "hidden" ||
                    buildMonitorState.requestPending
                ) {
                    return;
                }

                buildMonitorState.requestPending = true;
                buildMonitorState.controller = new AbortController();
                const timeoutId = window.setTimeout(function () {
                    buildMonitorState.controller?.abort();
                }, 8000);

                try {
                    const response = await fetch("api/build-status.php", {
                        credentials: "same-origin",
                        cache: "no-store",
                        signal: buildMonitorState.controller.signal,
                        headers: {
                            "X-Requested-With": "XMLHttpRequest"
                        }
                    });

                    if (response.status === 403 || response.status === 404) {
                        setBuildMonitorStatus("restricted", "LOCAL / ADMIN ONLY");
                        return;
                    }

                    if (!response.ok) {
                        throw new Error("Build status request failed.");
                    }

                    const data = await response.json();
                    renderBuildMonitor(data);
                } catch (error) {
                    if (error.name !== "AbortError") {
                        setBuildMonitorStatus("unavailable", "UNAVAILABLE");
                    }
                } finally {
                    window.clearTimeout(timeoutId);
                    buildMonitorState.controller = null;
                    buildMonitorState.requestPending = false;
                }
            }

            function updateBuildMonitorPolling() {
                if (
                    !debugPanel ||
                    debugPanel.hidden ||
                    document.visibilityState === "hidden"
                ) {
                    if (buildMonitorState.intervalId !== null) {
                        window.clearInterval(buildMonitorState.intervalId);
                        buildMonitorState.intervalId = null;
                    }

                    if (buildMonitorState.controller) {
                        buildMonitorState.controller.abort();
                    }
                    return;
                }

                if (buildMonitorState.intervalId !== null) return;

                refreshBuildMonitor();
                buildMonitorState.intervalId = window.setInterval(
                    refreshBuildMonitor,
                    15000
                );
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

            function logDeveloperToolsWarning() {
                console.log(
                    "%cMARKOS SYSTEM // SECURITY NOTICE%c\nSTOP!%c\nNever paste code or commands into this console unless you wrote them or fully understand and trust them. Scammers may trick you into running code that steals your account or data. Developer mode is OFF; close Developer Options to resume navigation.",
                    "background:#071426;color:#57dfff;padding:6px 10px;border:1px solid rgba(87,223,255,.45);font-weight:700;letter-spacing:.08em;",
                    "color:#ff4d6d;font-size:24px;font-weight:800;",
                    "color:#d5deeb;font-size:13px;line-height:1.6;"
                );
            }

            function browserDeveloperToolsOpen() {
                return window.outerWidth - window.innerWidth > 160 ||
                    window.outerHeight - window.innerHeight > 160;
            }

            function clearBrowserDeveloperToolsError() {
                if (browserDeveloperToolsState.errorPage) {
                    browserDeveloperToolsState.errorPage.remove();
                    browserDeveloperToolsState.errorPage = null;

                    const appRoot = document.getElementById("root");
                    if (appRoot) appRoot.inert = false;
                }
            }

            function updateBrowserDeveloperToolsGuard() {
                if (paletteState.developer) {
                    browserDeveloperToolsState.requestAttempted = false;
                    clearBrowserDeveloperToolsError();
                    return;
                }

                if (!browserDeveloperToolsOpen()) {
                    if (!browserDeveloperToolsState.requestPending) {
                        browserDeveloperToolsState.requestAttempted = false;
                    }
                    clearBrowserDeveloperToolsError();
                    return;
                }

                if (
                    browserDeveloperToolsState.requestAttempted ||
                    browserDeveloperToolsState.requestPending
                ) {
                    return;
                }

                browserDeveloperToolsState.requestAttempted = true;
                browserDeveloperToolsState.requestPending = true;

                app.$.ajax({
                    url: "root.php",
                    method: "GET",
                    data: { view: "developer-error" },
                    dataType: "html",
                    cache: false,
                    timeout: 20000
                }).done(function (html) {
                    if (
                        paletteState.developer ||
                        !browserDeveloperToolsOpen()
                    ) {
                        return;
                    }

                    const container = document.createElement("div");
                    container.innerHTML = html;

                    if (
                        container.children.length !== 1 ||
                        !container.firstElementChild.classList.contains(
                            "markos-developer-error"
                        )
                    ) {
                        console.error(
                            "MARKOS: The developer-tools error page response is invalid."
                        );
                        return;
                    }

                    browserDeveloperToolsState.errorPage =
                        container.firstElementChild;
                    const appRoot = document.getElementById("root");
                    if (appRoot) appRoot.inert = true;
                    document.body.appendChild(
                        browserDeveloperToolsState.errorPage
                    );
                }).fail(function (xhr, status, error) {
                    console.error(
                        "MARKOS: Unable to load the developer-tools error page.",
                        {
                            status: xhr.status,
                            error: status,
                            message: error
                        }
                    );
                }).always(function () {
                    browserDeveloperToolsState.requestPending = false;

                    if (
                        paletteState.developer ||
                        !browserDeveloperToolsOpen()
                    ) {
                        browserDeveloperToolsState.requestAttempted = false;
                    }
                });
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
                updateBrowserDeveloperToolsGuard();
            }

            function setDebugMode(enabled) {
                paletteState.debug = enabled;

                if (debugPanel) {
                    debugPanel.hidden = !enabled;
                }

                document.body.classList.toggle("markos-debug-enabled", enabled);
                updateDebugPanel();
                updateBuildMonitorPolling();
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

            const builderRoot = document.getElementById("root");
            const builderAvailable = Boolean(
                builderRoot &&
                builderRoot.dataset.deploymentBuilderAvailable === "true"
            );

            const commands = [
                {
                    syntax: "builder",
                    aliases: ["open builder", "deployment builder"],
                    description: builderAvailable
                        ? "Open the MARKOS Deployment Builder."
                        : "Unavailable online; local development only.",
                    run: function () {
                        const root = document.getElementById("root");

                        if (!builderAvailable) {
                            return information(
                                "The Deployment Builder is disabled on the hosted website. Use a local development environment to access it."
                            );
                        }

                        const builderUrl = root
                            ? root.dataset.deploymentBuilderUrl
                            : "";

                        if (!builderUrl) {
                            return information(
                                "Deployment Builder URL is unavailable."
                            );
                        }

                        window.setTimeout(function () {
                            window.location.assign(builderUrl);
                        }, 80);

                        return success("Opening the Deployment Builder.");
                    }
                },
                {
                    syntax: "admin",
                    aliases: ["open admin", "admin panel"],
                    description: "Open the admin panel on this page.",
                    run: function () {
                        if (!app.adminPanel || typeof app.adminPanel.open !== "function") {
                            return information("The admin panel is unavailable.");
                        }

                        app.adminPanel.open();
                        return success("Opening the admin panel on this page.");
                    }
                },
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
                    "admin",
                    "builder",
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
                // Validate the event before processing it.
                if (
                    !event ||
                    typeof event.key !== "string" ||
                    !event.key
                ) {
                    return;
                }

                const key = event.key.toLowerCase();
                const paletteIsVisible = !palette.hidden;

                if (paletteIsVisible) {
                    if (key === "escape") {
                        event.preventDefault();
                        closePalette();

                        if (paletteState.inspect) {
                            setInspectionMode(false);
                        }

                        return;
                    }

                    if (event.target !== input) return;

                    if (key === "enter") {
                        event.preventDefault();

                        const selected = paletteState.visibleSuggestions[
                            paletteState.selectedSuggestion
                        ];

                        executePaletteCommand(
                            selected ? selected.syntax : input.value
                        );
                        return;
                    }

                    if (key === "arrowup" || key === "arrowdown") {
                        event.preventDefault();

                        const direction = key === "arrowdown" ? 1 : -1;
                        const queryIsEmpty = input.value.trim() === "";
                        const historyActive =
                            paletteState.historyIndex < paletteState.history.length;

                        if (
                            (key === "arrowup" && (queryIsEmpty || historyActive)) ||
                            (key === "arrowdown" && historyActive)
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

                if (key === "escape" && paletteState.inspect) {
                    event.preventDefault();
                    setInspectionMode(false);
                    return;
                }

                if (
                    key === "k" &&
                    event.ctrlKey &&
                    event.altKey &&
                    !event.shiftKey &&
                    !event.metaKey &&
                    !isEditableTarget(event.target)
                ) {
                    event.preventDefault();
                    openPalette();
                }

                if (
                    key === "k" &&
                    event.ctrlKey &&
                    event.shiftKey &&
                    !event.altKey &&
                    !event.metaKey
                ) {
                    event.preventDefault();
                    openPalette();
                }
            }

            function isDeveloperToolsShortcut(event) {
                if (!event || typeof event.key !== "string") {
                    return false;
                }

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

                if (!event || typeof event.key !== "string") return;

                const key = event.key.toLowerCase();

                // Keep CTRL + ALT + K available for the command palette.
                if (
                    event.ctrlKey &&
                    event.altKey &&
                    !event.shiftKey &&
                    !event.metaKey &&
                    key === "k"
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
            if (!paletteState.developer) {
                logDeveloperToolsWarning();
            }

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
            window.addEventListener(
                "resize",
                updateBrowserDeveloperToolsGuard
            );
            window.addEventListener("online", updateDebugPanel);
            window.addEventListener("offline", updateDebugPanel);
            document.addEventListener("visibilitychange", updateBuildMonitorPolling);

            window.setInterval(
                updateBrowserDeveloperToolsGuard,
                500
            );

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

        return { initialize: initializeCommandPalette };
    };
})(window, document);
