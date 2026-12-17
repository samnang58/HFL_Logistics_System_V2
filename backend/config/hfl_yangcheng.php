<?php

// Draft v1 receiver. No production or staging activation in this phase.
return [
    'receive' => env('HFL_YC_RECEIVE_ENABLED', false),
    'inbound_token' => env('HFL_YC_INBOUND_TOKEN', ''),
];
