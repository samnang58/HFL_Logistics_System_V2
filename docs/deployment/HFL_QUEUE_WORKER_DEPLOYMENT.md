# HFL-10 — Queue worker and scheduler deployment

## Status

Local implementation and deployment preparation only.

These examples are not approved production configuration.
No worker, scheduler or external integration should be
activated solely because these files exist.

## Files

- deployment/supervisor/hfl-workers.conf.example
- deployment/cron/hfl-scheduler.example
- docs/integrations/HFL_CHINA_BACKGROUND_SYNC.md
- docs/integrations/HFL_CHINA_WAYBILL_RECOVERY.md

## Proposed deployment assumptions

Target: Ubuntu 24.04 with a verified PHP 8.4 CLI runtime.

Example PHP binary: /usr/bin/php8.4
Example backend directory: /srv/hfl/backend
Example service account: hfl

These paths and the account are placeholders.
Verify actual production values before installation.

Use a dedicated non-root service account.
Verify HOME, group membership and process environment.
Application code must not be writable by the worker.
Grant only required access to storage and bootstrap/cache.
Protect the environment file from unauthorized readers.

Never place API credentials in Supervisor or cron files.

## Queue isolation

| Program | Connection | Queue | Timeout | Attempts |
|---|---|---|---:|---:|
| hfl-china-waybills | china-waybills | china-waybills | 900s | 1 |
| hfl-telegram | database | telegram-notifications | 60s | 3 |
| hfl-china-customers | database | china-customers | 30s | 3 |
| hfl-default | database | default | 60s | 3 |

The dedicated WayBill worker uses artisan china:work.
It must not consume jobs from other queues.

Other existing jobs use the application default queue
connection unless explicitly overridden.

Before using the ordinary worker examples, verify that
QUEUE_CONNECTION resolves to database, that producers and
consumers use the same approved database and jobs table,
and that the configured queue reservation timeout exceeds
every applicable job-level and worker-level timeout.

The ordinary database queue has a source default
retry_after of 90 seconds. Verify the effective value.

The default queue worker settings are provisional.
Reassess them whenever new job classes are introduced.

Do not start a worker that consumes china-waybills
through the ordinary database connection.

Keep China Customer synchronization disabled.
Its external provider implementation is incomplete.
Inspect pending jobs before enabling its worker.

## WayBill execution contract

- Fetch checkpoint: 480 seconds
- Import checkpoint: 720 seconds
- Job hard timeout: 900 seconds
- Reservation retry_after: 960 seconds
- Supervisor stopwaitsecs: 1020 seconds
- Maximum attempts: 1
- Processes per dedicated worker program: 1
- Worker recycling interval: 3600 seconds
- Worker memory threshold: 256 MB
- Idle sleep: 3 seconds

The memory and recycling values are provisional.
Worker memory recycling is not a hard operating-system
memory limit.

The 60-second reservation margin is not proof of
worker termination or safe recovery.

Supervisor sends SIGTERM for normal shutdown.
Its shutdown grace period must exceed the longest job.
If graceful shutdown fails, Supervisor can send SIGKILL.

A forcibly interrupted run may retain its active slot.
This is intentional and requires incident reconciliation.

## Supervisor activation policy

Every program has autostart=false in the examples.

A manually started worker will automatically restart
after normal recycling or unexpected exit according to
Supervisor behavior.

An explicit Supervisor stop should leave the program
stopped. Test that behavior before production activation.

Repeated startup failures and FATAL/BACKOFF states must
generate operational alerts.

With autostart=false, a host or Supervisor restart can
leave workers stopped. Define an approved boot-time
startup policy and alerting before enabling admission.

Do not use start all or restart all for targeted recovery.

The PHP binary, PCNTL extension, Supervisor version,
process user and effective queue configuration require
validation on an approved staging server.

## Scheduler and shared cache

The cron example is intentionally commented out.

Use one designated scheduler host initially.
The Laravel scheduler invokes every enabled schedule,
not only China synchronization.

WayBill schedule registration requires:
- background submission enabled;
- existing China integration enabled;
- China API mode set to real.

WayBill also uses a 10-minute submission overlap lock
and Laravel onOneServer scheduling.

Use a verified shared cache supporting Laravel's
single-server scheduling, such as database or Redis.

All relevant processes must use the same intended
cache store and namespace.

