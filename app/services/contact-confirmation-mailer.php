<?php

declare(strict_types=1);

namespace App\Services;

use PHPMailer\PHPMailer\PHPMailer;
use RuntimeException;
use Throwable;

final class ContactConfirmationMailer
{
    public function send(string $recipientEmail, string $recipientName): void
    {
        $autoloadPath = PROJECT_ROOT . '/vendor/autoload.php';

        if (!is_file($autoloadPath)) {
            throw new RuntimeException('PHPMailer is not installed.');
        }

        require_once $autoloadPath;

        $configuration = require PROJECT_ROOT . '/app/config/email.php';
        $this->validateConfiguration($configuration, $recipientEmail);

        $mail = new PHPMailer(true);
        $mail->isSMTP();
        $mail->Host = $configuration['smtp_host'];
        $mail->SMTPAuth = true;
        $mail->Username = $configuration['smtp_username'];
        $mail->Password = $configuration['password'];
        $encryption = strtolower((string) $configuration['smtp_encryption']);
        $mail->SMTPSecure = $encryption === 'tls'
            ? PHPMailer::ENCRYPTION_STARTTLS
            : PHPMailer::ENCRYPTION_SMTPS;
        $mail->SMTPAutoTLS = $encryption !== 'none';
        $mail->Port = (int) $configuration['smtp_port'];
        $mail->Timeout = 15;
        $mail->SMTPDebug = 0;
        $mail->CharSet = PHPMailer::CHARSET_UTF8;

        $mail->setFrom($configuration['address'], 'Mark Chito Anteja');
        $mail->addAddress($recipientEmail);
        $mail->addReplyTo($configuration['address'], 'Mark Chito Anteja');

        $mail->isHTML(true);
        $mail->Subject = 'Thank You for Contacting Mark Chito Anteja';
        $mail->Body = $this->renderTemplate(
            PROJECT_ROOT . '/resources/views/emails/contact-confirmation.html.php',
            $recipientName
        );
        $mail->AltBody = $this->renderTemplate(
            PROJECT_ROOT . '/resources/views/emails/contact-confirmation.text.php',
            $recipientName
        );

        try {
            if (!$mail->send()) {
                throw new RuntimeException('SMTP delivery was not accepted.');
            }
        } catch (Throwable $exception) {
            throw new RuntimeException(
                'Contact confirmation email delivery failed.',
                0,
                $exception
            );
        }
    }

    private function validateConfiguration(array $configuration, string $recipientEmail): void
    {
        if (!filter_var($recipientEmail, FILTER_VALIDATE_EMAIL)) {
            throw new RuntimeException('Visitor email address is invalid.');
        }

        $port = filter_var(
            $configuration['smtp_port'] ?? null,
            FILTER_VALIDATE_INT,
            ['options' => ['min_range' => 1, 'max_range' => 65535]]
        );

        $senderAddress = (string) ($configuration['address'] ?? '');
        $smtpUsername = (string) ($configuration['smtp_username'] ?? '');
        $port = (int) $configuration['smtp_port'];
        $encryption = strtolower((string) ($configuration['smtp_encryption'] ?? ''));
        $settingsValid = [
            'EMAIL_ADDRESS' => filter_var($senderAddress, FILTER_VALIDATE_EMAIL) !== false,
            'EMAIL_PASSWORD' => ($configuration['password'] ?? '') !== '',
            'SMTP_HOST' => trim((string) ($configuration['smtp_host'] ?? '')) !== '',
            'SMTP_PORT' => ($encryption === 'ssl' && $port === 465) || ($encryption === 'tls' && $port === 587),
            'SMTP_ENCRYPTION' => in_array($encryption, ['ssl', 'tls'], true),
            'SMTP_USERNAME' => filter_var($smtpUsername, FILTER_VALIDATE_EMAIL) !== false
                && strcasecmp($smtpUsername, $senderAddress) === 0
        ];
        $invalidSettings = [];

        foreach ($settingsValid as $name => $isValid) {
            if (!$isValid) {
                $invalidSettings[] = $name;
            }
        }

        if ($invalidSettings) {
            throw new RuntimeException(
                'SMTP configuration is missing or invalid for: '
                . implode(', ', $invalidSettings)
                . '.'
            );
        }
    }

    private function renderTemplate(string $templatePath, string $recipientName): string
    {
        if (!is_file($templatePath) || !is_readable($templatePath)) {
            throw new RuntimeException('Contact email template is unavailable.');
        }

        ob_start();

        try {
            require $templatePath;
            $content = ob_get_clean();

            if ($content === false) {
                throw new RuntimeException('Unable to render the contact email template.');
            }

            return $content;
        } catch (Throwable $exception) {
            if (ob_get_level() > 0) {
                ob_end_clean();
            }

            throw $exception;
        }
    }
}
