<?php
declare(strict_types=1);

const MARKOS_ROOT = __DIR__ . '/../';
if (!defined('PROJECT_ROOT')) {
    define('PROJECT_ROOT', rtrim(MARKOS_ROOT, '/\\'));
}
if (!defined('APP_ROOT')) {
    define('APP_ROOT', PROJECT_ROOT . '/app');
}
require_once __DIR__ . '/integration-tests.php';

function markosBuilderParseEnv(string $path): array
{
    if (!is_file($path) || !is_readable($path)) {
        throw new RuntimeException('.env file is missing or unreadable.');
    }
    $text = file_get_contents($path);
    if ($text === false) {
        throw new RuntimeException('Unable to read .env.');
    }
    $text = preg_replace('/^\xEF\xBB\xBF/', '', $text) ?? $text;
    $lines = preg_split('/\r\n|\n|\r/', $text);
    if ($lines === false) {
        throw new RuntimeException('Unable to split .env.');
    }

    $result = [];
    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || str_starts_with($trimmed, '#')) {
            continue;
        }
        $equals = strpos($line, '=');
        if ($equals === false) {
            throw new RuntimeException('Invalid .env entry.');
        }
        $key = trim(substr($line, 0, $equals));
        if (!preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/', $key)) {
            throw new RuntimeException('Invalid .env variable name.');
        }
        if (array_key_exists($key, $result)) {
            throw new RuntimeException('Duplicate .env variable: ' . $key);
        }

        $value = trim(substr($line, $equals + 1));
        if ($value !== '' && ($value[0] === '"' || $value[0] === "'")) {
            $quote = $value[0];
            $end = null;
            $escaped = false;
            for ($i = 1; $i < strlen($value); $i++) {
                if ($quote === '"' && $value[$i] === '\\' && !$escaped) {
                    $escaped = true;
                    continue;
                }
                if ($value[$i] === $quote && !$escaped) {
                    $end = $i;
                    break;
                }
                $escaped = false;
            }
            if ($end === null) {
                throw new RuntimeException('Unterminated quoted .env value: ' . $key);
            }
            $value = substr($value, 1, $end - 1);
            if ($quote === '"') {
                $value = preg_replace('/\\\\(["\\\\])/', '$1', $value) ?? $value;
            }
        } elseif (preg_match('/^(.*?)(?:\s+#.*)$/', $value, $matches)) {
            $value = rtrim($matches[1]);
        }
        $result[$key] = $value;
    }
    return $result;
}

function markosBuilderWriteProduction(array $values): string
{
    $path = MARKOS_ROOT . 'app/config/production.php';
    $lines = ["<?php", "declare(strict_types=1);", "", "return ["];
    ksort($values, SORT_STRING);
    foreach ($values as $key => $value) {
        $lines[] = '    ' . var_export($key, true) . ' => ' . var_export((string) $value, true) . ',';
    }
    $lines[] = "];";
    $lines[] = "";
    $contents = implode("\n", $lines);
    if (file_put_contents($path, $contents, LOCK_EX) === false) {
        throw new RuntimeException('Unable to generate production configuration.');
    }

    $production = require $path;
    markosBuilderAssertProductionMatchesEnv($values, $production);

    return $path;
}

function markosBuilderAssertProductionMatchesEnv(array $env, $production): void
{
    $missing = [];

    if (!is_array($production)) {
        throw new RuntimeException('Generated production configuration is invalid.');
    }

    foreach ($env as $key => $value) {
        if (
            !array_key_exists($key, $production) ||
            !is_string($production[$key]) ||
            $production[$key] !== (string) $value
        ) {
            $missing[] = (string) $key;
        }
    }

    if ($missing) {
        throw new RuntimeException(
            'Generated production configuration does not match .env for: '
            . implode(', ', $missing)
            . '.'
        );
    }
}