File cache cross-process restart behavior was tested
locally, but file cache is not the approved multi-host
scheduler coordination mechanism.

Do not use array cache in production.

Keep ERPNext scheduling disabled until concurrent
ERPNext and WayBill writes have been reviewed.

## Pre-activation checklist

1. Verify production database identity and MySQL TLS.
2. Verify backup and restore procedures.
3. Review additive migrations and transactional engines.
4. Validate migrations in an approved staging database.
5. Verify PHP 8.4 CLI, PCNTL and production dependencies.
6. Verify cache locks and cross-process restart signaling.
7. Verify queue connections and failed-job storage.
8. Reconcile existing queued, reserved and failed jobs.
9. Keep background admission and external integrations off.
10. Review actual Supervisor and cron configuration.
11. Verify process restart, shutdown and boot behavior.
12. Validate full authenticated application integration.
13. Obtain explicit release and integration approval.

No production execution is authorized by this checklist.

## Controlled deployment sequence

After environment verification and explicit approval:

1. Disable new WayBill admission.
2. Refresh configuration cache consistently.
3. Stop future scheduler invocations and confirm that
   existing scheduler processes have exited.
4. Prevent new WayBill submissions from every entry point.
5. Stop or drain affected workers gracefully.
6. Verify process termination and database transaction state.
7. Create an approved database backup.
8. Deploy compatible source and reviewed migrations.
9. Refresh application caches.
10. Verify configuration and registered schedules.
11. Verify queue diagnostics and pending job compatibility.
12. Start only the approved workers.
13. Confirm health and queue isolation.
14. Enable approved scheduling and admission last.

Do not enable China or ERPNext integrations automatically.

Disabling admission does not cancel accepted jobs.
Existing jobs may still execute if their execution
integration and requester authorization checks succeed.

A cache refresh does not update configuration already
loaded by a long-running worker. Recycle affected
processes through the approved procedure.

## Queue restart behavior

Laravel queue:restart uses a cache-backed restart signal.

The signal can affect multiple workers sharing the
same cache namespace, not only the WayBill worker.

Prefer a targeted Supervisor stop/start when only one
program should be restarted.

Do not clear shared cache merely to restart a worker.
It can also remove scheduler locks and other state.

## Diagnostics and recovery

The read-only WayBill diagnostic command is:

    php artisan china:sync-status

Run only against a verified approved environment.

Its aggregate queue counts do not establish worker
liveness or prove a job belongs to the active run.

Investigate:
- active run without a matching queue job;
- expired reservations;
- growing queue age;
- multiple dedicated queue jobs;
- repeated failed jobs;
- worker crash or restart loops.

Never automatically unlock an interrupted run.

Do not blindly retry failed WayBill jobs or clear the
queue. Do not delete active-slot records to restore
availability.

Use the incident-specific reconciliation process in
docs/integrations/HFL_CHINA_WAYBILL_RECOVERY.md.

## Logging and operational alerts

Supervisor logs are separate per worker program.
Example rotation: 20 MB per file and five backups.

Create protected log directories with approved ownership.
Keep logs outside public web roots.
Cron log rotation must be configured separately.

Review exception messages and queued payloads as
potentially sensitive application data.
Do not expose failed_jobs payloads or raw exceptions
through public endpoints or unredacted support logs.

Monitor:
- Worker STOPPED, BACKOFF and FATAL states
- Queue depth and oldest pending-job age
- Expired reservations and stale active runs
- Failed-job rates
- Repeated scheduler failures
- Disk usage and log growth
- Worker memory and database contention

Thresholds require staging measurements and approval.

## Local verification evidence

- Backend regression: 431 tests, 4604 assertions
- Dedicated worker smoke: 4 phases passed
- Hard timeout and interruption: 3 scenarios passed
- Graceful shutdown and restart: 3 scenarios passed
- Synthetic hard timeout: 3 seconds
- SIGKILL transaction rollback: passed in SQLite
- Expired reservation replay protection: passed
- SIGTERM active-job completion: passed
- Shared file-cache restart signal: passed
- Fresh worker execution: passed

These tests used disposable SQLite databases,
synthetic importers and network-isolated containers.

Actual Supervisor integration, production MySQL,
shared production cache, external API compatibility,
and production server deployment remain unverified.

## References

- https://laravel.com/docs/12.x/queues
- https://laravel.com/docs/12.x/scheduling
- https://supervisord.org/configuration.html
