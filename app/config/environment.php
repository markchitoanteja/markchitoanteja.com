<?php
declare(strict_types=1);

/**
 * Parse a dotenv file without evaluating shell syntax or exposing values.
 *
 * @return array<string,string>
 */
function markosParseEnvironmentFile(string $path): array
{
    if (!is_file($path) || !is_readable($path)) {
        return [];
    }

    $text = file_get_contents($path);
    if ($text === false) {
        throw new RuntimeException('Unable to read the environment file.');
    }

    $text = preg_replace('/^\xEF\xBB\xBF/', '', $text) ?? $text;
    $lines = preg_split('/\r\n|\n|\r/', $text);
    if ($lines === false) {
        throw new RuntimeException('Unable to parse the environment file.');
    }

    $values = [];
    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || str_starts_with($trimmed, '#')) {
            continue;
        }
        if (!str_contains($line, '=')) {
            throw new InvalidArgumentException('Invalid environment file entry.');
        }

        [$rawKey, $rawValue] = explode('=', $line, 2);
        $key = trim($rawKey);
        if (!preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/', $key)) {
            throw new InvalidArgumentException('Invalid environment variable name.');
        }
        if (array_key_exists($key, $values)) {
            throw new InvalidArgumentException('Duplicate environment variable: ' . $key);
        }

        $rawValue = trim($rawValue);
        if (strlen($rawValue) >= 2) {
            $first = $rawValue[0];
            $last = $rawValue[strlen($rawValue) - 1];
            if (($first === '"' && $last === '"') || ($first === "'" && $last === "'")) {
                $quote = $first;
                $rawValue = substr($rawValue, 1, -1);
                if ($quote === '"') {
                    $rawValue = str_replace(['\\"', '\\\\'], ['"', '\\'], $rawValue);
                }
            }
        }
        $values[$key] = $rawValue;
    }

    return $values;
}

function markosEnvironmentValue(string $key, ?string $default = null): ?string
{
    $processValue = getenv($key);
    if ($processValue !== false && $processValue !== '') {
        return (string) $processValue;
    }
    if (isset($_ENV[$key]) && $_ENV[$key] !== '') {
        return (string) $_ENV[$key];
    }
    if (isset($_SERVER[$key]) && $_SERVER[$key] !== '') {
        return (string) $_SERVER[$key];
    }

    static $production;
    if ($production === null) {
        $productionPath = APP_ROOT . '/config/production.php';
        $production = is_file($productionPath) ? require $productionPath : [];
    }
    if (is_array($production) && array_key_exists($key, $production)) {
        return (string) $production[$key];
    }

    static $productionLoaded;
    $productionLoaded = isset($productionLoaded) ? $productionLoaded : is_file(APP_ROOT . '/config/production.php');
    if (!$productionLoaded) {
        static $local;
        if ($local === null) {
            $local = markosParseEnvironmentFile(PROJECT_ROOT . '/.env');
        }
        if (array_key_exists($key, $local)) {
            return (string) $local[$key];
        }
    }

    return $default;
}
