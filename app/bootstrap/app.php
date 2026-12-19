<?php
declare(strict_types=1);

define('PROJECT_ROOT', dirname(__DIR__, 2));
define('APP_ROOT', dirname(__DIR__));
define('PUBLIC_PATH', PROJECT_ROOT . '/public');
define('STORAGE_PATH', PROJECT_ROOT . '/storage');
define('ASSETS_PATH', PUBLIC_PATH . '/assets');

function loadAppVersion(): string
{
  $environmentFile = PROJECT_ROOT . '/.env';

  if (!is_file($environmentFile) || !is_readable($environmentFile)) {
    error_log('Application version file is unavailable; using an unversioned asset URL.');
    return '';
  }

  $environment = parse_ini_file($environmentFile, false, INI_SCANNER_RAW);

  if ($environment === false) {
    throw new RuntimeException('Unable to parse the application environment file.');
  }

  $version = trim((string) ($environment['APP_VERSION'] ?? ''));

  if ($version === '') {
    error_log('APP_VERSION is missing from the environment file; using an unversioned asset URL.');
    return '';
  }

  if (!preg_match('/^[A-Za-z0-9._-]+$/', $version)) {
    throw new RuntimeException('APP_VERSION contains unsupported characters.');
  }

  return $version;
}

define('APP_VERSION', loadAppVersion());


// =========================================================
// 0. DYNAMIC APPLICATION BASE URL
// =========================================================

function detectBaseUrl(): string
{
  // Detect HTTP or HTTPS.
  $https = (
    !empty($_SERVER['HTTPS']) &&
    strtolower((string) $_SERVER['HTTPS']) !== 'off'
  );

  $scheme = $https ? 'https' : 'http';

  // Detect hostname, IP address, and optional port.
  $host = $_SERVER['HTTP_HOST'] ?? 'localhost';

  // Validate host to prevent header injection.
  if (!preg_match('/^[a-zA-Z0-9.\-:\[\]]+$/', $host)) {
    $host = 'localhost';
  }

  // Detect application directory relative to document root.
  $documentRoot = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
  $applicationRoot = realpath(PROJECT_ROOT);

  $basePath = '';

  if ($documentRoot && $applicationRoot) {

    $documentRoot = rtrim(
      str_replace('\\', '/', $documentRoot),
      '/'
    );

    $applicationRoot = str_replace(
      '\\',
      '/',
      $applicationRoot
    );

    if (
      $applicationRoot === $documentRoot ||
      str_starts_with(
        $applicationRoot,
        $documentRoot . '/'
      )
    ) {
      $basePath = substr(
        $applicationRoot,
        strlen($documentRoot)
      );
    }
  }

  $basePath = '/' . trim($basePath, '/');

  if ($basePath === '/') {
    $basePath = '';
  }

  return $scheme . '://' . $host . $basePath;
}

define('BASE_URL', detectBaseUrl());

define('BASE_PATH', parse_url(BASE_URL, PHP_URL_PATH) ?: '');
define('ASSETS_URL', rtrim(BASE_URL, '/') . '/assets/');

// =========================================================
// 1. SESSION CONFIGURATION
// =========================================================

if (session_status() !== PHP_SESSION_ACTIVE) {

  ini_set('session.use_strict_mode', '1');
  ini_set('session.use_only_cookies', '1');
  ini_set('session.gc_maxlifetime', (string) (60 * 60 * 24 * 7));

  session_set_cookie_params([
    'lifetime' => 60 * 60 * 24 * 7,
    'path' => '/',
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'httponly' => true,
    'samesite' => 'Lax'
  ]);

  session_start();
}


// =========================================================
// 2. DATABASE CONFIGURATION
// =========================================================

define('DB_PATH', STORAGE_PATH . '/database/portfolio.sqlite');


