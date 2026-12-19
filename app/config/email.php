<?php

declare(strict_types=1);

require_once APP_ROOT . '/config/environment.php';

$readEnvironmentValue = static fn(string $key): string =>
    trim((string) (markosEnvironmentValue($key) ?? ''));

return [
    'address' => $readEnvironmentValue('EMAIL_ADDRESS'),
    'password' => $readEnvironmentValue('EMAIL_PASSWORD'),
    'smtp_host' => $readEnvironmentValue('SMTP_HOST'),
    'smtp_port' => $readEnvironmentValue('SMTP_PORT'),
    'smtp_encryption' => strtolower($readEnvironmentValue('SMTP_ENCRYPTION')),
    'smtp_username' => $readEnvironmentValue('SMTP_USERNAME')
];
