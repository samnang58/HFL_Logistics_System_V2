<?php

// Draft v1 receiver. No production or staging activation in this phase.
return [
    'logistics_review' => env('HFL_YC_LOGISTICS_REVIEW', false),
    'customer_review' => env('HFL_YC_CUSTOMER_REVIEW', false),
    'receive' => env('HFL_YC_RECEIVE_ENABLED', false),
    'inbound_token' => env('HFL_YC_INBOUND_TOKEN', ''),
];
