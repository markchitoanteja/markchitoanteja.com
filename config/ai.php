<?php

return [
    'provider' => 'groq',

    // Groq configuration
    'groq_model' => 'openai/gpt-oss-120b',
    'endpoint' => 'https://api.groq.com/openai/v1/chat/completions',

    // API key
    'api_key' => getenv('GROQ_API_KEY') ?: '',

    // Request settings
    'max_output_tokens' => 1000,
    'timeout' => 30,
    'connect_timeout' => 3,

    // Knowledge base
    'reference_file' => __DIR__ . '/../data/reference.txt',

    // Rate limiting
    'max_requests' => 15,
    'rate_window' => 60
];
