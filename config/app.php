<?php

return [
    'db' => [
        'host' => 'localhost',
        'port' => 3306,
        'database' => 'dbfru0fg7dlpmq',
        'username' => 'uukmkdknkh05c',
        'password' => '4%#v4lqr{5#$',
        'charset' => 'utf8mb4',
    ],

    'notifications' => [
        'provider' => 'manual', // manual | email | sms | n8n | builderbot

        'mail' => [
    
            'driver' => 'apps_script',
            'apps_script_url' => 'https://script.google.com/macros/s/AKfycbwvVjp_pVVEF6L8AozCSFdyDJZlttCVkIMFGREz_EOGb2Qhk0asyGbmjnG6WwuCL5LS/exec',
            'apps_script_token' => 'upeu_admision_juliaca_2026_seguro',
            'from_name' => 'Admisión UPeU Juliaca',
            'reply_to' => 'amanquichua@gmail.com',
        ],

        'builderbot' => [
            'enabled' => false,
            'url' => 'https://app.builderbot.cloud/api/v2/bfa9f3b6-99e7-4c5b-b5e1-8c2bb48198e8/messages',
            'api_key' => 'bb-0aec4f6c-3251-4491-91e2-70b18287c3b1',
        ],

        'n8n_webhook_url' => '',
    ],
];