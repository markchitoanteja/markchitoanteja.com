(function (window, document) {
    "use strict";

    window.MarkOSModules = window.MarkOSModules || {};
    window.MarkOSModules.terminal = function (app) {
        const $ = app.$;
        const CONFIG = app.CONFIG;
        const unlockAudio = app.audio.unlockAudio;
        const playSound = app.audio.playSound;
        const playKeyTick = app.audio.playKeyTick;
        const playExclusiveEffect = app.audio.playExclusiveEffect;
        const LOCAL_TIME_ZONE = "Asia/Manila";

        function formatLocalTime(date, options) {
            return new Intl.DateTimeFormat("en-PH", Object.assign({
                timeZone: LOCAL_TIME_ZONE
            }, options)).format(date);
        }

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
                "Full-Stack Web Developer | PHP & Python",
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

        function escapeHTML(value) {
            return $("<div>").text(String(value)).html();
        }

        // =========================================================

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
                "/var/www/html/public/assets/documents/mark-chito-anteja-cv.pdf":
                    "assets/documents/mark-chito-anteja-cv.pdf"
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
            printOutput(formatLocalTime(new Date(), {
                dateStyle: "full",
                timeStyle: "long"
            }));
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
                formatLocalTime(new Date(), {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: false
                }) +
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
                formatLocalTime(new Date(), {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: false
                }) +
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

            wget: "wget - download an approved public file\n\nUsage: wget FILE\n\nAvailable file:\n  /var/www/html/public/assets/documents/mark-chito-anteja-cv.pdf\n\nDownloads the portfolio CV through the browser.",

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
                app.visitorAnalytics.trackNavigation(page);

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
                node.textContent = formatLocalTime(new Date(), {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: false
                });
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

        function initializeTerminal() {
            initializeAccessClock();
            updatePrompt();
        }

        return {
            initialize: initializeTerminal,
            execute: execute,
            escapeHTML: escapeHTML,
            elements: elements,
            state: state
        };
    };
})(window, document);
