# MARKOS Personal Portfolio

MARKOS is an interactive, terminal-inspired personal portfolio for **Mark Chito Anteja**, an IT professional and web developer. It combines a desktop-style Linux experience, AJAX-powered portfolio pages, a SQLite-backed content system, a contact form, and an AI assistant.

[![Live Website](https://img.shields.io/badge/Live-markchitoanteja.com-38bdf8?style=for-the-badge)](https://www.markchitoanteja.com/)
[![PHP](https://img.shields.io/badge/PHP-8.2+-777BB4?style=for-the-badge&logo=php&logoColor=white)](https://www.php.net/)
[![SQLite](https://img.shields.io/badge/SQLite-Database-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://sqlite.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6-F7DF1E?style=for-the-badge&logo=javascript&logoColor=111827)](https://developer.mozilla.org/docs/Web/JavaScript)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

## Preview

**Live website:** [https://www.markchitoanteja.com/](https://www.markchitoanteja.com/)

<p align="center">
  <img src="assets/img/markos-preview.jpg" alt="MARKOS portfolio preview" width="100%">
</p>

> The application deliberately displays a mobile notice on viewports below 992 px and is designed primarily for desktop and laptop displays.

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Project Gallery](#project-gallery)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Requirements](#requirements)
- [Installation](#installation)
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
5. Download the portfolio CV.
6. Browse project records populated from SQLite.
7. Send contact messages through a protected form.
8. Chat with MARKOS AI using Groq or a local knowledge-base fallback.

## Features

### Terminal Experience

- Animated system standby and initialization sequence
- Matrix-style background effects
- Interactive command prompt
- Command history and Tab-style suggestions
- Quick command shortcut panel
- Virtual filesystem-style navigation
- Loading states and standard-output views
- Desktop-width restriction with a dedicated unsupported-device screen

### Portfolio Pages

- **Home**: profile overview and primary calls to action
- **About**: biography, education, qualifications, and professional perspective
- **Skills**: categorized technical capabilities
- **Projects**: database-backed project archive and GitHub showcase
- **Journey**: education, entrepreneurship, and continuous-learning timeline
- **Contact**: contact directory and validated submission form
- **AI**: interactive personal assistant

### Dynamic Content

Portfolio settings, projects, skills, and journey entries are read from SQLite and can be initialized or migrated automatically when `config.php` is loaded.

### AI Assistant

The AI endpoint can use:

- Groq-hosted language models
- A curated local FAQ fallback
- Matching text from `data/reference.txt`

If no API key is configured, cURL is unavailable, the API is unreachable, or the configured rate limit is reached, the assistant returns a knowledge-base response instead of failing.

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
      <img src="assets/img/grade-monitoring-system.png" alt="Grade Monitoring System" width="100%">
      <br><strong>Grade Monitoring System</strong>
    </td>
    <td width="50%" align="center">
      <img src="assets/img/marklm.png" alt="MarkLM AI assistant" width="100%">
      <br><strong>MarkLM</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="assets/img/kuya-mark-wifi.png" alt="Kuya Mark Wi-Fi" width="100%">
      <br><strong>Kuya Mark Wi-Fi</strong>
    </td>
    <td width="50%" align="center">
      <img src="assets/img/barangay-household-monitoring-system.png" alt="Barangay Household Monitoring System" width="100%">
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
| AI Provider | Groq OpenAI-compatible chat completions API |
| Local AI | Ollama / local fallback content |
| Server | Apache or another PHP-capable web server |
| Recommended Environment | XAMPP on Windows |

## Architecture

```text
Browser
  |
  |  HTTP / AJAX
  v
index.php
  |
  +-- system/loader.js
  |     +-- Device detection
  |     +-- Boot experience
  |     +-- main application script loading
  |
  +-- assets/js/main.js
  |     +-- Terminal command interpreter
  |     +-- Page loading
  |     +-- Contact form handling
  |     +-- AI chat handling
  |
  +-- api/page.php
  |     +-- Portfolio page fragments
  |
  +-- api/contact-submit.php
  |     +-- Validation and SQLite message storage
  |
  +-- api/assistant.php
        +-- Groq API
        +-- Curated knowledge fallback

config.php
  +-- Dynamic base URL detection
  +-- Secure session configuration
  +-- PDO SQLite initialization
  +-- Table creation and migration
  +-- Default content seeding
```

## Project Structure

```text
markchitoanteja.com/
├── api/
│   ├── assistant.php       # Groq and local-fallback AI endpoint
│   ├── contact-submit.php  # Protected contact form handler
│   └── page.php            # AJAX page-fragment router
├── assets/
│   ├── audio/              # Boot and interaction audio
│   ├── css/                # Portfolio and AI assistant styles
│   ├── docs/               # Downloadable CV
│   ├── img/                # Portfolio and project previews
│   └── js/main.js          # Terminal, navigation, and forms
├── config/
│   └── ai.php              # AI provider configuration
├── data/
│   └── reference.txt       # AI knowledge reference
├── database/
│   ├── .htaccess           # Direct database access denial
│   └── portfolio.sqlite    # Application database
├── pages/
│   ├── _helpers.php
│   ├── about.php
│   ├── ai.php
│   ├── contact.php
│   ├── home.php
│   ├── journey.php
│   ├── projects.php
│   └── skills.php
├── system/
│   └── loader.js           # Device detection and boot loader
├── config.php              # Shared configuration and database setup
├── index.php               # HTML document entry point
└── root.php                # Desktop shell and mobile notice
```

## Requirements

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

1. Install XAMPP.
2. Enable Apache.
3. Enable **SQLite3** and **cURL** in `php.ini`.
4. Clone or copy this project into:

   ```text
   C:\xampp\htdocs\markchitoanteja.com
   ```

5. Ensure the Apache process can read and write the `database/` directory.
6. Start Apache from the XAMPP control panel.
7. Open:

   ```text
   http://localhost/markchitoanteja.com
   ```

The application calculates its base URL dynamically, so it can also operate under a domain or subdirectory.

### PHP Built-In Server

For local development:

```powershell
cd C:\xampp\htdocs\markchitoanteja.com
php -S localhost:8000
```

Then open `http://localhost:8000`.

## AI Assistant Setup

Set the Groq API key through the environment instead of storing a credential in source code.

PowerShell:

```powershell
$env:GROQ_API_KEY = "your-api-key"
php -S localhost:8000
```

Persistent Windows user environment variable:

```powershell
[Environment]::SetEnvironmentVariable(
  "GROQ_API_KEY",
  "your-api-key",
  "User"
)
```

Restart Apache or your terminal after setting the variable.

AI configuration is located in [config/ai.php](config/ai.php). It defines:

- Groq provider and model
- API endpoint
- Maximum output tokens
- Request timeout
- Knowledge-reference file
- Session rate limits

The default request policy allows 15 AI requests per 60-second session window. Reaching the limit uses the local fallback.

## Database

The SQLite database is stored at:

```text
database/portfolio.sqlite
```

The database configuration automatically creates these tables:

- `admins`
- `settings`
- `projects`
- `skills`
- `journey`
- `contact_messages`

On the first load, default settings and sample portfolio content are inserted. The database also includes migration logic for older project records.

For deployments, back up `database/portfolio.sqlite` regularly and restrict direct web access. The database directory includes `.htaccess` rules that deny direct access.

## Terminal Commands

Run `help` inside MARKOS to see the complete command list.

Useful commands include:

```text
ls -lah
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
```

Launch the AI assistant:

```text
launch ai
run ai
```

Download the CV:

```text
wget /var/www/html/assets/docs/Mark_Chito_Anteja_CV.pdf
```

## Configuration

Main configuration is handled in [config.php](config.php).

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
- Keep `database/` and `config/` outside public serving scope or rely on server-level denial rules.
- Use HTTPS and secure session cookies.
- Keep PHP, Apache, SQLite, and system packages updated.
- Back up the SQLite database before migrations or deployments.
- Review contact form logging and data-retention requirements.

The contact endpoint includes CSRF validation, honeypot protection, input limits, escaping, and database exception logging.

## Deployment

For a production Apache deployment:

1. Upload the project into the web server document root or a dedicated subdirectory.
2. Confirm PHP, PDO SQLite, cURL, and the required sessions/module configuration are enabled.
3. Set `GROQ_API_KEY` as a server environment variable.
4. Give the web server write access to `database/`.
5. Enable HTTPS.
6. Confirm `database/` and `config/` cannot be fetched directly.
7. Replace sample/default portfolio values.
8. Test:
   - Desktop and mobile viewport behavior
   - Page and terminal navigation
   - CV download
   - Contact submission
   - AI response and fallback behavior
   - Database persistence

## Troubleshooting

### The site opens but the database is unavailable

- Confirm `pdo_sqlite` and `sqlite3` are enabled.
- Confirm PHP can write to `database/`.
- Check Apache/PHP error logs.

### The AI returns fallback responses

Check:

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
- Confirm `database/` is writable.
- Check that the POST endpoint is reachable.

## Customization

Common customization points:

| Content or behavior | Location |
|---|---|
| Page title, SEO, and preview image | [index.php](index.php) |
| Portfolio defaults and database | [config.php](config.php) |
| Device width threshold | [system/loader.js](system/loader.js) |
| Terminal commands | [assets/js/main.js](assets/js/main.js) |
| AI provider and limits | [config/ai.php](config/ai.php) |
| AI knowledge text | [data/reference.txt](data/reference.txt) |
| Portfolio styles | [assets/css/style.css](assets/css/style.css) |
| AI styles | [assets/css/ai-assistant.css](assets/css/ai-assistant.css) |
| Project image records | `projects` table |

## License

This project is licensed under the [MIT License](LICENSE).
