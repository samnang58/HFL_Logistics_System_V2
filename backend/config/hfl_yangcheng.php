<?php

// Draft v1 receiver. No production or staging activation in this phase.
return [
    'customer_review' => env('HFL_YC_CUSTOMER_REVIEW', false),
    'receive' => env('HFL_YC_RECEIVE_ENABLED', false),
    'inbound_token' => env('HFL_YC_INBOUND_TOKEN', ''),
];
