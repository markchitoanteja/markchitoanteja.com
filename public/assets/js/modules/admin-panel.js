(function (window, document) {
    "use strict";

    window.MarkOSModules = window.MarkOSModules || {};
    window.MarkOSModules.adminPanel = function () {
        const apiUrl = "api/admin-panel.php";
        const timeZone = "Asia/Manila";
        const sections = [
            { key: "settings", label: "Settings", icon: "fa-sliders", group: "Portfolio" },
            { key: "projects", label: "Projects", icon: "fa-layer-group", group: "Portfolio" },
            { key: "project_images", label: "Project images", icon: "fa-images", group: "Portfolio" },
            { key: "skills", label: "Skills", icon: "fa-code", group: "Portfolio" },
            { key: "journey", label: "Journey", icon: "fa-route", group: "Portfolio" },
            { key: "professional_experience", label: "Experience", icon: "fa-briefcase", group: "Portfolio" },
            { key: "education", label: "Education", icon: "fa-graduation-cap", group: "Portfolio" },
            { key: "credentials", label: "Credentials", icon: "fa-certificate", group: "Portfolio" },
            { key: "contact_messages", label: "Contact messages", icon: "fa-envelope", group: "Engagement" },
            { key: "assistant_conversations", label: "AI conversations", icon: "fa-comments", group: "Assistant" },
            { key: "assistant_fallback_answers", label: "Assistant knowledge", icon: "fa-brain", group: "Assistant" },
            { key: "visitor_events", label: "Visitor activity", icon: "fa-chart-line", group: "Analytics" },
            { key: "admins", label: "Admin accounts", icon: "fa-user-shield", group: "Security" }
        ];
        const state = {
            panel: null,
            content: null,
            csrfToken: "",
            username: "",
            activeSection: "overview",
            page: 1,
            search: "",
            activeRecord: null,
            activeTableData: null
        };

        async function request(action, payload) {
            const options = action === "session"
                ? { method: "GET", credentials: "same-origin" }
                : {
                    method: "POST",
                    credentials: "same-origin",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(Object.assign({
                        action: action,
                        csrf_token: state.csrfToken
                    }, payload || {}))
                };
            const response = await fetch(apiUrl, options);
            let result;

            try {
                result = await response.json();
            } catch (error) {
                throw new Error("The admin service returned an invalid response.");
            }

            if (!response.ok || result.success === false) {
                const error = new Error(
                    result.message || "The admin request failed."
                );
                error.status = response.status;
                throw error;
            }

            if (result.csrf_token) state.csrfToken = result.csrf_token;
            return result;
        }

        function createPanel() {
            if (state.panel) return;

            const panel = document.createElement("section");
            panel.className = "markos-admin-panel";
            panel.id = "markosAdminPanel";
            panel.hidden = true;
            panel.setAttribute("role", "dialog");
            panel.setAttribute("aria-modal", "true");
            panel.setAttribute("aria-labelledby", "markosAdminTitle");
            panel.innerHTML = [
                '<div class="markos-admin-shell">',
                '  <aside class="markos-admin-sidebar">',
                '    <div class="markos-admin-brand"><span class="markos-admin-mark">M</span><span><b>MARKOS</b><small>CONTROL CENTER</small></span></div>',
                '    <nav class="markos-admin-navigation" aria-label="Admin sections"></nav>',
                '    <div class="markos-admin-sidebar-footer">DATABASE / SQLITE</div>',
                "  </aside>",
                '  <div class="markos-admin-main">',
                '    <header class="markos-admin-topbar">',
                '      <div><span class="markos-admin-eyebrow">MARKOS / ADMIN</span><h1 id="markosAdminTitle">Control Center</h1></div>',
                '      <div class="markos-admin-actions"><span class="markos-admin-user"></span><button type="button" class="markos-admin-logout">Sign out</button><button type="button" class="markos-admin-close" aria-label="Close admin panel"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div>',
                "    </header>",
                '    <main class="markos-admin-content" tabindex="-1"></main>',
                "  </div>",
                "</div>"
            ].join("");
            document.body.appendChild(panel);
            state.panel = panel;
            state.content = panel.querySelector(".markos-admin-content");

            panel.addEventListener("click", handlePanelClick);
            panel.addEventListener("submit", handlePanelSubmit);
            document.addEventListener("keydown", handleGlobalKeydown);
        }

        function showPanel() {
            createPanel();
            state.panel.hidden = false;
            document.body.classList.add("markos-admin-open");
            state.panel.querySelector(".markos-admin-close").focus();
        }

        function closePanel() {
            if (!state.panel) return;
            state.panel.hidden = true;
            document.body.classList.remove("markos-admin-open");
        }

        function handleGlobalKeydown(event) {
            if (!state.panel || state.panel.hidden) return;
            if (event.key === "Escape") closePanel();
        }

        function setMessage(message, type) {
            const existing = state.content.querySelector(".markos-admin-message");
            if (existing) existing.remove();
            if (!message) return;

            const alert = document.createElement("div");
            alert.className = "markos-admin-message is-" + (type || "info");
            alert.setAttribute("role", type === "error" ? "alert" : "status");
            alert.textContent = message;
            state.content.prepend(alert);
        }

        function renderLogin(message) {
            showPanel();
            state.panel.classList.add("is-auth-screen");
            state.panel.querySelector(".markos-admin-navigation").replaceChildren();
            state.panel.querySelector(".markos-admin-logout").hidden = true;
            state.panel.querySelector(".markos-admin-user").textContent = "";
            state.content.innerHTML = [
                '<div class="markos-admin-auth-card">',
                '  <span class="markos-admin-auth-icon"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i></span>',
                '  <span class="markos-admin-eyebrow">RESTRICTED ACCESS</span>',
                "  <h2>Admin sign in</h2>",
                "  <p>Sign in with an administrator account to manage site data.</p>",
                message ? '<div class="markos-admin-message is-error" role="alert"></div>' : "",
                '  <form data-admin-form="login">',
                '    <label>Username<input name="username" autocomplete="username" required maxlength="80"></label>',
                '    <label>Password<input name="password" type="password" autocomplete="current-password" required></label>',
                '    <button class="markos-admin-primary" type="submit"><i class="fa-solid fa-arrow-right-to-bracket" aria-hidden="true"></i> Sign in</button>',
                "  </form>",
                '  <button type="button" class="markos-admin-return">Return to portfolio</button>',
                "</div>"
            ].join("");

            if (message) {
                state.content.querySelector(".markos-admin-message").textContent = message;
            }
            state.content.querySelector('[name="username"]').focus();
        }

        function renderPasswordChange() {
            state.panel.classList.add("is-auth-screen");
            state.panel.querySelector(".markos-admin-navigation").replaceChildren();
            state.panel.querySelector(".markos-admin-logout").hidden = false;
            state.panel.querySelector(".markos-admin-user").textContent = state.username;
            state.content.innerHTML = [
                '<div class="markos-admin-auth-card">',
                '  <span class="markos-admin-auth-icon"><i class="fa-solid fa-key" aria-hidden="true"></i></span>',
                '  <span class="markos-admin-eyebrow">SECURITY REQUIRED</span>',
                "  <h2>Change the seeded password</h2>",
                "  <p>The default admin password is publicly documented. Set a private password before opening any database content.</p>",
                '  <div class="markos-admin-message is-warning" role="status">Use at least 12 characters. The default password cannot be reused.</div>',
                '  <form data-admin-form="change-password">',
                '    <label>Current password<input name="current_password" type="password" autocomplete="current-password" required></label>',
                '    <label>New password<input name="new_password" type="password" autocomplete="new-password" minlength="12" required></label>',
                '    <label>Confirm new password<input name="confirm_password" type="password" autocomplete="new-password" minlength="12" required></label>',
                '    <button class="markos-admin-primary" type="submit"><i class="fa-solid fa-lock" aria-hidden="true"></i> Update password</button>',
                "  </form>",
                "</div>"
            ].join("");
            state.content.querySelector('[name="current_password"]').focus();
        }

        function configureNavigation() {
            const nav = state.panel.querySelector(".markos-admin-navigation");
            nav.replaceChildren();

            const items = [
                { key: "overview", label: "Overview", icon: "fa-chart-pie" }
            ].concat(sections);
            let currentGroup = "";

            items.forEach(function (item) {
                if (item.group && item.group !== currentGroup) {
                    const groupLabel = document.createElement("span");
                    groupLabel.className = "markos-admin-nav-group";
                    groupLabel.textContent = item.group;
                    nav.appendChild(groupLabel);
                    currentGroup = item.group;
                }

                const button = document.createElement("button");
                button.type = "button";
                button.className = "markos-admin-nav-item";
                button.dataset.adminSection = item.key;
                button.setAttribute(
                    "aria-current",
                    state.activeSection === item.key ? "page" : "false"
                );
                const icon = document.createElement("i");
                icon.className = "fa-solid " + item.icon;
                icon.setAttribute("aria-hidden", "true");
                const label = document.createElement("span");
                label.textContent = item.label;
                button.append(icon, label);
                nav.appendChild(button);
            });
        }

        function renderDashboard() {
            state.panel.classList.remove("is-auth-screen");
            state.panel.querySelector(".markos-admin-logout").hidden = false;
            state.panel.querySelector(".markos-admin-user").textContent = state.username;
            configureNavigation();
            state.content.innerHTML = [
                '<div class="markos-admin-page-heading"><div><span class="markos-admin-eyebrow">SYSTEM OVERVIEW</span><h2>Welcome back, <span class="markos-admin-greeting"></span></h2><p>Your portfolio workspace is ready. Review activity or jump into a section.</p></div><div class="markos-admin-heading-actions"><span class="markos-admin-session-badge"><i aria-hidden="true"></i> Secure session</span><button type="button" class="markos-admin-refresh"><i class="fa-solid fa-rotate" aria-hidden="true"></i> Refresh</button></div></div>',
                '<div class="markos-admin-stat-grid"></div>',
                '<section class="markos-admin-shortcuts" aria-labelledby="markosAdminShortcutsTitle"><div class="markos-admin-subheading"><div><span class="markos-admin-eyebrow">WORKSPACE</span><h3 id="markosAdminShortcutsTitle">Quick access</h3></div><span>Jump to a section</span></div><div class="markos-admin-shortcut-grid"></div></section>',
                '<div class="markos-admin-overview-note"><i class="fa-solid fa-circle-info" aria-hidden="true"></i><span>Changes made here are saved to the application database and can affect live site content.</span></div>'
            ].join("");
            state.content.querySelector(".markos-admin-greeting").textContent =
                state.username || "administrator";
            [
                ["projects", "Projects", "Manage your published work.", "fa-layer-group"],
                ["contact_messages", "Messages", "Review incoming messages.", "fa-envelope"],
                ["assistant_fallback_answers", "Assistant knowledge", "Edit saved assistant answers.", "fa-brain"],
                ["visitor_events", "Visitor activity", "Review consented site activity.", "fa-chart-line"]
            ].forEach(function (item) {
                const shortcut = document.createElement("button");
                shortcut.type = "button";
                shortcut.className = "markos-admin-shortcut";
                shortcut.dataset.adminSection = item[0];
                const icon = document.createElement("i");
                icon.className = "fa-solid " + item[3];
                icon.setAttribute("aria-hidden", "true");
                const copy = document.createElement("span");
                copy.className = "markos-admin-shortcut-copy";
                const title = document.createElement("strong");
                title.textContent = item[1];
                const description = document.createElement("small");
                description.textContent = item[2];
                copy.append(title, description);
                const arrow = document.createElement("i");
                arrow.className = "fa-solid fa-arrow-right";
                arrow.setAttribute("aria-hidden", "true");
                shortcut.append(icon, copy, arrow);
                state.content.querySelector(".markos-admin-shortcut-grid").appendChild(shortcut);
            });
            loadOverview();
        }

        async function loadOverview() {
            try {
                const result = await request("overview");
                const grid = state.content.querySelector(".markos-admin-stat-grid");
                if (!grid) return;
                grid.replaceChildren();

                [
                    ["projects", "Project records", "fa-layer-group"],
                    ["contact_messages", "Contact messages", "fa-envelope"],
                    ["assistant_conversations", "AI conversations", "fa-comments"],
                    ["visitor_events", "Visitor events", "fa-chart-line"],
                    ["unique_visitors", "Unique IPs", "fa-users"],
                    ["admins", "Admin accounts", "fa-user-shield"]
                ].forEach(function (item) {
                    const card = document.createElement("article");
                    card.className = "markos-admin-stat-card";
                    const icon = document.createElement("i");
                    icon.className = "fa-solid " + item[2];
                    icon.setAttribute("aria-hidden", "true");
                    const number = document.createElement("strong");
                    number.textContent = String(result.counts[item[0]] || 0);
                    const label = document.createElement("span");
                    label.textContent = item[1];
                    card.append(icon, number, label);
                    grid.appendChild(card);
                });
            } catch (error) {
                if (error.status === 401 || error.status === 419) {
                    await open();
                    return;
                }
                setMessage(error.message, "error");
            }
        }

        function renderCell(value, column, table) {
            if (value === null || value === undefined) return "—";
            const text = String(value).replace(/\s+/g, " ").trim();
            if (column === "created_at" && table === "visitor_events") {
                return text;
            }
            if (
                column === "created_at" &&
                /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})?$/i.test(text)
            ) {
                const timestampValue = text.replace(" ", "T");
                const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(timestampValue);
                const timestamp = new Date(
                    hasTimezone ? timestampValue : timestampValue + "Z"
                );
                if (!Number.isNaN(timestamp.getTime())) {
                    return new Intl.DateTimeFormat("en-PH", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: timeZone
                    }).format(timestamp);
                }
            }
            return text.length > 120 ? text.slice(0, 117) + "…" : text;
        }

        function renderTable(result) {
            state.activeTableData = result;
            state.panel.classList.remove("is-auth-screen");
            state.panel.querySelector(".markos-admin-logout").hidden = false;
            state.panel.querySelector(".markos-admin-user").textContent = state.username;
            configureNavigation();

            const title = result.label;
            const createButton = result.read_only
                ? ""
                : '<button type="button" class="markos-admin-primary markos-admin-create"><i class="fa-solid fa-plus" aria-hidden="true"></i> Add record</button>';
            const sectionDescription = result.read_only
                ? "<p>Visitor activity includes IP and basic device details. Records are removed after 30 days.</p>"
                : '<p class="markos-admin-record-count"></p>';
            state.content.innerHTML = [
                '<div class="markos-admin-page-heading"><div><span class="markos-admin-eyebrow">DATABASE / ' + result.table.replace(/_/g, " ").toUpperCase() + '</span><h2></h2>' + sectionDescription + '</div>' + createButton + '</div>',
                '<form class="markos-admin-search" data-admin-form="search"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input name="search" type="search" placeholder="Search this section" aria-label="Search records"><button type="submit">Search</button></form>',
                '<div class="markos-admin-table-wrap"><table class="markos-admin-table"><thead><tr></tr></thead><tbody></tbody></table><div class="markos-admin-empty" hidden>No records found in this section.</div></div>',
                '<div class="markos-admin-pagination"><button type="button" data-admin-page="-1">Previous</button><span></span><button type="button" data-admin-page="1">Next</button></div>'
            ].join("");
            state.content.querySelector("h2").textContent = title;
            if (!result.read_only) {
                state.content.querySelector(".markos-admin-record-count").textContent =
                    result.total + " record" + (result.total === 1 ? "" : "s");
            }
            const head = state.content.querySelector("thead tr");
            const body = state.content.querySelector("tbody");
            const table = state.content.querySelector(".markos-admin-table");
            if (result.table === "visitor_events") {
                table.classList.add("is-visitor-activity");
            }
            const displayColumns = result.table === "visitor_events"
                ? result.columns.filter(function (column) {
                    return column !== result.primary;
                })
                : result.columns.slice(0, 6);

            displayColumns.forEach(function (column) {
                const cell = document.createElement("th");
                cell.scope = "col";
                cell.textContent = column.replace(/_/g, " ");
                head.appendChild(cell);
            });
            if (!result.read_only) {
                const actionsHeader = document.createElement("th");
                actionsHeader.scope = "col";
                actionsHeader.textContent = "Actions";
                head.appendChild(actionsHeader);
            }

            result.rows.forEach(function (row) {
                const tr = document.createElement("tr");
                tr.dataset.recordId = row[result.primary];
                displayColumns.forEach(function (column) {
                    const cell = document.createElement("td");
                    cell.textContent = renderCell(row[column], column, result.table);
                    if (column === "created_at") {
                        cell.title = cell.textContent;
                    } else if (row[column] !== null) {
                        cell.title = String(row[column]);
                    }
                    tr.appendChild(cell);
                });
                if (!result.read_only) {
                    const actions = document.createElement("td");
                    actions.className = "markos-admin-row-actions";
                    const edit = document.createElement("button");
                    edit.type = "button";
                    edit.dataset.adminEdit = "true";
                    edit.dataset.recordId = row[result.primary];
                    edit.textContent = "Edit";
                    const remove = document.createElement("button");
                    remove.type = "button";
                    remove.className = "is-danger";
                    remove.dataset.adminDelete = "true";
                    remove.dataset.recordId = row[result.primary];
                    remove.textContent = "Delete";
                    actions.append(edit, remove);
                    tr.appendChild(actions);
                }
                body.appendChild(tr);
            });

            state.content.querySelector(".markos-admin-empty").hidden =
                result.rows.length !== 0;
            const pageCount = Math.max(1, Math.ceil(result.total / result.page_size));
            const pageStatus = state.content.querySelector(".markos-admin-pagination span");
            pageStatus.textContent = "Page " + result.page + " of " + pageCount;
            state.content.querySelector('[data-admin-page="-1"]').disabled =
                result.page <= 1;
            state.content.querySelector('[data-admin-page="1"]').disabled =
                result.page >= pageCount;
            state.content.querySelector('[name="search"]').value = state.search;
        }

        async function loadSection() {
            if (state.activeSection === "overview") {
                renderDashboard();
                return;
            }

            state.content.innerHTML = '<div class="markos-admin-loading"><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Loading records...</div>';
            try {
                const params = new URLSearchParams({
                    action: "list",
                    table: state.activeSection,
                    page: String(state.page),
                    search: state.search
                });
                const response = await fetch(apiUrl + "?" + params.toString(), {
                    credentials: "same-origin"
                });
                const result = await response.json();
                if (!response.ok || !result.success) {
                    throw new Error(result.message || "Unable to load records.");
                }
                renderTable(result);
            } catch (error) {
                if (error.status === 401 || error.status === 419) {
                    await open();
                    return;
                }
                state.content.innerHTML = "";
                setMessage(error.message, "error");
            }
        }

        function addFormField(form, field, schema, value) {
            const label = document.createElement("label");
            label.className = "markos-admin-field";
            const title = document.createElement("span");
            const fieldLabel = field.replace(/_/g, " ");
            title.textContent = state.activeSection === "admins" && field === "password"
                ? "New password"
                : fieldLabel.charAt(0).toUpperCase() + fieldLabel.slice(1);
            label.appendChild(title);

            const isLong = [
                "description", "message", "answer", "implementation",
                "highlights", "keywords_json", "items", "details",
                "verification_note", "fallback_reason", "question",
                "user_agent", "tags"
            ].includes(field);
            let input;

            if (field === "is_published" || field === "is_main") {
                input = document.createElement("select");
                [["1", "Yes"], ["0", "No"]].forEach(function (item) {
                    const option = document.createElement("option");
                    option.value = item[0];
                    option.textContent = item[1];
                    input.appendChild(option);
                });
                input.value = String(value === undefined || value === ""
                    ? (field === "is_published" ? "1" : "0")
                    : value);
            } else if (isLong) {
                input = document.createElement("textarea");
                input.rows = field === "answer" || field === "description" ? 5 : 3;
                input.value = value === null || value === undefined ? "" : String(value);
            } else {
                input = document.createElement("input");
                const type = String(schema.type || "").toUpperCase();
                input.type = field === "password"
                    ? "password"
                    : type.includes("INT") || field === "sort_order" || field === "project_id"
                        ? "number"
                        : "text";
                input.value = field === "password"
                    ? ""
                    : value === null || value === undefined ? "" : String(value);
                if (field === "password") {
                    input.autocomplete = "new-password";
                    input.minLength = 12;
                    input.placeholder = state.activeRecord
                        ? "Enter a new password (optional)"
                        : "At least 12 characters";
                }
            }

            input.name = field;
            input.required = Boolean(schema.required);
            label.appendChild(input);

            if (field === "password" && state.activeRecord) {
                const note = document.createElement("small");
                note.textContent =
                    "Optional. Leave blank to keep the current password. New passwords need at least 12 characters.";
                label.appendChild(note);
            } else if (state.activeSection === "journey" && field === "label") {
                const note = document.createElement("small");
                note.textContent = "Displayed as the area number, for example 01.";
                label.appendChild(note);
            } else if (state.activeSection === "journey" && field === "icon") {
                const note = document.createElement("small");
                note.textContent = "Font Awesome icon class, for example fa-code.";
                label.appendChild(note);
            } else if (state.activeSection === "journey" && field === "tags") {
                const note = document.createElement("small");
                note.textContent = "Separate each tag with |, for example PHP|JavaScript|SQL.";
                label.appendChild(note);
            }
            form.appendChild(label);
        }

        function openRecordForm(record) {
            const result = state.activeTableData;
            if (!result) return;
            state.activeRecord = record || null;

            const overlay = document.createElement("div");
            overlay.className = "markos-admin-form-backdrop";
            overlay.dataset.adminFormBackdrop = "true";
            const dialog = document.createElement("section");
            dialog.className = "markos-admin-form-dialog" +
                (state.activeSection === "admins" ? " is-admin-account-form" : "");
            dialog.setAttribute("role", "dialog");
            dialog.setAttribute("aria-modal", "true");
            dialog.setAttribute("aria-labelledby", "markosAdminFormTitle");

            const header = document.createElement("header");
            const headingGroup = document.createElement("div");
            const heading = document.createElement("h3");
            heading.id = "markosAdminFormTitle";
            heading.textContent = state.activeSection === "admins"
                ? record ? "Edit administrator" : "Add administrator"
                : record ? "Edit " + result.label : "Add " + result.label;
            headingGroup.appendChild(heading);
            if (state.activeSection === "admins") {
                const description = document.createElement("p");
                description.className = "markos-admin-form-description";
                description.textContent = record
                    ? "Update the username or set a new password."
                    : "Create a secure administrator account.";
                headingGroup.appendChild(description);
            }
            const close = document.createElement("button");
            close.type = "button";
            close.dataset.adminFormClose = "true";
            close.setAttribute("aria-label", "Close record form");
            close.textContent = "×";
            header.append(headingGroup, close);

            const form = document.createElement("form");
            form.dataset.adminForm = "record";
            const fields = document.createElement("div");
            fields.className = "markos-admin-fields";
            result.editable_columns.forEach(function (field) {
                addFormField(
                    fields,
                    field,
                    result.field_schema[field] || {},
                    record ? record[field] : undefined
                );
            });
            const footer = document.createElement("footer");
            const cancel = document.createElement("button");
            cancel.type = "button";
            cancel.dataset.adminFormClose = "true";
            cancel.textContent = "Cancel";
            const save = document.createElement("button");
            save.type = "submit";
            save.className = "markos-admin-primary";
            save.textContent = record ? "Save changes" : "Create record";
            footer.append(cancel, save);
            form.append(fields, footer);
            dialog.append(header, form);
            overlay.appendChild(dialog);
            state.content.appendChild(overlay);
            const focusTarget = form.querySelector("input, textarea, select");
            if (focusTarget) focusTarget.focus();
        }

        function renderMessageForm(message, type) {
            const existing = state.content.querySelector(".markos-admin-message");
            if (existing) existing.remove();
            setMessage(message, type);
        }

        async function handlePanelSubmit(event) {
            const form = event.target.closest("form[data-admin-form]");
            if (!form) return;
            event.preventDefault();
            const formType = form.dataset.adminForm;
            const submit = form.querySelector('[type="submit"]');

            if (submit) {
                submit.disabled = true;
                submit.dataset.originalText = submit.textContent;
                submit.textContent = "Please wait...";
            }

            try {
                if (formType === "login") {
                    const values = new FormData(form);
                    const result = await request("login", {
                        username: values.get("username"),
                        password: values.get("password")
                    });
                    state.username = result.username || "";
                    if (result.password_change_required) {
                        renderPasswordChange();
                    } else {
                        state.activeSection = "overview";
                        renderDashboard();
                    }
                    return;
                }

                if (formType === "change-password") {
                    const values = new FormData(form);
                    if (values.get("new_password") !== values.get("confirm_password")) {
                        throw new Error("The new password confirmation does not match.");
                    }
                    await request("change_initial_password", {
                        current_password: values.get("current_password"),
                        new_password: values.get("new_password")
                    });
                    renderDashboard();
                    setMessage("Password updated. Admin panel access is now enabled.", "success");
                    return;
                }

                if (formType === "search") {
                    state.search = String(new FormData(form).get("search") || "").trim();
                    state.page = 1;
                    await loadSection();
                    return;
                }

                if (formType === "record") {
                    const record = {};
                    new FormData(form).forEach(function (value, key) {
                        record[key] = value;
                    });
                    await request(state.activeRecord ? "update" : "create", {
                        table: state.activeSection,
                        id: state.activeRecord
                            ? state.activeRecord[state.activeTableData.primary]
                            : undefined,
                        record: record
                    });
                    await loadSection();
                    setMessage(
                        state.activeRecord ? "Record updated." : "Record created.",
                        "success"
                    );
                    return;
                }
            } catch (error) {
                if (error.status === 401 || error.status === 419) {
                    state.csrfToken = "";
                    await open();
                    return;
                }
                if (formType === "record") {
                    renderMessageForm(error.message, "error");
                } else {
                    setMessage(error.message, "error");
                }
            } finally {
                if (submit && submit.isConnected) {
                    submit.disabled = false;
                    if (submit.dataset.originalText) {
                        submit.textContent = submit.dataset.originalText;
                        delete submit.dataset.originalText;
                    }
                }
            }
        }

        async function handlePanelClick(event) {
            const target = event.target instanceof Element
                ? event.target.closest("button")
                : null;
            if (!target || !state.panel.contains(target)) return;

            if (target.classList.contains("markos-admin-close") ||
                target.classList.contains("markos-admin-return")) {
                closePanel();
                return;
            }

            if (target.classList.contains("markos-admin-logout")) {
                try {
                    await request("logout");
                    state.username = "";
                    renderLogin("You have signed out.");
                } catch (error) {
                    setMessage(error.message, "error");
                }
                return;
            }

            if (target.dataset.adminSection) {
                state.activeSection = target.dataset.adminSection;
                state.page = 1;
                state.search = "";
                state.activeRecord = null;
                await loadSection();
                return;
            }

            if (target.classList.contains("markos-admin-refresh")) {
                await loadOverview();
                return;
            }

            if (target.classList.contains("markos-admin-create")) {
                openRecordForm(null);
                return;
            }

            if (target.dataset.adminFormClose) {
                const backdrop = target.closest(".markos-admin-form-backdrop");
                if (backdrop) backdrop.remove();
                return;
            }

            if (target.dataset.adminEdit) {
                const recordId = target.dataset.recordId;
                const record = state.activeTableData.rows.find(function (row) {
                    return String(row[state.activeTableData.primary]) === recordId;
                });
                if (record) openRecordForm(record);
                return;
            }

            if (target.dataset.adminDelete) {
                const recordId = target.dataset.recordId;
                if (!window.confirm("Delete this record? This cannot be undone.")) return;
                try {
                    await request("delete", {
                        table: state.activeSection,
                        id: recordId
                    });
                    await loadSection();
                    setMessage("Record deleted.", "success");
                } catch (error) {
                    setMessage(error.message, "error");
                }
                return;
            }

            if (target.dataset.adminPage) {
                state.page += Number(target.dataset.adminPage);
                await loadSection();
            }
        }

        async function open() {
            showPanel();
            state.content.innerHTML =
                '<div class="markos-admin-loading"><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Verifying admin session...</div>';

            try {
                const session = await request("session");
                state.csrfToken = session.csrf_token;
                state.username = session.username || "";
                if (!session.authenticated) {
                    renderLogin("");
                } else if (session.password_change_required) {
                    renderPasswordChange();
                } else {
                    state.activeSection = "overview";
                    renderDashboard();
                }
            } catch (error) {
                state.content.innerHTML = "";
                setMessage(error.message, "error");
            }
        }

        async function restore() {
            try {
                const session = await request("session");
                state.csrfToken = session.csrf_token;
                state.username = session.username || "";
                if (!session.authenticated) return;

                showPanel();
                if (session.password_change_required) {
                    renderPasswordChange();
                } else {
                    state.activeSection = "overview";
                    renderDashboard();
                }
            } catch (error) {
                console.error("MARKOS: Unable to restore the admin session.", error);
            }
        }

        return { open: open, restore: restore };
    };
})(window, document);
