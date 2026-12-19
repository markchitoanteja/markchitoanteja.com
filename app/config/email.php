<?php

declare(strict_types=1);

$envFile = PROJECT_ROOT . '/.env';
$parsedEnvironment = [];

if (is_file($envFile) && is_readable($envFile)) {
    $parsedEnvironment = parse_ini_file(
        $envFile,
        false,
        INI_SCANNER_RAW
    );

    if ($parsedEnvironment === false) {
        throw new RuntimeException('Unable to parse the application environment file.');
    }
}

$readEnvironmentValue = static function (string $key) use ($parsedEnvironment): string {
    $processValue = getenv($key);

    if ($processValue !== false) {
        return trim($processValue);
    }

    if (isset($_ENV[$key])) {
        return trim((string) $_ENV[$key]);
    }

    if (isset($_SERVER[$key])) {
        return trim((string) $_SERVER[$key]);
    }

    return trim((string) ($parsedEnvironment[$key] ?? ''));
};

return [
    'address' => $readEnvironmentValue('EMAIL_ADDRESS'),
    'password' => $readEnvironmentValue('EMAIL_PASSWORD'),
    'smtp_host' => $readEnvironmentValue('SMTP_HOST'),
    'smtp_port' => $readEnvironmentValue('SMTP_PORT'),
    'smtp_encryption' => strtolower($readEnvironmentValue('SMTP_ENCRYPTION')),
    'smtp_username' => $readEnvironmentValue('SMTP_USERNAME')
];
