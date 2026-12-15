<?php

use Illuminate\Support\Facades\Schedule;

// china:sync is scheduled in bootstrap/app.php

// HFL ERPNext staged-to-operational pipeline (single scheduled job).
// Do not add a second staging-only scheduler.
if (config('hfl_erpnext_auto.enabled', false)) {
    Schedule::command('erpnext:sync-operational --apply')
        ->everyFiveMinutes()
        ->withoutOverlapping(60)
        ->appendOutputTo(storage_path('logs/hfl-erpnext-pipeline.log'));
}
