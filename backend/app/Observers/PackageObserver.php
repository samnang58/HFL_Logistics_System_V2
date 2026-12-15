<?php

namespace App\Observers;

use App\Jobs\TelegramPackageStatusNotificationJob;
use App\Models\Package;
use Illuminate\Contracts\Events\ShouldHandleEventsAfterCommit;

class PackageObserver implements ShouldHandleEventsAfterCommit
{
    public function updated(Package $package): void
    {
        if (!$package->wasChanged('status')) {
            return;
        }

        $newStatus = (string) $package->status;
        $oldStatus = $package->getRawOriginal('status');

        $eventKey = hash('sha256', implode('|', [
            $package->id,
            (string) $package->updated_at,
            (string) $oldStatus,
            $newStatus,
        ]));

        TelegramPackageStatusNotificationJob::dispatch(
            (int) $package->id,
            $oldStatus !== null ? (string) $oldStatus : null,
            $eventKey
        )->onQueue('telegram-notifications');
    }
}
