# HFL China WayBill interrupted-run recovery

## Scope

Applies to the dedicated china-waybills database queue and
china_waybill_runs lifecycle.

Background admission must remain disabled until frontend
and deployment release gates have been satisfied.

## Read-only inspection

After required migrations are applied to an approved
environment, an authorized operator may run:

    php artisan china:sync-status

Do not run this command against an unverified database.
The command performs read-only operational inspection and
does not contact China API.

It reads aggregate queue metadata and selected run fields,
not serialized job payloads or private provider filters.

## Assessment meanings

- IDLE: no active run or dedicated queue job observed.
- ACTIVE_MONITOR: active run within the observation window.
- POSSIBLE_INTERRUPTION: age or expired reservation warrants
  investigation; this does not prove worker termination.
- ACTIVE_RUN_WITHOUT_QUEUE_JOB: active run has no observed
  dedicated queue job.
- QUEUE_WITHOUT_ACTIVE_RUN: queue jobs exist without an
  observed active run.
- MULTIPLE_QUEUE_JOBS: more than one dedicated queue job.
- INCONSISTENT_ACTIVE_RUN: unexpected active state or ID.
- INCONSISTENT_RUN_TIMESTAMP: missing or future timestamp.

Counts are advisory snapshots, not a transactionally
consistent view of concurrent worker activity.

The command does not associate individual queue jobs with
particular runs and cannot establish worker liveness.

Exit code zero means inspection completed. It does not
certify queue health or authorize recovery.

## Execution limits

- Dedicated queue: china-waybills
- Job attempts: 1
- Maximum page size: 100
- Maximum pages: 20
- Maximum rows: 2000
- Fetch deadline checkpoints: 480 seconds
- Import deadline checkpoints: 720 seconds
- Job timeout: 900 seconds
- Reservation retry_after: 960 seconds

Deadlines are cooperative application safeguards.
Reservation expiry is not proof that a worker has stopped.

## Controlled recovery procedure

1. Obtain incident approval. Identify the correct
   environment, database, active run and worker deployment.
   Preserve incident evidence.

2. Disable new WayBill admission through the approved
   deployment process. Refresh relevant cached
   configuration and prevent scheduler or manual admission.

3. Stop the dedicated worker through its process
   supervisor. Confirm all relevant worker processes and
   their database transactions have actually terminated.

4. Collect an approved database backup and verify the
   recovery point. Inspect active run, queue and import
   records through restricted operational access.

5. Reconcile transaction outcomes. The production importer
   finalizes logistics writes, successful import log and
   run result in one database transaction. Verify all
   participating tables use the same transactional database
   connection. Reconcile external side effects separately.

6. Prepare an incident-specific, reviewed recovery action.
   Preserve terminal history and conditionally release
   only the verified interrupted run's active slot.
   Coordinate its obsolete queue record in the same
   recovery plan. Obtain approval before recovery writes.

7. Verify the resulting state before restarting workers,
   re-enabling scheduling or admitting new synchronization.

## Prohibited shortcuts

Do not release active slots automatically based on age.
Do not blindly retry expired or failed WayBill jobs.
Do not clear the entire queue or delete all failed jobs.
Do not modify run or logistics records directly without
an approved incident-specific recovery plan.

No automatic or mutating recovery command is implemented.

## Validation limitations

Diagnostic regressions use isolated SQLite databases.
Actual MySQL concurrency, hard process timeout, worker
termination and production supervision remain deployment
validation requirements.

No real database, China provider, persistent queue worker
or scheduler is exercised by these regressions.
