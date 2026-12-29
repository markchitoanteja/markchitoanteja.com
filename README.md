# MARKOS Personal Portfolio

MARKOS is an interactive, terminal-inspired personal portfolio for **Mark Chito Anteja**, an IT professional and web developer. It combines a desktop-style Linux experience, AJAX-powered portfolio pages, a SQLite-backed content system, a contact form, and an AI assistant.

[![Live Website](https://img.shields.io/badge/Live-markchitoanteja.com-38bdf8?style=for-the-badge)](https://www.markchitoanteja.com/)
[![PHP](https://img.shields.io/badge/PHP-8.1+-777BB4?style=for-the-badge&logo=php&logoColor=white)](https://www.php.net/)
[![SQLite](https://img.shields.io/badge/SQLite-Database-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://sqlite.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6-F7DF1E?style=for-the-badge&logo=javascript&logoColor=111827)](https://developer.mozilla.org/docs/Web/JavaScript)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

## Preview

**Live website:** [https://www.markchitoanteja.com/](https://www.markchitoanteja.com/)

<p align="center">
  <img src="public/assets/images/markos-preview.jpg" alt="MARKOS portfolio preview" width="100%">
</p>

> The application deliberately displays a mobile notice on viewports below 992 px and is designed primarily for desktop and laptop displays.

## Screenshots

These screenshots show the running desktop interface, portfolio pages, and the AI assistant with its persistent inference-telemetry panel.

<p align="center">
  <img src="public/assets/images/screenshots/terminal-home.png" alt="MARKOS terminal and home page running locally" width="100%">
</p>

<p align="center">
  <img src="public/assets/images/screenshots/projects-page.png" alt="MARKOS projects page displayed in the terminal workspace" width="100%">
</p>

<p align="center">
  <img src="public/assets/images/screenshots/ai-assistant.png" alt="MARKOS AI assistant with inference telemetry in the left sidebar" width="100%">
</p>

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Project Gallery](#project-gallery)
- [Screenshots](#screenshots)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Requirements](#requirements)
- [Installation](#installation)
- [Using MARKOS](#using-markos)
- [System Build Monitor](#system-build-monitor)
- [System Audit](#system-audit)
- [AI Assistant Setup](#ai-assistant-setup)
- [Database](#database)
- [Terminal Commands](#terminal-commands)
- [Configuration](#configuration)
- [Security](#security)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Customization](#customization)
- [License](#license)

## Overview

MARKOS presents a professional profile as a simulated computing environment rather than a conventional scrolling website.

Visitors can:

1. Initialize the MARKOS system through an animated boot screen.
2. Navigate through a simulated terminal.
3. Open profile, skills, projects, journey, contact, and AI sections.
4. Execute a Linux-style command set.
5. View the portfolio CV and download its PDF.
6. Browse project records populated from SQLite.
7. Send contact messages through a protected form.
8. Chat with MARKOS AI using Ollama locally, Groq on a public host, or the local knowledge fallback.

## Features

### Terminal Experience

- Animated system standby and initialization sequence
- Matrix-style background effects
- Interactive command prompt
- Command history and Tab-style suggestions
- Quick command shortcut panel
- Developer command palette (`Ctrl + Alt + K`) for website-only diagnostics and interface preferences
- Virtual filesystem-style navigation
- Loading states and standard-output views
- Desktop-width restriction with a dedicated unsupported-device screen

### Developer Command Palette

Open the palette with **Ctrl + Alt + K**, then type a command. Press **Enter** to run it, use the arrow keys to navigate suggestions or command history, and press **Escape** to close it. The palette is available across AJAX-loaded pages.

| Command | Action |
|---|---|
| `dev enable` / `dev disable` / `dev status` | Toggle website restrictions and inspection/debug access, or check the current state |
| `debug enable` / `debug disable` / `debug status` | Show, hide, or check the in-page diagnostics panel |
| `inspect enable` / `inspect disable` / `inspect status` | Inspect page element tags, classes, and dimensions; `Escape` exits inspection mode |
| `ui animations on` / `ui animations off` | Toggle and save animation preference |
| `ui sounds on` / `ui sounds off` | Toggle and save sound preference |
| `ui theme dark` / `ui theme light` | Change and save the workspace theme |
| `builder` / `open builder` / `deployment builder` | Open the loopback-only MARKOS Deployment Builder |
| `system info` / `system status` / `system help` / `system clear` | View safe browser/page details, current UI states, help, or clear palette output |

The palette is also available with **Ctrl + Shift + K**. **Ctrl + Alt + K** remains supported for compatibility.

Developer mode is disabled by default. In that state, MARKOS suppresses the website's right-click context menu and attempts to intercept F12 and Ctrl+Shift+I/J/C. These are website-level restrictions only: browsers and operating systems may still provide native developer tools or other ways to inspect a page. MARKOS displays a styled security warning in the browser console and, when a developer-tools window changes the page viewport, loads an AJAX warning overlay until it closes. Run `dev enable` to restore the site's context menu and allow the website inspection/debug commands; use `inspect enable` or `debug enable` to activate those tools. `dev disable` restores the website restrictions and deactivates inspection/debug panels.

The selected developer-mode state, along with theme, animation, and sound preferences, is stored locally in the browser. The diagnostics output avoids form values and credentials. The palette and its `Ctrl + Alt + K` shortcut remain available regardless of developer mode.

### System Build Monitor

The project keeps its semantic version, sequential build number, timestamp, latest changes, and build history in [app/config/build-manifest.json](app/config/build-manifest.json). The initial baseline is `MARKOS v2.1.0+BUILD.0001`.

To monitor source changes on Windows:

1. In VS Code, run **Tasks: Run Task** and select **MARKOS: Start build monitor**, or use PowerShell:

   ```powershell
   powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\watch-build.ps1
   ```

2. Leave the task running while editing. File content hashes and a short debounce group save-related events into one build; unchanged files are ignored.
3. Open the command palette with **Ctrl + Alt + K**, run `dev enable`, then `debug enable` to view **SYSTEM BUILD MONITOR**. The panel refreshes every 15 seconds while visible.
4. Stop the monitor with **Ctrl + C** in its task terminal.

The monitor's exclusions and event timing are in [scripts/build-monitor.config.json](scripts/build-monitor.config.json). The semantic release bump is controlled by `version_bump`, which accepts `major`, `minor`, or `patch` (the default is `patch`). Each saved batch increments the sequential build number and, according to the configured bump, the semantic version. After each build, the watcher synchronizes `.env`'s `APP_VERSION` to the full build identifier (for example, `MARKOS-2.1.1+0046`). Editing that line also triggers a build; other `.env` values remain excluded and are neither hashed nor logged. The watcher requires Windows PowerShell and is a local development tool; it does not expose a browser action for incrementing builds. Build status is limited to loopback requests or an authenticated administrator session. CSS and JavaScript URLs use per-file content fingerprints; the CSS bundle fingerprint includes all CSS modules.

The manifest also records `major`, `minor`, and `patch` fields.

### MARK-OS Branding

MARKOS interface branding distinguishes the name as **MARK** plus a differently colored **OS** in selected brand, heading, and UI-name contexts. Terminal output, ordinary logs, command text, and plain text/prose remain unmodified. The developer-tools security warning is a styled console banner. The AI welcome/status and chat labels remain plain text in the AI interface; generated AI responses may use normal MARKOS branding outside exempt code and terminal/log contexts.

The global branding script is [public/assets/js/markos-branding.js](public/assets/js/markos-branding.js). AI-specific styling is in [public/assets/css/modules/ai-chat.css](public/assets/css/modules/ai-chat.css).

### Deployment Builder

The local Deployment Builder is available at `http://localhost/markchitoanteja.com/deployment-builder` (directory URL, without `index.php`) and is protected for loopback access.

The builder reads and validates `.env`, generates protected `app/config/production.php`, performs non-sending SMTP and Groq checks, refuses failed integration validation, and packages only production allowlisted application files. It includes `resources/knowledge/reference.md` and excludes the legacy `resources/knowledge/reference.txt`. `.env`, development tooling, repository metadata, other documentation, logs, backups, uploads, and local database data are excluded. The package is clean and does not include deployment instruction or deployment-manifest add-on files.

It uses AJAX for build status and package output. `/deployment-builder/index.php` is disabled by the Apache rewrite rules; use the directory URL.

### System Audit

The project-wide audit findings and verification details are recorded in [docs/system-audit.md](docs/system-audit.md).

### Portfolio Pages

- **Home**: profile overview and primary calls to action
- **About**: biography, education, qualifications, and professional perspective
- **Skills**: categorized technical capabilities
- **Projects**: database-backed project archive, fitted previews, and an accessible full-screen image gallery
- **Journey**: education, entrepreneurship, and continuous-learning timeline
- **Contact**: contact directory and validated submission form
- **AI**: interactive personal assistant

### Dynamic Content

Portfolio settings, projects, skills, and journey entries are read from SQLite and can be initialized or migrated automatically when the application bootstrap is loaded.

### AI Assistant

The AI endpoint selects a provider automatically based on the request host:

- `localhost` and other local hosts use Ollama (`gemma3:1b` by default).
- Public hosts use the Groq API.
- If inference is unavailable, the assistant can answer from its curated FAQ and `resources/knowledge/reference.md`.

The AI page keeps inference telemetry in the left sidebar. It reports provider/model and available timing or token statistics; unavailable measurements are shown as `N/A`. Knowledge-base fallback answers are identified as fallback rather than model-generated responses.

### Contact Form

- Server-side field validation
- CSRF token validation
- Honeypot spam protection
- SQLite message storage
- IP address and user-agent metadata
- Success, validation, and server-error JSON responses

## Project Gallery

The portfolio also showcases the following project records.

<table>
  <tr>
    <td width="50%" align="center">
      <img src="public/assets/images/grade-monitoring-system.png" alt="Grade Monitoring System" width="100%">
      <br><strong>Grade Monitoring System</strong>
    </td>
    <td width="50%" align="center">
      <img src="public/assets/images/marklm.png" alt="MarkLM AI assistant" width="100%">
      <br><strong>MarkLM</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="public/assets/images/kuya-mark-wifi.png" alt="Kuya Mark Wi-Fi" width="100%">
      <br><strong>Kuya Mark Wi-Fi</strong>
    </td>
    <td width="50%" align="center">
      <img src="public/assets/images/barangay-household-monitoring-system.png" alt="Barangay Household Monitoring System" width="100%">
      <br><strong>Barangay Household Monitoring System</strong>
    </td>
  </tr>
</table>

## Technology Stack

| Area | Technology |
|---|---|
| Backend | PHP 8.1+ |
| Database | SQLite 3 with PDO |
| Frontend | HTML5, CSS3, JavaScript |
| UI | Bootstrap 5.3, Font Awesome 6 |
| AJAX / DOM | jQuery 3.7 |
| Markdown | Marked |
| HTML Sanitization | DOMPurify |
| AI Providers | Ollama locally; Groq on public hosts |
| AI fallback | Curated local knowledge and `resources/knowledge/reference.md` |
| Server | Apache or another PHP-capable web server |
| Recommended Environment | XAMPP on Windows |

## Architecture

```text
Browser
  |
  |  HTTP / AJAX
  v
index.php -> public/index.php
  |
  +-- public/assets/js/loader.js
  |     +-- Device detection
  |     +-- Boot experience
  |     +-- main application script loading
  |
  +-- public/assets/js/main.js
  |     +-- Terminal command interpreter
  |     +-- Page loading
  |     +-- Contact form handling
  |     +-- AI chat handling
  |
  +-- public/api/page.php
  |     +-- resources/views/pages/
  |
  +-- public/api/contact-submit.php
  |     +-- Validation and SQLite message storage
  |
  +-- public/api/assistant.php
        +-- Ollama streaming / Groq chat completions
        +-- Inference telemetry
        +-- Curated knowledge fallback

app/bootstrap/app.php
  +-- Central paths and dynamic base URL detection
  +-- Secure session configuration
  +-- PDO SQLite initialization and default content seeding
```

## Project Structure

```text
markchitoanteja.com/
├── app/
│   ├── bootstrap/          # Application bootstrap and centralized version helpers
│   ├── config/             # AI and build manifest configuration
│   └── services/           # Contact email service
├── public/
│   ├── api/                # AJAX endpoints, including restricted build status
│   ├── assets/
│   │   ├── audio/
│   │   ├── css/
│   │   ├── documents/      # Downloadable CV and previews
│   │   ├── images/         # Portfolio, project, and README images
│   │   └── js/             # Loader, application, and modules
│   ├── favicon.ico
│   └── index.php           # Public HTML entry point
├── resources/
│   ├── knowledge/reference.md
│   └── views/
│       ├── layouts/shell.php
│       └── pages/          # AJAX-loaded portfolio pages and helpers
├── storage/
│   ├── database/portfolio.sqlite
│   ├── build/              # Private build monitor state
│   └── logs/
├── scripts/
│   ├── build-monitor.config.json
│   └── watch-build.ps1
├── docs/system-audit.md
├── .vscode/tasks.json     # Windows build-monitor task
├── .env                    # Local secrets; not tracked or web-accessible
├── .env.example            # Safe environment-variable template
├── .htaccess               # XAMPP compatibility routing and access rules
├── index.php               # Root compatibility entry point
└── root.php                # Root compatibility endpoint for the shell
```

## Requirements

- Windows with XAMPP is the documented local setup; other PHP-capable web servers also work.
- PHP 8.1 or newer.
- Composer 2 for the PHPMailer SMTP dependency.
- A modern desktop browser with JavaScript enabled and a viewport at least `992 px` wide.
- No npm install step is required.

### PHP Extensions

- `pdo`
- `pdo_sqlite`
- `sqlite3`
- `curl`
- `mbstring` recommended
- `session`
- `json`
- `openssl`

### Browser

- Desktop or laptop screen
- A viewport of at least `992 px`
- JavaScript enabled
- A modern browser

## Installation

### XAMPP on Windows

1. Install XAMPP with PHP 8.1 or newer.
2. Clone or extract the project so its files are directly inside:

   ```text
   C:\xampp\htdocs\markchitoanteja.com
   ```

   For example, from PowerShell:

   ```powershell
   Set-Location C:\xampp\htdocs
   git clone https://github.com/markchitoanteja/markchitoanteja.com.git
   ```

3. Install the locked PHP dependencies from the project directory:

   ```powershell
   composer install --no-dev --optimize-autoloader
   ```

4. Open `C:\xampp\php\php.ini`. Enable `pdo_sqlite`, `sqlite3`, `curl`, and `openssl` if they are commented out, then restart Apache from the XAMPP Control Panel.
5. Confirm the extensions are available in the PHP version used by Apache. From the XAMPP Shell or PowerShell, run:

   ```powershell
   php -m
   ```

   Check for `PDO`, `pdo_sqlite`, `sqlite3`, `curl`, and `openssl`.

6. Allow Apache to read and write to `storage/database/` and `storage/logs/`. The SQLite database is initialized and migrated by the application when needed.
7. Create or update the project-root `.env` using `.env.example` as a template. Do not overwrite an existing `.env`; merge in the required keys. `.env` is ignored by Git:

   ```ini
   GROQ_API_KEY=
   EMAIL_ADDRESS=support@markchitoanteja.com
   EMAIL_PASSWORD="your-hostinger-mailbox-password"
   SMTP_HOST=smtp.hostinger.com
   SMTP_PORT=465
   SMTP_ENCRYPTION=ssl
   SMTP_USERNAME=support@markchitoanteja.com
   ```

   Replace the password locally; never commit it. Keep it quoted if it contains INI special characters. A Groq key is not needed for the default localhost/Ollama setup.
8. Start Apache and open:

   ```text
   http://localhost/markchitoanteja.com/
   ```

The application detects its base URL, so it also works from a subdirectory or a configured domain.

### PHP Built-In Server

As an alternative to Apache, run the PHP development server from the project directory:

```powershell
Set-Location C:\xampp\htdocs\markchitoanteja.com
php -S localhost:8000 -t public
```

Then open `http://localhost:8000/`. The public directory is the document root, so the PHP development server does not need Apache rewrite rules. Stop the server with `Ctrl+C` when finished.

For the normal XAMPP subfolder URL, Apache must allow `.htaccess` overrides and have `mod_rewrite` enabled. The root rules map the existing `/assets`, `/api`, and `/root.php` URLs into `public/`; source, configuration, and storage directories are denied direct requests.

## Using MARKOS

1. Open the local URL in a desktop browser at least `992 px` wide.
2. Select **INITIALIZE SYSTEM** and wait for the startup sequence.
3. Enter commands in the terminal on the left, press **Enter**, or click one of the command shortcuts.
4. Use `help` to list available commands. For example:

   ```text
   ls -la
   browser /var/www/html/projects.html
   launch ai
   clear
   ```

   `browser` opens portfolio pages inside the workspace. `clear` resets the output and displays a standby screen with command shortcuts.
5. Select **SHOW MY CV** to view the CV; use its **Download CV** button to download the PDF.
6. Select **AI ASSISTANT** or run `launch ai` to open the chat. The inference telemetry panel remains in the left sidebar.

The terminal is a browser-based simulation, not a Windows or Linux shell. Commands are handled by MARKOS and do not execute arbitrary operating-system commands.

## AI Assistant Setup

### Local development with Ollama

On `localhost`, the assistant automatically selects Ollama. Install Ollama, then download the configured model:

```powershell
ollama pull gemma3:1b
ollama list
```

Keep the Ollama service running at `http://127.0.0.1:11434`. On Windows, the Ollama app normally starts the service; if it is not running, start it with `ollama serve`. The first request may take longer while the model loads. If Ollama is unavailable, the assistant uses its local knowledge fallback.

### Groq cloud provider

Public hostnames automatically select Groq. Set `GROQ_API_KEY` in the server environment or in the root `.env` file:

PowerShell:

```powershell
$env:GROQ_API_KEY = "your-api-key"
php -S localhost:8000
```

For Apache, setting the key in the project-root `.env` file is usually the simplest local option:

```ini
GROQ_API_KEY=your-api-key
```

Alternatively, configure a persistent Windows user environment variable:

```powershell
[Environment]::SetEnvironmentVariable(
  "GROQ_API_KEY",
  "your-api-key",
  "User"
)
```

Restart Apache or your terminal after setting the variable.

On `localhost`, automatic selection still prefers Ollama even if a Groq key is present. To test Groq locally, temporarily set `'provider' => 'groq'` in [app/config/ai.php](app/config/ai.php); restore `'provider' => 'auto'` afterward.

AI configuration in [app/config/ai.php](app/config/ai.php) defines:

- Automatic/local provider selection and model names
- Provider endpoints, timeouts, generation settings, and output limits
- Knowledge-reference file
- Session rate limits

The default policy allows 15 AI requests per 60-second session window. Reaching the limit uses the local knowledge fallback.

## Database

The SQLite database is stored at:

```text
storage/database/portfolio.sqlite
```

The database configuration automatically creates these tables:

- `admins`
- `settings`
- `projects`
- `project_images`
- `skills`
- `journey`
- `contact_messages`

On the first load, default settings and sample portfolio content are inserted. The bootstrap creates `project_images` and transactionally copies each existing project preview into its main-image slot without changing project IDs or legacy image paths. Additional gallery images can be stored in this table with a sort order; a project can have only one main image.

Project previews preserve their full image in consistent card frames. Open a preview to browse its gallery with the on-screen controls, arrow keys, Escape, backdrop click, or a touch swipe.

For deployments, back up `storage/database/portfolio.sqlite` regularly. Root access rules and `storage/.htaccess` prevent direct web access to runtime data.

## Terminal Commands

Run `help` inside MARKOS to see the complete command list.

Useful commands include:

```text
help
ls -la
pwd
cd /
tree
cat about.txt
wc
stat
file
grep
find
uname
uptime
free
df
ps
top
env
history
clear
neofetch
man <command>
```

Portfolio navigation uses the custom `browser` command:

```text
browser /var/www/html/home.html
browser /var/www/html/about.html
browser /var/www/html/skills.html
browser /var/www/html/projects.html
browser /var/www/html/journey.html
browser /var/www/html/contact.html
browser /var/www/html/ai.html
browser /var/www/html/cv.html
```

Launch the AI assistant:

```text
launch ai
run ai
```

Download the CV:

```text
wget /var/www/html/public/assets/documents/mark-chito-anteja-cv.pdf
```

The CV page also has a dedicated **Download CV** button beneath the image preview.

## Configuration

Shared configuration, path constants, sessions, database initialization, and common helpers are handled in [app/bootstrap/app.php](app/bootstrap/app.php).

Editable portfolio values include:

- Name and role
- Biography
- Email
- Location
- Availability
- Education
- Qualification
- About quote

Project records contain:

- Category
- Title
- Description
- Technology list
- Local or external image URL
- Project URL
- GitHub URL
- Sort order
- Published state

## Security

Before deploying publicly:

- Rotate any credentials that may previously have been committed or shared.
- Set `GROQ_API_KEY` through server environment configuration.
- Change the default administrator credentials and remove unused demo account logic.
- Keep `.env`, `app/`, `resources/`, and `storage/` private; root `.htaccess` rules deny direct access.
- Use HTTPS and secure session cookies.
- Keep PHP, Apache, SQLite, and system packages updated.
- Back up the SQLite database before migrations or deployments.
- Review contact form logging and data-retention requirements.

The contact endpoint includes CSRF validation, honeypot protection, input limits, escaping, prepared SQLite statements, and database exception logging. Accepted messages are stored before a visitor confirmation email is attempted; a delivery failure is reported without exposing SMTP details or losing the saved message.

## Deployment

For the local MARKOS Deployment Builder workflow, use `http://localhost/markchitoanteja.com/deployment-builder`, generate a package through its AJAX interface, keep the resulting ZIP private, and verify the package contents before upload.

For a production Apache deployment:

1. Upload the project into the web server document root or a dedicated subdirectory.
2. Run `composer install --no-dev --optimize-autoloader` from the project root.
3. Confirm PHP, PDO SQLite, cURL, OpenSSL, and the required session/module configuration are enabled.
4. Set the Hostinger SMTP variables in the server environment or the ignored project-root `.env` file.
5. Set `GROQ_API_KEY` as a server environment variable if the hosted AI assistant should use Groq.
6. Give the web server write access to `storage/database/` and `storage/logs/`.
7. Enable HTTPS.
8. Confirm `.env`, `app/`, `resources/`, and `storage/` cannot be fetched directly.
9. Replace sample/default portfolio values.
10. Test:
   - Desktop and mobile viewport behavior
   - Page and terminal navigation
   - CV download
   - Contact submission
   - Hostinger SMTP confirmation delivery
   - AI response and fallback behavior
   - Database persistence

## Troubleshooting

### The site opens but the database is unavailable

- Confirm `pdo_sqlite` and `sqlite3` are enabled.
- Confirm PHP can write to `storage/database/`.
- Check Apache/PHP error logs.

### The AI returns fallback responses

Check:

- For local development, confirm Ollama is running and `gemma3:1b` appears in `ollama list`.
- `GROQ_API_KEY`
- PHP cURL availability
- Network access to the Groq endpoint
- The session rate limit
- API service status and account usage

### Images or assets do not load

- Confirm the project is hosted in the directory detected by `detectBaseUrl()`.
- Check case-sensitive asset filenames on Linux servers.
- Clear the browser cache.

### Mobile users see a restriction screen

MARKOS is intentionally limited to viewports of at least 992 px. Increase the browser window or open the site on a desktop/laptop.

### Contact submissions fail

- Refresh the page to obtain a valid CSRF token.
- Confirm PHP sessions are enabled.
- Confirm `storage/database/` is writable.
- Check that the POST endpoint is reachable.

## Customization

Common customization points:

| Content or behavior | Location |
|---|---|
| Page title, SEO, and preview image | [index.php](index.php) |
| Portfolio defaults and database | [app/bootstrap/app.php](app/bootstrap/app.php) |
| Device width threshold | [public/assets/js/loader.js](public/assets/js/loader.js) |
| Terminal commands | [public/assets/js/main.js](public/assets/js/main.js) |
| AI provider and limits | [app/config/ai.php](app/config/ai.php) |
| AI knowledge text | [resources/knowledge/reference.md](resources/knowledge/reference.md) |
| Portfolio styles | [public/assets/css/style.css](public/assets/css/style.css) |
| AI styles | [public/assets/css/modules/ai-chat.css](public/assets/css/modules/ai-chat.css) |
| Project image records | `projects` and `project_images` tables |

## License

This project is licensed under the [MIT License](LICENSE).
