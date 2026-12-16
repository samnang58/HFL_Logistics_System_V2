<?php
return [
    'receive' => env('HFL_CN_RECEIVE', false),
    'secret' => env('HFL_CN_INBOUND_SECRET', ''),
    'image_host' => env('HFL_CN_IMAGE_HOST', ''),
    'push' => env('HFL_CN_PUSH', false),
];
