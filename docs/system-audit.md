# MARKOS System Audit

Audit date: 2026-12-19

## Scope and architecture

The audit covered the PHP application, JavaScript and CSS modules, views, static media, environment templates, Apache access rules, Composer dependencies, SQLite schema metadata, asset delivery, and build/version behavior. The inventory contained 98 non-secret, non-runtime project files; `.git`, `vendor`, `node_modules`, runtime storage, and environment files were excluded from that count.

The application remains a PHP 8.1+ site with a shared bootstrap in `app/bootstrap/app.php`, a public entry point in `public/index.php`, AJAX endpoints in `public/api/`, PHP layouts and pages in `resources/views/`, and SQLite data in `storage/database/portfolio.sqlite`. Composer supplies PHPMailer 7.5.0. The browser loads modular JavaScript and CSS, audio, images, and CV documents; Bootstrap, Font Awesome, fonts, and some AI providers are external services.

The SQLite schema contains `admins`, `contact_messages`, `journey`, `project_images`, `projects`, `settings`, and `skills` (plus SQLite's internal sequence table). The build monitor does not write to the database.

## Findings and changes

- The existing semantic version was **2.1.0**, shown in the shell; no sequential build number or history existed. `app/config/build-manifest.json` centralizes the version, sequential build number, build identifier, timestamp, latest changes, and full history. Its initial baseline was build `1`.
- Previously, environment `APP_VERSION` and a long list of `filemtime()` values were combined into shared asset query strings. The app now uses per-file SHA-256 fingerprints for CSS and JavaScript. The CSS bundle fingerprint includes its entry point, bundle handler, and CSS modules; existing ETags and immutable caching remain in use.
- The developer-tools module contained duplicate keyboard-handler declarations. The redundant unsafe declarations were removed; malformed key events are ignored.
- A credential-like value was present in the tracked `.env.example` worktree change. The example now contains only a password placeholder. `.env` remains ignored by Git; no secret values are included in this report.
- Apache access rules deny the app, resources, storage, Git metadata, Composer vendor files, scripts, and VS Code configuration. The build-status endpoint is read-only and available only to loopback requests or authenticated administrators.
- The media reference scan found no confirmed unused files. Eight responsive WebP variants are resolved dynamically by the projects view from base image names; they are not dead assets. No files were removed.

## Build monitor

The Windows PowerShell watcher in `scripts/watch-build.ps1` uses filesystem events, content hashes, a 900 ms debounce, and periodic reconciliation. It groups save bursts, ignores unchanged content, serializes manifest updates with a per-project mutex, atomically replaces JSON, and keeps the previous manifest at `storage/build/backups/build-manifest.previous.json`. It synchronizes `.env`'s `APP_VERSION` to the full manifest build identifier. Only that value is read and hashed for change detection; other `.env` values and the full file contents are excluded from watcher state and logs.

Default exclusions are centralized in `scripts/build-monitor.config.json`: Git, Composer/vendor and Node/Python dependency folders, runtime cache/log/upload/build state, all environment values other than the `APP_VERSION` line, SQLite databases and journals, temporary files, and the generated manifest. PHP/configuration, frontend, styling, database migration, asset, documentation, and dependency changes receive distinct categories.

Start the monitor with the VS Code task **MARKOS: Start build monitor** or:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\watch-build.ps1
```

Stop it with **Ctrl+C** in the task terminal. The browser monitor is part of the existing debug panel, refreshes every 15 seconds while visible, and cannot increment a build. Build history remains private in the manifest and is returned only by the restricted status endpoint.

## Verification

- PHP lint passed for all 27 project PHP files; JavaScript syntax checks passed for all 9 JavaScript files.
- The watcher passed an isolated Windows test covering batched PHP/JavaScript/CSS changes, file categories, asset changes, unchanged-content suppression, exclusions, history, and clean stop status.
- Apache returned the home page and versioned stylesheet/script successfully. The stylesheet was bundled and served with immutable caching. Private application, storage, scripts, Git, and vendor paths returned 403; a non-local build-status host was rejected.
- Browser checks exercised initialization, the command palette, debug panel, build monitor rendering, and an event without a keyboard `key`. No browser page errors or same-origin failed responses were observed.
- Composer audit reported no security advisories. PHP workspace diagnostics are clean for the changed PHP entry points.

The deliberate mobile-width notice below 992 px is existing behavior. No dedicated CSS linter or project test suite is configured; CSS was checked through the live bundle and browser rendering. The VS Code Save and Save All shortcuts are detected through their filesystem writes, not by listening for keyboard shortcuts in the website.

## Final status

The initial build baseline is `MARKOS v2.1.0+BUILD.0001`. The watcher must be running to process live saves; if it is stopped, reconciliation detects source changes after it is started again. The manifest remains authoritative for application versioning; `.env`'s `APP_VERSION` is synchronized metadata.

The live watcher was verified against a real documentation save; the manifest and read-only status endpoint reported the resulting build and history entry.
