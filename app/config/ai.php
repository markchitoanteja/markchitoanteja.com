<?php

/*
|--------------------------------------------------------------------------
| MARKOS AI CONFIGURATION
|--------------------------------------------------------------------------
*/

require_once APP_ROOT . '/config/environment.php';
$projectRoot = PROJECT_ROOT;

/*
|--------------------------------------------------------------------------
| 2. GROQ API KEY
|--------------------------------------------------------------------------
*/

$apiKey = trim((string) (markosEnvironmentValue('GROQ_API_KEY') ?? ''));

/*
|--------------------------------------------------------------------------
| 3. RETURN CONFIGURATION
|--------------------------------------------------------------------------
*/

return [

    /*
    |--------------------------------------------------------------------------
    | PROVIDER
    |--------------------------------------------------------------------------
    */

    // auto = Ollama locally, Groq on public domains.
    'provider' => 'auto',

    /*
    |--------------------------------------------------------------------------
    | GROQ CONFIGURATION
    |--------------------------------------------------------------------------
    */

    'groq_model' => 'openai/gpt-oss-120b',

    'endpoint' => 'https://api.groq.com/openai/v1/chat/completions',

    'api_key' => $apiKey,

    // Maximum output tokens for Groq.
    // This is a ceiling, not a target response length.
    'groq_max_output_tokens' => 400,

    'groq_temperature' => 0.4,

    'timeout' => 60,

    'connect_timeout' => 5,

    /*
    |--------------------------------------------------------------------------
    | OLLAMA CONFIGURATION
    |--------------------------------------------------------------------------
    */

    'ollama_endpoint' => 'http://127.0.0.1:11434/api/chat',

    'ollama_model' => 'gemma3:1b',

    // Keep the model loaded after a request.
    'ollama_keep_alive' => '10m',

    /*
    |--------------------------------------------------------------------------
    | OLLAMA CONNECTION SETTINGS
    |--------------------------------------------------------------------------
    */

    'ollama_timeout' => 600,

    'ollama_connect_timeout' => 5,

    /*
    |--------------------------------------------------------------------------
    | OLLAMA GENERATION SETTINGS
    |--------------------------------------------------------------------------
    */

    'ollama_temperature' => 0.4,

    // -1 removes the fixed generation-token limit.
    'ollama_max_output_tokens' => -1,

    // Context window. Increase only if your hardware can handle it.
    'ollama_context_size' => 4096,

    /*
    |--------------------------------------------------------------------------
    | KNOWLEDGE BASE
    |--------------------------------------------------------------------------
    */

    'reference_file' => $projectRoot . '/resources/knowledge/reference.txt',

    /*
    |--------------------------------------------------------------------------
    | RATE LIMITING
    |--------------------------------------------------------------------------
    */

    'max_requests' => 15,

    'rate_window' => 60

];