function db(): PDO
{
  static $pdo = null;

  if ($pdo instanceof PDO) {
    return $pdo;
  }

  $dir = dirname(DB_PATH);

  if (!is_dir($dir)) {
    mkdir($dir, 0775, true);
  }

  $pdo = new PDO(
    'sqlite:' . DB_PATH,
    null,
    null,
    [
      PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
    ]
  );

  $pdo->exec('PRAGMA foreign_keys = ON');

  // =====================================================
  // 3. CREATE DATABASE TABLES
  // =====================================================

  $pdo->exec("
        CREATE TABLE IF NOT EXISTS admins (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    ");

  $pdo->exec("
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        )
    ");

  $pdo->exec("
        CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            category TEXT NOT NULL DEFAULT 'PROJECT',
            description TEXT NOT NULL,
            technologies TEXT NOT NULL DEFAULT '',
            image_url TEXT DEFAULT '',
            project_url TEXT DEFAULT '',
            github_url TEXT DEFAULT '',
            sort_order INTEGER DEFAULT 0,
            is_published INTEGER DEFAULT 1
        )
    ");

  $pdo->exec("
        CREATE TABLE IF NOT EXISTS skills (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            category TEXT NOT NULL,
            description TEXT DEFAULT '',
            items TEXT NOT NULL DEFAULT '',
            sort_order INTEGER DEFAULT 0
        )
    ");

  $pdo->exec("
        CREATE TABLE IF NOT EXISTS journey (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            label TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            sort_order INTEGER DEFAULT 0
        )
    ");


  // =====================================================
  // 4. DATABASE MIGRATION
  // Add github_url to existing projects tables
  // =====================================================

  $columns = $pdo->query("PRAGMA table_info(projects)")
    ->fetchAll(PDO::FETCH_ASSOC);

  $columnNames = array_column($columns, 'name');

  if (!in_array('github_url', $columnNames, true)) {
    $pdo->exec("
            ALTER TABLE projects
            ADD COLUMN github_url TEXT DEFAULT ''
        ");
  }


  // =====================================================
  // 5. DEFAULT ADMIN ACCOUNT
  // =====================================================

  $count = (int) $pdo->query(
    'SELECT COUNT(*) FROM admins'
  )->fetchColumn();

  if (!$count) {

    $s = $pdo->prepare("
            INSERT INTO admins (username, password_hash)
            VALUES (?, ?)
        ");

    $s->execute([
      'admin',
      password_hash('ChangeMe123!', PASSWORD_DEFAULT)
    ]);
  }


  // =====================================================
  // 6. DEFAULT PORTFOLIO CONTENT
  // =====================================================

  if (
    !(int) $pdo->query(
      'SELECT COUNT(*) FROM settings'
    )->fetchColumn()
  ) {

    // ---------------------------------------------
    // DEFAULT SETTINGS
    // ---------------------------------------------

    $defaults = [

      'name' => 'Mark Chito Anteja',

      'role' => 'IT Professional / Web Developer / Technology Explorer',

      'bio' => 'I build practical digital tools, explore how systems work, and bring technology closer to everyday needs.',

      'email' => 'hello@example.com',

      'location' => 'Philippines',

      'availability' => 'Open to ideas & collaboration',

      'education' => 'Bachelor of Science in Information Technology',

      'qualification' => 'Civil Service Exam Passer',

      'about_quote' => 'Stay curious. Keep experimenting. Make technology useful.'

    ];

    $s = $pdo->prepare("
            INSERT OR IGNORE INTO settings (key, value)
            VALUES (?, ?)
        ");

    foreach ($defaults as $key => $value) {
      $s->execute([$key, $value]);
    }


    // ---------------------------------------------
    // DEFAULT PROJECTS
    // ---------------------------------------------

    $projects = [

      [
        'EDUCATION · SCHOOL MANAGEMENT',
        'Grade Monitoring System',
        'A grade management platform developed for Can-Avid National High School, designed to organize and monitor students’ academic grade records.',
        'PHP, MySQL, JavaScript, Bootstrap',
        'assets/images/grade-monitoring-system.png',
        'https://github.com/markchitoanteja/Grade-Monitoring-System-For-Can-Avid-National-High-School',
        0
      ],

      [
        'AI · CUSTOMER SUPPORT',
        'MarkLM',
        'A focused AI assistant concept designed to answer customer questions using Kuya Mark Wi-Fi service information.',
        'Python, Ollama, Local AI, Knowledge Base',
        'assets/images/marklm.png',
        'https://github.com/markchitoanteja/MarkLM',
        1
      ],

      [
        'BUSINESS · NETWORKING',
        'Kuya Mark Wi-Fi',
        'A Wi-Fi and IT services business providing connectivity, networking, device support, and practical technology services.',
        'Internet Services, MikroTik, IT Support, Networking',
        'assets/images/kuya-mark-wifi.png',
        'https://github.com/markchitoanteja/markchitoanteja.github.io',
        2
      ],

      [
        'WEB · INFORMATION SYSTEM',
        'Barangay Information System',
        'A PHP-based household information management system designed to help barangay officials organize household records, manage resident information, and streamline administrative workflows.',
        'PHP, MySQL, JavaScript, Bootstrap',
        'assets/images/barangay-household-monitoring-system.png',
        'https://github.com/markchitoanteja/Barangay-Cansangaya-Household-Information-System',
        3
      ]

    ];

    $s = $pdo->prepare("
    INSERT INTO projects (
        category,
        title,
        description,
        technologies,
        image_url,
        github_url,
        sort_order
    )
    VALUES (?, ?, ?, ?, ?, ?, ?)
");

    foreach ($projects as $project) {
      $s->execute($project);
    }


    // ---------------------------------------------
    // DEFAULT SKILLS
    // ---------------------------------------------

    $skills = [

      [
        'Web Development',
        'Responsive interfaces and practical web applications.',
        'HTML, CSS, JavaScript, Bootstrap, jQuery, PHP'
      ],

      [
        'Software Engineering',
        'Application logic, workflows, and data-driven systems.',
        'Python, Flask, SQLite, MySQL, REST APIs'
      ],

      [
        'Networking & IT',
        'Connecting people and devices through dependable IT solutions.',
        'MikroTik, Networking, Router Setup, Troubleshooting'
      ],

      [
        'AI Exploration',
        'Experimenting with local models and AI-assisted applications.',
        'Ollama, LLMs, Prompt Design, Python'
      ]

    ];

    $s = $pdo->prepare("
            INSERT INTO skills (
                category,
                description,
                items,
                sort_order
            )
            VALUES (?, ?, ?, ?)
        ");

    foreach ($skills as $i => $skill) {
      $s->execute([
        ...$skill,
        $i
      ]);
    }


    // ---------------------------------------------
    // DEFAULT JOURNEY
    // ---------------------------------------------

    $journey = [

      [
        '01 · EDUCATION',
        'Bachelor of Science in Information Technology',
        'Built a foundation in information technology, computing, and software-related disciplines.'
      ],

      [
        '02 · ENTREPRENEURSHIP',
        'Kuya Mark Wi-Fi',
        'Applying technical knowledge to connectivity services, IT support, and day-to-day business operations.'
      ],

      [
        '03 · CONTINUOUS LEARNING',
        'Building, testing, improving',
        'Exploring web applications, local AI, automation, and software ideas through hands-on projects.'
      ]

    ];

    $s = $pdo->prepare("
            INSERT INTO journey (
                label,
                title,
                description,
                sort_order
            )
            VALUES (?, ?, ?, ?)
        ");

    foreach ($journey as $i => $item) {
      $s->execute([
        ...$item,
        $i
      ]);
    }
  }


  // =====================================================
// CONTACT MESSAGES
// =====================================================

  $pdo->exec("
    CREATE TABLE IF NOT EXISTS contact_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'unread',
        ip_address TEXT DEFAULT NULL,
        user_agent TEXT DEFAULT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
");

  // =====================================================
  // 7. UPDATE EXISTING BCHIS PROJECT
  // =====================================================

  // This also handles databases that were already populated
  // before the github_url column was introduced.

  $s = $pdo->prepare("
        UPDATE projects
        SET github_url = ?
        WHERE title = ?
          AND (
              github_url IS NULL
              OR github_url = ''
          )
    ");

  $s->execute([
    'https://github.com/markchitoanteja/Barangay-Cansangaya-Household-Information-System',
    'Barangay Information System'
  ]);


  return $pdo;
}


// =========================================================
// 8. HTML OUTPUT ESCAPING
// =========================================================

function e($v): string
{
  return htmlspecialchars(
    (string) $v,
    ENT_QUOTES,
    'UTF-8'
  );
}


// =========================================================
// 9. PORTFOLIO SETTINGS HELPER
// =========================================================

function setting(string $key, string $fallback = ''): string
{
  $s = db()->prepare("
        SELECT value
        FROM settings
        WHERE key = ?
    ");

  $s->execute([$key]);

  $v = $s->fetchColumn();

  return $v === false
    ? $fallback
    : (string) $v;
}


// =========================================================
// 10. ADMIN AUTHENTICATION
// =========================================================

function require_admin(): void
{
  if (empty($_SESSION['admin_id'])) {

    header('Location: login.php');

    exit;
  }
}
