<?php

namespace App\Jobs;

use App\Models\Package;
use App\Models\TelegramNotificationLog;
use App\Services\Telegram\TelegramPackageNotificationService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Throwable;

class TelegramPackageStatusNotificationJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $timeout = 60;

    public array $backoff = [10, 30, 60];

    public function __construct(
        public int $packageId,
        public ?string $oldStatus,
        public string $eventKey
    ) {
        $this->afterCommit();
    }

    public function handle(
        TelegramPackageNotificationService $notifications
    ): void {
        try {
            $package = Package::find($this->packageId);
            if (!$package) {
                return;
            }
            $notifications->notifyStatusChanged(
                $package,
                $this->oldStatus,
                $this->eventKey
            );
        } catch (Throwable) {
            // Queue workers persist uncaught exceptions in failed_jobs.
            // Keep retry behavior, but do not retain the original exception.
            throw new \RuntimeException('Telegram notification failed.');
        }
    }

    public function failed(Throwable $exception): void
    {
        TelegramNotificationLog::query()
            ->where('event_key', $this->eventKey)
            ->update([
                'status' => 'failed',
                'error' => 'Telegram notification failed.',
            ]);
    }
}
