<?php

/*
|--------------------------------------------------------------------------
| MARKOS AI CONFIGURATION
|--------------------------------------------------------------------------
*/

require_once APP_ROOT . '/config/environment.php';
$projectRoot = PROJECT_ROOT;

$apiKey = trim((string) (markosEnvironmentValue('GROQ_API_KEY') ?? ''));

return [
    // auto = Ollama on local/LAN hosts, Groq on public domains.
    'provider' => 'auto',

    // Groq settings
    'groq_model' => 'openai/gpt-oss-120b',
    'endpoint' => 'https://api.groq.com/openai/v1/chat/completions',
    'api_key' => $apiKey,
    'groq_max_output_tokens' => 700,
    'groq_temperature' => 0.35,
    'timeout' => 60,
    'connect_timeout' => 5,

    // Ollama settings
    'ollama_endpoint' => 'http://192.168.1.11:11434/api/chat',
    'ollama_model' => 'gemma3:1b',
    'ollama_keep_alive' => '10m',
    'ollama_timeout' => 600,
    'ollama_connect_timeout' => 5,
    'ollama_temperature' => 0.35,
    'ollama_max_output_tokens' => -1,
    'ollama_context_size' => 4096,

    // Knowledge base & retrieval settings
    'reference_file' => $projectRoot . '/resources/knowledge/reference.md',
    'reference_max_bytes' => 100000,
    'retrieval_max_blocks' => 5,
    'retrieval_max_chars' => 4500,

    // Request limits
    'max_message_length' => 1000,
    'max_requests' => 15,
    'max_requests_per_day' => 300,
    'rate_window' => 60,
];