function markosBuilderRun(): array
{
    $knowledgeReferencePath = 'resources/knowledge/reference.md';
    $legacyKnowledgeReferencePath = 'resources/knowledge/reference.txt';
    $knowledgeReferenceFile = PROJECT_ROOT
        . DIRECTORY_SEPARATOR . 'resources'
        . DIRECTORY_SEPARATOR . 'knowledge'
        . DIRECTORY_SEPARATOR . 'reference.md';

    if (!is_file($knowledgeReferenceFile) || !is_readable($knowledgeReferenceFile)) {
        throw new RuntimeException('The Markdown knowledge reference is missing or unreadable.');
    }

    $knowledgeReferenceContents = file_get_contents($knowledgeReferenceFile);
    if ($knowledgeReferenceContents === false || trim($knowledgeReferenceContents) === '') {
        throw new RuntimeException('The Markdown knowledge reference is empty or unreadable.');
    }

    $envPath = MARKOS_ROOT . '.env';
    $env = markosBuilderParseEnv($envPath);

    $required = ['GROQ_API_KEY','EMAIL_ADDRESS','EMAIL_PASSWORD','SMTP_HOST','SMTP_PORT','SMTP_ENCRYPTION','SMTP_USERNAME'];
    $missing = [];
    foreach ($required as $key) {
        if (!array_key_exists($key, $env) || trim((string) $env[$key]) === '') {
            $missing[] = $key;
        }
    }
    if ($missing) {
        throw new RuntimeException('Missing required configuration: ' . implode(', ', $missing));
    }
    if (!ctype_digit((string) $env['SMTP_PORT'])) {
        throw new RuntimeException('Invalid required configuration: SMTP_PORT');
    }
    if (!filter_var($env['EMAIL_ADDRESS'], FILTER_VALIDATE_EMAIL)) {
        throw new RuntimeException('Invalid required configuration: EMAIL_ADDRESS');
    }

    $productionPath = markosBuilderWriteProduction($env);

    $email = require PROJECT_ROOT . '/app/config/email.php';
    $ai = require PROJECT_ROOT . '/app/config/ai.php';
    $smtpTests = markosRunSmtpPrebuildTest($email);
    $groqTests = markosRunGroqPrebuildTest($ai);
    $failed = [];
    foreach (['connection', 'authentication'] as $test) {
        if ($smtpTests[$test] !== 'PASSED') {
            $failed[] = 'SMTP ' . $test . ': ' . $smtpTests[$test];
        }
    }
    foreach (['authentication', 'completion'] as $test) {
        if ($groqTests[$test] !== 'PASSED') {
            $failed[] = 'Groq ' . $test . ': ' . $groqTests[$test];
        }
    }
    if ($failed) {
        throw new RuntimeException('Pre-build integration validation failed: ' . implode('; ', $failed));
    }

    $counterPath = __DIR__ . '/storage/build-counter.json';
    $counterDir = dirname($counterPath);
    if (!is_dir($counterDir)) {
        mkdir($counterDir, 0775, true);
    }
    $counter = is_file($counterPath) ? (int) (json_decode((string) file_get_contents($counterPath), true)['build'] ?? 0) : 0;
    $counter++;

    $timestamp = (new DateTimeImmutable('now'))->format(DATE_ATOM);

    $buildDir = __DIR__ . '/storage/builds';
    if (!is_dir($buildDir)) {
        mkdir($buildDir, 0775, true);
    }
    $zipName = 'markos-build-' . str_pad((string) $counter, 4, '0', STR_PAD_LEFT) . '-' . substr(hash('sha256', $timestamp), 0, 8) . '.zip';
    $zipPath = $buildDir . '/' . $zipName;

    $zip = new ZipArchive();
    if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
        throw new RuntimeException('Unable to create ZIP package.');
    }

    $rootFiles = ['.htaccess', 'index.php', 'root.php'];
    $productionPrefixes = ['app/', 'public/', 'resources/', 'vendor/'];
    $storageFiles = ['storage/.htaccess', 'storage/database/.htaccess'];
    $iterator = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator(MARKOS_ROOT, FilesystemIterator::SKIP_DOTS),
        RecursiveIteratorIterator::SELF_FIRST
    );
    foreach ($iterator as $item) {
        if (!$item->isFile()) {
            continue;
        }
        $absolute = str_replace('\\', '/', $item->getPathname());
        $relative = ltrim(str_replace('\\', '/', substr($absolute, strlen(str_replace('\\', '/', MARKOS_ROOT)))), '/');
        $lower = strtolower($relative);
        if ($lower === $legacyKnowledgeReferencePath) {
            continue;
        }
        $allowed = in_array($lower, $rootFiles, true)
            || in_array($lower, $storageFiles, true);
        foreach ($productionPrefixes as $prefix) {
            if (str_starts_with($lower, $prefix) && $prefix === 'vendor/' && str_starts_with($lower, 'vendor/bin/')) {
                continue;
            }
            if (str_starts_with($lower, $prefix)) {
                $allowed = true;
            }
        }
        if (!$allowed) {
            continue;
        }
        $zip->addFile($item->getPathname(), $relative);
    }
    foreach (['storage/database', 'storage/uploads', 'storage/logs', 'storage/cache'] as $directory) {
        $zip->addEmptyDir($directory);
    }
    $zip->close();

    if (!is_file($zipPath)) {
        throw new RuntimeException('ZIP package was not created.');
    }

    $zipCheck = new ZipArchive();
    if ($zipCheck->open($zipPath) !== true) {
        throw new RuntimeException('Unable to verify ZIP package.');
    }
    $productionContents = file_get_contents($productionPath);
    $packagedProduction = $zipCheck->getFromName('app/config/production.php');
    $packagedKnowledgeReference = $zipCheck->getFromName($knowledgeReferencePath);
    if (
        $zipCheck->locateName('.env') !== false ||
        $productionContents === false ||
        $packagedProduction === false ||
        $packagedProduction !== $productionContents ||
        $packagedKnowledgeReference === false ||
        $packagedKnowledgeReference !== $knowledgeReferenceContents ||
        $zipCheck->locateName($legacyKnowledgeReferencePath) !== false
    ) {
        $zipCheck->close();
        throw new RuntimeException('ZIP validation failed: environment, production configuration, or knowledge reference check.');
    }
    $zipCheck->close();

    file_put_contents($counterPath, json_encode(['build' => $counter]) . "\n", LOCK_EX);
    return ['build' => $counter, 'path' => $zipPath, 'timestamp' => $timestamp];
}

if (PHP_SAPI === 'cli' && realpath($_SERVER['SCRIPT_FILENAME']) === __FILE__) {
    try {
        $result = markosBuilderRun();
        fwrite(STDOUT, 'Build successful: ' . $result['path'] . PHP_EOL);
    } catch (Throwable $error) {
        fwrite(STDERR, 'Build failed: ' . $error->getMessage() . PHP_EOL);
        exit(1);
    }
}
