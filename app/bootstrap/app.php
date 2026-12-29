<?php
declare(strict_types=1);

date_default_timezone_set('Asia/Manila');

define('PROJECT_ROOT', dirname(__DIR__, 2));
define('APP_ROOT', dirname(__DIR__));
define('PUBLIC_PATH', PROJECT_ROOT . '/public');
define('STORAGE_PATH', PROJECT_ROOT . '/storage');
define('ASSETS_PATH', PUBLIC_PATH . '/assets');
define('PROJECT_IMAGE_PLACEHOLDER', 'assets/images/project-image-placeholder.svg');
require_once APP_ROOT . '/bootstrap/build.php';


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

function seedAssistantFallbackAnswers(PDO $pdo): void
{
  $pdo->exec("
    CREATE TABLE IF NOT EXISTS assistant_fallback_answers (
      answer_key TEXT PRIMARY KEY,
      keywords_json TEXT NOT NULL,
      answer TEXT NOT NULL,
      sort_order INTEGER NOT NULL
    )
  ");

  $configPath = APP_ROOT . '/config/assistant-fallback.php';
  if (!is_file($configPath) || !is_readable($configPath)) {
    throw new RuntimeException('Assistant fallback seed configuration is missing or unreadable.');
  }

  // Reseed only when the file changes, so admin panel edits are not undone on every request.
  $seedHash = (string) hash_file('sha256', $configPath);
  $stored = $pdo->query("SELECT value FROM settings WHERE key = 'assistant_seed_hash'")->fetchColumn();
  if ($stored === $seedHash && (int) $pdo->query('SELECT COUNT(*) FROM assistant_fallback_answers')->fetchColumn() > 0) {
    return;
  }
  $saveHash = $pdo->prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('assistant_seed_hash', ?)");

  $seed = require $configPath;
  if (!is_array($seed) || !$seed) {
    throw new RuntimeException('Assistant fallback seed configuration is invalid.');
  }

  $rows = [];
  foreach ($seed as $key => $item) {
    $sortOrder = count($rows);
    if (
      !is_string($key) ||
      !preg_match('/^[a-z0-9-]+$/', $key) ||
      !is_array($item) ||
      !isset($item['keywords'], $item['answer']) ||
      !is_array($item['keywords']) ||
      !$item['keywords'] ||
      !is_string($item['answer']) ||
      trim($item['answer']) === ''
    ) {
      throw new RuntimeException('Assistant fallback seed entry is invalid.');
    }

    foreach ($item['keywords'] as $keyword) {
      if (!is_string($keyword) || trim($keyword) === '') {
        throw new RuntimeException('Assistant fallback seed keyword is invalid.');
      }
    }

    $rows[$key] = [
      'keywords_json' => json_encode(
        $item['keywords'],
        JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR
      ),
      'answer' => $item['answer'],
      'sort_order' => count($rows)
    ];
  }

  $existing = [];
  foreach ($pdo->query("
    SELECT answer_key, keywords_json, answer, sort_order
    FROM assistant_fallback_answers
    ORDER BY sort_order ASC, answer_key ASC
  ") as $row) {
    $existing[$row['answer_key']] = [
      'keywords_json' => $row['keywords_json'],
      'answer' => $row['answer'],
      'sort_order' => (int) $row['sort_order']
    ];
  }

  $matchesSeed = count($existing) === count($rows);
  foreach ($rows as $key => $row) {
    if (
      !array_key_exists($key, $existing) ||
      $existing[$key]['keywords_json'] !== $row['keywords_json'] ||
      $existing[$key]['answer'] !== $row['answer'] ||
      $existing[$key]['sort_order'] !== $row['sort_order']
    ) {
      $matchesSeed = false;
      break;
    }
  }

  if ($matchesSeed) {
    $saveHash->execute([$seedHash]);
    return;
  }

  $pdo->beginTransaction();
  try {
    $pdo->exec('DELETE FROM assistant_fallback_answers');
    $insert = $pdo->prepare("
      INSERT INTO assistant_fallback_answers (
        answer_key,
        keywords_json,
        answer,
        sort_order
      ) VALUES (?, ?, ?, ?)
    ");

    foreach ($rows as $key => $row) {
      $insert->execute([
        $key,
        $row['keywords_json'],
        $row['answer'],
        $row['sort_order']
      ]);
    }

    $saveHash->execute([$seedHash]);
    $pdo->commit();
  } catch (Throwable $exception) {
    if ($pdo->inTransaction()) {
      $pdo->rollBack();
    }
    throw $exception;
  }
}

function saveAssistantConversation(
  PDO $pdo,
  string $question,
  string $answer,
  string $responseStatus,
  string $responseSource,
  ?string $provider = null,
  ?string $model = null,
  ?string $fallbackReason = null
): void {
  $statement = $pdo->prepare("
    INSERT INTO assistant_conversations (
      question,
      answer,
      response_status,
      response_source,
      provider,
      model,
      fallback_reason
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  ");

  $statement->execute([
    $question,
    $answer,
    $responseStatus,
    $responseSource,
    $provider,
    $model,
    $fallbackReason
  ]);
}

/**
 * Records one attempt for this visitor's IP and returns false once the limit is used up.
 * With $record = false it only checks.
 */
function markosRateLimitHit(PDO $pdo, string $bucket, int $max, int $window, bool $record = true): bool
{
  $pdo->exec('CREATE TABLE IF NOT EXISTS rate_limits (bucket TEXT NOT NULL, client TEXT NOT NULL, expires_at INTEGER NOT NULL)');
  $pdo->exec('CREATE INDEX IF NOT EXISTS idx_rate_limits ON rate_limits (bucket, client, expires_at)');
  $client = hash('sha256', (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
  $now = time();
  $pdo->prepare('DELETE FROM rate_limits WHERE expires_at <= ?')->execute([$now]);
  $count = $pdo->prepare('SELECT COUNT(*) FROM rate_limits WHERE bucket = ? AND client = ?');
  $count->execute([$bucket, $client]);
  if ((int) $count->fetchColumn() >= $max) {
    return false;
  }
  if ($record) {
    $pdo->prepare('INSERT INTO rate_limits (bucket, client, expires_at) VALUES (?, ?, ?)')
      ->execute([$bucket, $client, $now + $window]);
  }
  return true;
}

function addSqliteColumnIfMissing(
  PDO $pdo,
  string $table,
  string $column,
  string $definition
): void {
  if (
    !preg_match('/^[a-z_]+$/i', $table) ||
    !preg_match('/^[a-z_]+$/i', $column)
  ) {
    throw new InvalidArgumentException('Invalid SQLite schema identifier.');
  }

  $columns = $pdo->query('PRAGMA table_info(' . $table . ')')
    ->fetchAll(PDO::FETCH_ASSOC);

  if (!in_array($column, array_column($columns, 'name'), true)) {
    $pdo->exec(
      'ALTER TABLE ' . $table . ' ADD COLUMN ' . $column . ' ' . $definition
    );
  }
}

function seedPortfolioContent(PDO $pdo): void
{
  $versionStatement = $pdo->prepare(
    "SELECT value FROM settings WHERE key = 'portfolio_content_version'"
  );
  $versionStatement->execute();

  if ((int) $versionStatement->fetchColumn() >= 10) {
    return;
  }

  $pdo->beginTransaction();

  try {
    $settings = [
      'name' => 'Mark Chito Anteja',
      'role' => 'Full-Stack Web Developer | PHP & Python | Database Systems | AI Integration | IT & Network Solutions',
      'bio' => 'A practical, project-oriented developer with experience in database-driven applications, frontend and backend integration, and IT operations. Work covers employment, freelance, personal, business and AI projects.',
      'email' => '00anteja23@gmail.com',
      'phone' => '+63 951 181 6599',
      'landline' => '055-857-3959',
      'location' => 'Project 8, Dao, Oras, Eastern Samar, Philippines',
      'availability' => '',
      'education' => 'Bachelor of Science in Information Technology — Colegio de Montalban (2017–2021; graduated July 31, 2021)',
      'qualification' => '',
      'about_quote' => 'If you don’t find a way to make money while you sleep, you will work until you die.',
      'github_url' => 'https://github.com/markchitoanteja',
      'linkedin_url' => 'https://www.linkedin.com/in/markchitoanteja',
      'facebook_url' => 'https://www.facebook.com/markchito',
      'business_website' => 'https://kuyamarkwifi.com/'
    ];

    $legacySettings = [
      'role' => [
        'IT Professional / Web Developer / Technology Explorer',
        $settings['role']
      ],
      'bio' => [
        'I build practical digital tools, explore how systems work, and bring technology closer to everyday needs.',
        $settings['bio']
      ],
      'email' => ['hello@example.com', $settings['email']],
      'location' => ['Philippines', $settings['location']],
      'availability' => ['Open to ideas & collaboration', $settings['availability']],
      'education' => [
        'Bachelor of Science in Information Technology',
        $settings['education']
      ],
      'qualification' => [
        'Civil Service Exam Passer',
        $settings['qualification']
      ],
      'about_quote' => [
        'Stay curious. Keep experimenting. Make technology useful.',
        $settings['about_quote']
      ]
    ];

    $updateLegacySetting = $pdo->prepare(
      'UPDATE settings SET value = ? WHERE key = ? AND value = ?'
    );

    foreach ($legacySettings as $key => [$oldValue, $newValue]) {
      $updateLegacySetting->execute([$newValue, $key, $oldValue]);
    }
    $updateLegacySetting->execute([
      $settings['availability'],
      'availability',
      'Open to technical conversations and collaboration'
    ]);
    $updateLegacySetting->execute([
      $settings['qualification'],
      'qualification',
      'Civil Service Examination, Professional Level — recorded as passed; official details require verification'
    ]);

    $saveSetting = $pdo->prepare(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)'
    );

    foreach ($settings as $key => $value) {
      $saveSetting->execute([$key, $value]);
    }

    $projects = [
      [
        'markos',
        'MARKOS — Portfolio and AI Assistant',
        'PERSONAL PORTFOLIO / AI ASSISTANT',
        'A terminal-inspired personal portfolio website presenting Mark’s profile, skills, and projects. It includes terminal-style navigation, custom commands, dynamic/AJAX page loading, portfolio sections, and an integrated AI assistant.',
        'PHP, JavaScript, jQuery, HTML, CSS, Bootstrap, AJAX, SQLite',
        'assets/images/markos-preview.jpg',
        'https://markchitoanteja.com/',
        'https://github.com/markchitoanteja/markchitoanteja.com',
        0,
        1,
        'ACTIVE DEVELOPMENT',
        'Project creator / primary developer',
        'Terminal-style navigation|Custom commands|Dynamic/AJAX page loading|Portfolio sections|Integrated AI assistant',
        'MarkOS is actively developed, so its features may continue to change.'
      ],
      [
        'barangay-household-monitoring-system',
        'Barangay Cansangaya Household Information System (BCHIS)',
        'COMMUNITY / HOUSEHOLD INFORMATION SYSTEM',
        'A web-based household and resident information system for Barangay Cansangaya, Can-Avid, Eastern Samar, with resident records, dashboard statistics, search and filtering, login, and database storage.',
        'PHP, MySQL/MariaDB, JavaScript, jQuery, Bootstrap, AJAX, XAMPP, PDO, Apache',
        'assets/images/barangay-household-monitoring-system.png',
        '',
        'https://github.com/markchitoanteja/Barangay-Cansangaya-Household-Information-System',
        3,
        1,
        'COMMUNITY INFORMATION SYSTEM',
        'Freelance Software Developer',
        'Household record management|Resident information management|Barangay statistics dashboard|Record search and filtering|Login-protected access',
        'Mark worked on the project as a freelance software developer.'
      ],
      [
        'grade-monitoring-system',
        'Grade Monitoring System',
        'EDUCATION / GRADE MANAGEMENT SYSTEM',
        'A web-based grade management system for Can-Avid National High School. Teachers manage student lists, enter grades, and review class performance; students sign in to view grades and academic progress; administrators manage users, subjects, and system settings.',
        'PHP 7.4+, JavaScript, CSS, Hack (some components), MySQL-compatible database',
        'assets/images/grade-monitoring-system.png',
        '',
        'https://github.com/markchitoanteja/Grade-Monitoring-System-For-Can-Avid-National-High-School',
        4,
        1,
        'WEB-BASED GRADE MANAGEMENT SYSTEM',
        '',
        'Teacher dashboard|Student grade and progress portal|Student list management and grade entry|User, subject, and settings administration|Role-based authentication and access control|Grade distribution and trend analytics|Responsive interface',
        'Role-based workflows for teachers, students, and administrators, with grade analytics. The system requires PHP 7.4 or higher and a MySQL-compatible database.'
      ],
      [
        'kuya-mark-wifi',
        'Kuya Mark Wi-Fi',
        'BUSINESS WEBSITE / INTERNET & IT SERVICES',
        'The public website for Kuya Mark Wi-Fi, presenting internet and Piso Wi-Fi installation, network setup, technical support, service information, and customer contact options.',
        'HTML5, CSS3, JavaScript, Bootstrap, jQuery',
        'assets/images/kuya-mark-wifi.png',
        'https://kuyamarkwifi.com/',
        'https://github.com/markchitoanteja/markchitoanteja.github.io',
        5,
        1,
        'BUSINESS WEBSITE',
        '',
        'Business profile and service listings|Internet plans and installation information|Piso Wi-Fi and network services|Browser-based FAQ chatbot|Separate payment and invoice tools',
        'The GitHub repository contains the public site, a JavaScript FAQ chatbot, and separate local business tools. The FAQ chatbot uses a client-side knowledge object rather than an online AI service.'
      ],
      [
        'marklm',
        'MarkLM',
        'AI / CUSTOMER SUPPORT PROTOTYPE',
        'A local AI customer-support assistant developed for Kuya Mark Wi-Fi. It retrieves company FAQ information to help answer customer questions about plans, installation, services, and technical support, with a fallback when relevant information is unavailable.',
        'Python, Flask, PyTorch, Ollama, Qwen, sentence embeddings, semantic similarity, TF-IDF, retrieval-augmented generation',
        'assets/images/marklm.png',
        '',
        'https://github.com/markchitoanteja/MarkLM',
        1,
        1,
        'EXPERIMENTAL / EVOLVING',
        '',
        'Company-specific FAQ knowledge base|Semantic and lexical retrieval|Locally hosted Qwen through Ollama|Knowledge-grounded responses',
        'An experimental and evolving customer-support assistant. It is an application integration project, not a foundation model or a claim of a production-ready commercial AI product.'
      ],
      [
        'smart-study-app',
        'Smart Study App',
        'EDUCATION / AI-ASSISTED LEARNING',
        'A Flask-based educational application under development and experimentation. Its documented workflow lets students create profiles, upload PDF lessons or syllabi, extract text, generate AI-assisted examinations, submit answers, and receive explanations and feedback.',
        'Python, Flask, Bootstrap, jQuery, SQLite, Ollama, Qwen3, PyMuPDF',
        'assets/images/project-image-placeholder.svg',
        '',
        'https://github.com/markchitoanteja/Smart-Reviewer',
        2,
        0,
        'UNDER DEVELOPMENT / EXPERIMENTATION',
        '',
        'Student profiles|PDF lesson and syllabus uploads|Text extraction|AI-assisted examinations|Answer feedback and explanations',
        'Smart Study App and Smart Reviewer are separate educational projects. Smart Study App assessments are not scientifically validated IQ tests.'
      ],
    ];

    $findProjectBySlug = $pdo->prepare(
      'SELECT id FROM projects WHERE slug = ? LIMIT 1'
    );
    $findProjectByGithub = $pdo->prepare(
      'SELECT id FROM projects WHERE github_url = ? LIMIT 1'
    );
    $insertProject = $pdo->prepare("
      INSERT INTO projects (
        slug, title, category, description, technologies, image_url,
        project_url, github_url, sort_order, is_published, status,
        contribution, highlights, implementation
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");
    $updateProject = $pdo->prepare("
      UPDATE projects
      SET slug = ?, title = ?, category = ?, description = ?,
          technologies = ?, image_url = ?, project_url = ?, github_url = ?,
          sort_order = ?, is_published = ?, status = ?, contribution = ?,
          highlights = ?, implementation = ?
      WHERE id = ?
    ");

    foreach ($projects as $project) {
      $findProjectBySlug->execute([$project[0]]);
      $existingProjectId = $findProjectBySlug->fetchColumn();

      if ($existingProjectId === false && $project[7] !== '') {
        $findProjectByGithub->execute([$project[7]]);
        $existingProjectId = $findProjectByGithub->fetchColumn();
      }

      if ($existingProjectId === false) {
        $insertProject->execute($project);
        continue;
      }

      $updateProject->execute([...$project, (int) $existingProjectId]);
    }

    $skills = [
      [
        'Web Development',
        'Building web interfaces and database-driven applications through hands-on projects.',
        'PHP, HTML5, CSS3, JavaScript, jQuery, Bootstrap, AJAX, responsive interfaces, frontend/backend integration'
      ],
      [
        'Backend & Application Development',
        'Implementing application logic, APIs, and server-side workflows.',
        'PHP, Python, Flask, object-oriented programming, MVC-style organization, REST-style API integration, authentication and authorization concepts'
      ],
      [
        'Database Systems',
        'Working with relational data, SQL, persistence, and backup workflows.',
        'MySQL, MariaDB, SQLite, relational database design, SQL, PDO, prepared statements, backup/restore workflows'
      ],
      [
        'AI Application Experiments',
        'Exploring local language models, retrieval, and knowledge-grounded assistants.',
        'Ollama, Qwen, large language models, embeddings, semantic retrieval, TF-IDF, RAG, dataset preparation'
      ],
      [
        'Networking & IT',
        'Practical connectivity, router, equipment, and troubleshooting work.',
        'MikroTik, PPPoE, router configuration, network installation, fiber connectivity, network cabling, troubleshooting, computer/laptop support, printer setup, device/software configuration, backup and recovery assistance, technical consulting'
      ],
      [
        'Development Tools',
        'Tools and environments documented across development projects.',
        'Git, GitHub, XAMPP, Visual Studio Code, Python virtual environments, Ollama, Apache, MySQL, MariaDB'
      ]
    ];

    $legacySkillCategories = [
      'Software Engineering' => 'Backend & Application Development',
      'AI Exploration' => 'AI Application Experiments'
    ];
    $renameSkillCategory = $pdo->prepare(
      'UPDATE skills SET category = ? WHERE category = ?'
    );

    foreach ($legacySkillCategories as $oldCategory => $newCategory) {
      $renameSkillCategory->execute([$newCategory, $oldCategory]);
    }

    $skillLookup = $pdo->prepare(
      'SELECT id FROM skills WHERE category = ? LIMIT 1'
    );
    $insertSkill = $pdo->prepare("
      INSERT INTO skills (category, description, items, sort_order)
      VALUES (?, ?, ?, ?)
    ");
    $updateSkill = $pdo->prepare("
      UPDATE skills
      SET description = ?, items = ?, sort_order = ?
      WHERE id = ?
    ");

    foreach ($skills as $index => [$category, $description, $items]) {
      $skillLookup->execute([$category]);
      $skillId = $skillLookup->fetchColumn();

      if ($skillId === false) {
        $insertSkill->execute([$category, $description, $items, $index]);
      } else {
        $updateSkill->execute([$description, $items, $index, (int) $skillId]);
      }
    }

    $experience = [
      [
        'erovoutika',
        'ERovoutika Electronics Robotics Automation',
        'Full-Stack Developer',
        'Project-based development work',
        'Late 2021–2022',
        'Cavite, Philippines',
        'Worked on software development projects awarded to the organization, including web applications, robotics-related projects, websites, and student capstone projects. Responsibilities included developing frontend and backend components, implementing features to project requirements, testing, debugging, and troubleshooting.',
        'Full-time, project-based role focused on web development, robotics, automation, and capstone work.'
      ],
      [
        'freelance-development',
        'Independent Freelance Projects',
        'Freelance Software Developer',
        'Freelance and project-based development',
        '',
        '',
        'Developed websites, web applications, information-management systems, and educational software for students, academic groups, and individual clients.',
        'Freelance software work across websites, web applications, information systems, and educational software. Client identities and private project details require permission before publication.'
      ],
      [
        'kuya-mark-wifi',
        'Kuya Mark Wi-Fi',
        'Owner — IT and Network Services',
        'Business and IT operations',
        '',
        'Project 8, Dao, Oras, Eastern Samar, Philippines',
        'Business and IT operations include connectivity installation, Piso Wi-Fi deployment, router and network configuration, MikroTik and PPPoE administration, network troubleshooting, computer support, and customer service.',
        'Service feasibility, availability, pricing, and schedules depend on current coverage and must be confirmed before a customer commitment.'
      ]
    ];

    $experienceLookup = $pdo->prepare(
      'SELECT id FROM professional_experience WHERE record_key = ?'
    );
    $insertExperience = $pdo->prepare("
      INSERT INTO professional_experience (
        record_key, organization, role, engagement_type, period, location,
        description, verification_note, sort_order, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    ");
    $updateExperience = $pdo->prepare("
      UPDATE professional_experience
      SET organization = ?, role = ?, engagement_type = ?, period = ?,
          location = ?, description = ?, verification_note = ?, sort_order = ?,
          is_published = 1
      WHERE id = ?
    ");

    foreach ($experience as $index => $record) {
      $experienceLookup->execute([$record[0]]);
      $experienceId = $experienceLookup->fetchColumn();

      if ($experienceId === false) {
        $insertExperience->execute([...$record, $index]);
      } else {
        $updateExperience->execute([
          ...array_slice($record, 1),
          $index,
          (int) $experienceId
        ]);
      }
    }
    $educationRecords = [
      [
        'bsit-colegio-de-montalban',
        'Bachelor of Science in Information Technology (BSIT)',
        'Colegio de Montalban',
        '2017–2021',
        'Graduated in Rodriguez, Rizal, Philippines, on July 31, 2021.'
      ]
    ];
    $educationLookup = $pdo->prepare(
      'SELECT id FROM education WHERE record_key = ?'
    );
    $insertEducation = $pdo->prepare("
      INSERT INTO education (
        record_key, qualification, institution, attendance, description,
        sort_order, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, 1)
    ");
    $updateEducation = $pdo->prepare("
      UPDATE education
      SET qualification = ?, institution = ?, attendance = ?,
          description = ?, sort_order = ?, is_published = 1
      WHERE id = ?
    ");

    foreach ($educationRecords as $index => $record) {
      $educationLookup->execute([$record[0]]);
      $educationId = $educationLookup->fetchColumn();

      if ($educationId === false) {
        $insertEducation->execute([...$record, $index]);
      } else {
        $updateEducation->execute([
          ...array_slice($record, 1),
          $index,
          (int) $educationId
        ]);
      }
    }

    $credentials = [
      [
        'civil-service-professional',
        'Career Service Examination — Professional Level',
        'Civil Service Commission',
        'Pen and Paper Test (CSE-PPT) · 82.30% · Passed',
        'Exam taken at Eastern Samar National Comprehensive High School on August 3, 2023.'
      ],
      [
        'programmer-of-the-year',
        'Programmer of the Year',
        '',
        'Recognition for programming achievement and software development.',
        ''
      ],
      [
        'best-ojt-employee',
        'Best OJT Employee of the Year',
        '',
        'Recognition for outstanding performance during on-the-job training.',
        ''
      ],
      [
        'best-website-designer',
        'Best Website Designer',
        '',
        'Recognition for excellence in website design.',
        ''
      ],
      [
        'best-system-developer',
        'Best System Developer',
        '',
        'Recognition for excellence in system development.',
        ''
      ]
    ];
    $credentialLookup = $pdo->prepare(
      'SELECT id FROM credentials WHERE record_key = ?'
    );
    $insertCredential = $pdo->prepare("
      INSERT INTO credentials (
        record_key, title, issuer, details, verification_note,
        sort_order, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, 1)
    ");
    $updateCredential = $pdo->prepare("
      UPDATE credentials
      SET title = ?, issuer = ?, details = ?, verification_note = ?,
          sort_order = ?, is_published = 1
      WHERE id = ?
    ");

    foreach ($credentials as $index => $record) {
      $credentialLookup->execute([$record[0]]);
      $credentialId = $credentialLookup->fetchColumn();

      if ($credentialId === false) {
        $insertCredential->execute([...$record, $index]);
      } else {
        $updateCredential->execute([
          ...array_slice($record, 1),
          $index,
          (int) $credentialId
        ]);
      }
    }
    $saveVersion = $pdo->prepare(
      "INSERT OR REPLACE INTO settings (key, value) VALUES ('portfolio_content_version', '10')"
    );
    $saveVersion->execute();
    $pdo->commit();
  } catch (Throwable $exception) {
    if ($pdo->inTransaction()) {
      $pdo->rollBack();
    }
    throw $exception;
  }
}

function seedJourneyContent(PDO $pdo): void
{
  $versionStatement = $pdo->prepare(
    "SELECT value FROM settings WHERE key = 'journey_content_version'"
  );
  $versionStatement->execute();

  if ((int) $versionStatement->fetchColumn() >= 1) {
    return;
  }

  $experience = [
    [
      'erovoutika',
      'ERovoutika Electronics Robotics Automation',
      'Full-Stack Developer',
      'Project-based development work',
      'Late 2021–2022',
      'Cavite, Philippines',
      'Worked on software development projects awarded to the organization, including web applications, robotics-related projects, websites, and student capstone projects. Responsibilities included developing frontend and backend components, implementing features to project requirements, testing, debugging, and troubleshooting.',
      'Full-time, project-based role focused on web development, robotics, automation, and capstone work.'
    ],
    [
      'freelance-development',
      'Independent Freelance Projects',
      'Freelance Software Developer',
      'Freelance and project-based development',
      '',
      '',
      'Developed websites, web applications, information-management systems, and educational software for students, academic groups, and individual clients.',
      'Freelance software work across websites, web applications, information systems, and educational software. Client identities and private project details require permission before publication.'
    ],
    [
      'kuya-mark-wifi',
      'Kuya Mark Wi-Fi',
      'Owner — IT and Network Services',
      'Business and IT operations',
      '',
      'Project 8, Dao, Oras, Eastern Samar, Philippines',
      'Business and IT operations include connectivity installation, Piso Wi-Fi deployment, router and network configuration, MikroTik and PPPoE administration, network troubleshooting, computer support, and customer service.',
      'Service feasibility, availability, pricing, and schedules depend on current coverage and must be confirmed before a customer commitment.'
    ]
  ];

  $education = [
    [
      'bsit-colegio-de-montalban',
      'Bachelor of Science in Information Technology (BSIT)',
      'Colegio de Montalban',
      '2017–2021',
      'Graduated in Rodriguez, Rizal, Philippines, on July 31, 2021.'
    ]
  ];

  $credentials = [
    [
      'civil-service-professional',
      'Career Service Examination — Professional Level',
      'Civil Service Commission',
      'Pen and Paper Test (CSE-PPT) · 82.30% · Passed',
      'Exam taken at Eastern Samar National Comprehensive High School on August 3, 2023.'
    ],
    [
      'programmer-of-the-year',
      'Programmer of the Year',
      '',
      'Recognition for programming achievement and software development.',
      ''
    ],
    [
      'best-ojt-employee',
      'Best OJT Employee of the Year',
      '',
      'Recognition for outstanding performance during on-the-job training.',
      ''
    ],
    [
      'best-website-designer',
      'Best Website Designer',
      '',
      'Recognition for excellence in website design.',
      ''
    ],
    [
      'best-system-developer',
      'Best System Developer',
      '',
      'Recognition for excellence in system development.',
      ''
    ]
  ];

  $pdo->beginTransaction();

  try {
    $experienceLookup = $pdo->prepare(
      'SELECT id FROM professional_experience WHERE record_key = ?'
    );
    $insertExperience = $pdo->prepare("
      INSERT INTO professional_experience (
        record_key, organization, role, engagement_type, period, location,
        description, verification_note, sort_order, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    ");
    $updateExperience = $pdo->prepare("
      UPDATE professional_experience
      SET organization = ?, role = ?, engagement_type = ?, period = ?,
          location = ?, description = ?, verification_note = ?,
          sort_order = ?, is_published = 1
      WHERE id = ?
    ");

    foreach ($experience as $index => $record) {
      $experienceLookup->execute([$record[0]]);
      $experienceId = $experienceLookup->fetchColumn();

      if ($experienceId === false) {
        $insertExperience->execute([...$record, $index]);
      } else {
        $updateExperience->execute([
          ...array_slice($record, 1),
          $index,
          (int) $experienceId
        ]);
      }
    }

    $educationLookup = $pdo->prepare(
      'SELECT id FROM education WHERE record_key = ?'
    );
    $insertEducation = $pdo->prepare("
      INSERT INTO education (
        record_key, qualification, institution, attendance, description,
        sort_order, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, 1)
    ");
    $updateEducation = $pdo->prepare("
      UPDATE education
      SET qualification = ?, institution = ?, attendance = ?,
          description = ?, sort_order = ?, is_published = 1
      WHERE id = ?
    ");

    foreach ($education as $index => $record) {
      $educationLookup->execute([$record[0]]);
      $educationId = $educationLookup->fetchColumn();

      if ($educationId === false) {
        $insertEducation->execute([...$record, $index]);
      } else {
        $updateEducation->execute([
          ...array_slice($record, 1),
          $index,
          (int) $educationId
        ]);
      }
    }

    $credentialLookup = $pdo->prepare(
      'SELECT id FROM credentials WHERE record_key = ?'
    );
    $insertCredential = $pdo->prepare("
      INSERT INTO credentials (
        record_key, title, issuer, details, verification_note,
        sort_order, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, 1)
    ");
    $updateCredential = $pdo->prepare("
      UPDATE credentials
      SET title = ?, issuer = ?, details = ?, verification_note = ?,
          sort_order = ?, is_published = 1
      WHERE id = ?
    ");

    foreach ($credentials as $index => $record) {
      $credentialLookup->execute([$record[0]]);
      $credentialId = $credentialLookup->fetchColumn();

      if ($credentialId === false) {
        $insertCredential->execute([...$record, $index]);
      } else {
        $updateCredential->execute([
          ...array_slice($record, 1),
          $index,
          (int) $credentialId
        ]);
      }
    }

    $version = $pdo->prepare(
      "INSERT OR REPLACE INTO settings (key, value) VALUES ('journey_content_version', '1')"
    );
    $version->execute();
    $pdo->commit();
  } catch (Throwable $exception) {
    if ($pdo->inTransaction()) {
      $pdo->rollBack();
    }
    throw $exception;
  }
}

function seedJourneyDevelopmentAreas(PDO $pdo): void
{
  $versionStatement = $pdo->prepare(
    "SELECT value FROM settings WHERE key = 'journey_development_areas_version'"
  );
  $versionStatement->execute();

  if ((int) $versionStatement->fetchColumn() >= 2) {
    return;
  }

  $areas = [
    [
      '01',
      'Software Development',
      'Building web interfaces, database-driven applications, backend workflows, and practical software solutions using documented web and application technologies.',
      'fa-code',
      'PHP|Python|JavaScript|Flask|SQL'
    ],
    [
      '02',
      'IT Infrastructure & Support',
      'Hands-on work with internet connectivity, network installation, router configuration, MikroTik, fiber equipment, cabling, computer support, and troubleshooting.',
      'fa-network-wired',
      'Networking|MikroTik|PPPoE|Fiber|IT Support'
    ],
    [
      '03',
      'Artificial Intelligence',
      'Experimenting with local language models, Ollama and Qwen integrations, knowledge-grounded assistants, embeddings, TF-IDF retrieval, and AI-assisted learning applications.',
      'fa-brain',
      'Ollama|Qwen|Embeddings|TF-IDF|RAG'
    ],
    [
      '04',
      'Problem Solving',
      'Applying practical problem-solving through hands-on learning, systematic development, testing, troubleshooting, usable interfaces, and accuracy-focused iteration.',
      'fa-screwdriver-wrench',
      'Debugging|Testing|Usability|Continuous Learning'
    ]
  ];

  $pdo->beginTransaction();

  try {
    $lookup = $pdo->prepare(
      'SELECT id FROM journey WHERE title = ? ORDER BY id LIMIT 1'
    );
    $insert = $pdo->prepare("
      INSERT INTO journey (
        label, title, description, icon, tags, sort_order, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, 1)
    ");
    $update = $pdo->prepare("
      UPDATE journey
      SET label = ?, description = ?, icon = ?, tags = ?,
          sort_order = ?, is_published = 1
      WHERE id = ?
    ");

    foreach ($areas as $index => [$label, $title, $description, $icon, $tags]) {
      $lookup->execute([$title]);
      $areaId = $lookup->fetchColumn();

      if ($areaId === false) {
        $insert->execute([
          $label,
          $title,
          $description,
          $icon,
          $tags,
          $index
        ]);
      } else {
        $update->execute([
          $label,
          $description,
          $icon,
          $tags,
          $index,
          (int) $areaId
        ]);
      }
    }

    $version = $pdo->prepare(
      "INSERT OR REPLACE INTO settings (key, value) VALUES ('journey_development_areas_version', '2')"
    );
    $version->execute();
    $pdo->commit();
  } catch (Throwable $exception) {
    if ($pdo->inTransaction()) {
      $pdo->rollBack();
    }
    throw $exception;
  }
}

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
  $pdo->exec("
    CREATE TABLE IF NOT EXISTS assistant_conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      response_status TEXT NOT NULL,
      response_source TEXT NOT NULL,
      provider TEXT DEFAULT NULL,
      model TEXT DEFAULT NULL,
      fallback_reason TEXT DEFAULT NULL,
      category TEXT DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  ");
  $pdo->exec("
    CREATE INDEX IF NOT EXISTS idx_assistant_conversations_created_at
    ON assistant_conversations (created_at)
  ");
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

  // Needs the settings table, which stores the seed file's fingerprint.
  seedAssistantFallbackAnswers($pdo);

  $pdo->exec("
        CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            slug TEXT NOT NULL DEFAULT '',
            title TEXT NOT NULL,
            category TEXT NOT NULL DEFAULT 'PROJECT',
            description TEXT NOT NULL,
            technologies TEXT NOT NULL DEFAULT '',
            image_url TEXT DEFAULT '',
            project_url TEXT DEFAULT '',
            github_url TEXT DEFAULT '',
            sort_order INTEGER DEFAULT 0,
            is_published INTEGER DEFAULT 1,
            status TEXT NOT NULL DEFAULT 'PORTFOLIO ENTRY',
            contribution TEXT NOT NULL DEFAULT '',
            highlights TEXT NOT NULL DEFAULT '',
            implementation TEXT NOT NULL DEFAULT ''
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

  addSqliteColumnIfMissing($pdo, 'journey', 'icon', "TEXT NOT NULL DEFAULT ''");
  addSqliteColumnIfMissing($pdo, 'journey', 'tags', "TEXT NOT NULL DEFAULT ''");
  addSqliteColumnIfMissing($pdo, 'journey', 'is_published', 'INTEGER NOT NULL DEFAULT 1');
  $pdo->exec("
    CREATE INDEX IF NOT EXISTS idx_journey_published_order
    ON journey (is_published, sort_order, id)
  ");

  addSqliteColumnIfMissing($pdo, 'projects', 'slug', "TEXT NOT NULL DEFAULT ''");
  addSqliteColumnIfMissing($pdo, 'projects', 'status', "TEXT NOT NULL DEFAULT 'PORTFOLIO ENTRY'");
  addSqliteColumnIfMissing($pdo, 'projects', 'contribution', "TEXT NOT NULL DEFAULT ''");
  addSqliteColumnIfMissing($pdo, 'projects', 'highlights', "TEXT NOT NULL DEFAULT ''");
  addSqliteColumnIfMissing($pdo, 'projects', 'implementation', "TEXT NOT NULL DEFAULT ''");
  $pdo->exec("
    CREATE UNIQUE INDEX IF NOT EXISTS idx_projects_slug
    ON projects (slug)
    WHERE slug <> ''
  ");

  $pdo->exec("
    CREATE TABLE IF NOT EXISTS professional_experience (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      record_key TEXT NOT NULL UNIQUE,
      organization TEXT NOT NULL,
      role TEXT NOT NULL,
      engagement_type TEXT NOT NULL DEFAULT '',
      period TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL,
      verification_note TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1
    )
  ");

  $pdo->exec("
    CREATE TABLE IF NOT EXISTS education (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      record_key TEXT NOT NULL UNIQUE,
      qualification TEXT NOT NULL,
      institution TEXT NOT NULL,
      attendance TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1
    )
  ");

  $pdo->exec("
    CREATE TABLE IF NOT EXISTS credentials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      record_key TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      issuer TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT '',
      verification_note TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1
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
  // 6. PORTFOLIO CONTENT AND DATABASE MIGRATIONS
  // =====================================================

  seedPortfolioContent($pdo);
  seedJourneyContent($pdo);
  seedJourneyDevelopmentAreas($pdo);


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

  $pdo->exec("
    CREATE TABLE IF NOT EXISTS visitor_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      visitor_id TEXT NOT NULL,
      event_type TEXT NOT NULL CHECK (
        event_type IN (
          'page_view',
          'navigation',
          'project_link',
          'download',
          'contact_open',
          'contact_submit'
        )
      ),
      page TEXT NOT NULL,
      target TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  ");
  $pdo->exec("
    CREATE INDEX IF NOT EXISTS idx_visitor_events_created_at
    ON visitor_events (created_at)
  ");
  $pdo->exec("
    CREATE INDEX IF NOT EXISTS idx_visitor_events_visitor_id
    ON visitor_events (visitor_id)
  ");
  $visitorEventColumns = [
    'ip_address' => 'TEXT DEFAULT NULL',
    'device_type' => 'TEXT DEFAULT NULL',
    'browser' => 'TEXT DEFAULT NULL',
    'operating_system' => 'TEXT DEFAULT NULL',
    'timezone' => 'TEXT DEFAULT NULL',
    'language' => 'TEXT DEFAULT NULL'
  ];
  foreach ($visitorEventColumns as $column => $definition) {
    addSqliteColumnIfMissing($pdo, 'visitor_events', $column, $definition);
  }
  $expiredVisitorEvents = $pdo->query(
    "SELECT 1 FROM visitor_events WHERE " .
    "datetime(created_at) < datetime('now', '-30 days') LIMIT 1"
  )->fetchColumn();
  if ($expiredVisitorEvents !== false) {
    $pdo->exec(
      "DELETE FROM visitor_events WHERE " .
      "datetime(created_at) < datetime('now', '-30 days')"
    );
  }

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
    'Barangay Cansangaya Household Information System (BCHIS)'
  ]);

  migrateProjectImages($pdo);

  return $pdo;
}

function projectImageReferenceExists(string $imagePath): bool
{
  $imagePath = trim($imagePath);

  if (filter_var($imagePath, FILTER_VALIDATE_URL) !== false) {
    $scheme = strtolower((string) parse_url($imagePath, PHP_URL_SCHEME));

    return in_array($scheme, ['http', 'https'], true);
  }

  if (!preg_match(
    '#\Aassets/(?:img|images)/[a-zA-Z0-9._-]+\.(?:png|jpe?g|webp|gif|svg)\z#i',
    $imagePath
  )) {
    return false;
  }

  $imagePath = preg_replace('#\Aassets/img/#i', 'assets/images/', $imagePath);
  $filePath = PUBLIC_PATH . DIRECTORY_SEPARATOR
    . str_replace('/', DIRECTORY_SEPARATOR, $imagePath);

  return is_file($filePath);
}

function migrateProjectImages(PDO $pdo): void
{
  $ownsTransaction = !$pdo->inTransaction();

  if ($ownsTransaction) {
    $pdo->beginTransaction();
  }

  try {
    $pdo->exec("
      CREATE TABLE IF NOT EXISTS project_images (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        image_path TEXT NOT NULL,
        is_main INTEGER NOT NULL DEFAULT 0 CHECK (is_main IN (0, 1)),
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      )
    ");

    $pdo->exec("
      CREATE INDEX IF NOT EXISTS idx_project_images_gallery
      ON project_images (project_id, sort_order, id)
    ");

    $projects = $pdo->query(
      'SELECT id, image_url FROM projects ORDER BY id'
    )->fetchAll(PDO::FETCH_ASSOC);
    $imagesStatement = $pdo->prepare("
      SELECT id, image_path, is_main
      FROM project_images
      WHERE project_id = ?
      ORDER BY sort_order, id
    ");
    $resetMainStatement = $pdo->prepare(
      'UPDATE project_images SET is_main = 0 WHERE project_id = ?'
    );
    $setMainStatement = $pdo->prepare(
      'UPDATE project_images SET is_main = 1 WHERE id = ?'
    );
    $insertStatement = $pdo->prepare("
      INSERT INTO project_images (project_id, image_path, is_main, sort_order)
      VALUES (?, ?, ?, ?)
    ");

    foreach ($projects as $project) {
      $projectId = (int) $project['id'];
      $imagesStatement->execute([$projectId]);
      $images = $imagesStatement->fetchAll(PDO::FETCH_ASSOC);

      if (!$images) {
        $legacyPath = trim((string) ($project['image_url'] ?? ''));
        $imagePath = projectImageReferenceExists($legacyPath)
          ? $legacyPath
          : PROJECT_IMAGE_PLACEHOLDER;

        $insertStatement->execute([$projectId, $imagePath, 1, 0]);
        continue;
      }

      $validImages = array_values(array_filter(
        $images,
        static function (array $image): bool {
          return projectImageReferenceExists((string) $image['image_path']);
        }
      ));

      $mainImage = null;

      foreach ($validImages as $image) {
        if ((int) $image['is_main'] === 1) {
          $mainImage = $image;
          break;
        }
      }

      if ($mainImage === null && $validImages) {
        $mainImage = $validImages[0];
      }

      if ($mainImage === null) {
        $resetMainStatement->execute([$projectId]);
        $insertStatement->execute([
          $projectId,
          PROJECT_IMAGE_PLACEHOLDER,
          1,
          0
        ]);
        continue;
      }

      $mainCount = count(array_filter(
        $images,
        static function (array $image): bool {
          return (int) $image['is_main'] === 1;
        }
      ));

      if ($mainCount !== 1 || (int) $mainImage['is_main'] !== 1) {
        $resetMainStatement->execute([$projectId]);
        $setMainStatement->execute([(int) $mainImage['id']]);
      }
    }

    $pdo->exec("
      CREATE UNIQUE INDEX IF NOT EXISTS idx_project_images_single_main
      ON project_images (project_id)
      WHERE is_main = 1
    ");

    if ($ownsTransaction) {
      $pdo->commit();
    }
  } catch (Throwable $exception) {
    if ($ownsTransaction && $pdo->inTransaction()) {
      $pdo->rollBack();
    }

    throw $exception;
  }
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
