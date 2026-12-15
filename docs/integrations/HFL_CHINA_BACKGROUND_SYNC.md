# HFL-09 — China WayBill background synchronization

> Historical technical reference; original text retained. The current application roots are `frontend/` and `backend/`. Historical paths, setup commands and prior validation claims are not current authorization or runtime verification. Review the current release runbook before use.

## Completion status

Local implementation and isolated regression checkpoint.
Not authorization to enable production synchronization.

## Architecture

Manual API and CLI submissions create a persisted run and
dedicated database queue record in one transaction.

POST /api/v1/packages/sync-china returns an accepted run
rather than synchronous import counters.

GET /api/v1/china-sync/runs/{id} exposes an authorized,
allowlisted run status and progress summary.

Normal staff can inspect their own API runs with the
required permission. Active authorized Super Admin users
can inspect other runs, including CLI runs.

The dedicated queue uses one active-slot constraint to
prevent simultaneous WayBill runs.

## Lifecycle

queued -> running -> completed / partial / failed

The worker conditionally claims the queued run.
API requester authorization is rechecked before import.

Terminal transitions release the active slot.
Interrupted runs are never unlocked automatically by age.

Progress stages include queued, starting, fetching,
importing and the corresponding terminal stage.

Fetched row and page counters are not committed-record
counters. They are persisted before the import transaction.

## Queue and execution safeguards

- Connection: china-waybills
- Queue: china-waybills
- Database queue on the same application connection
- Submission transaction includes the job record
- Job attempts: 1
- Job timeout: 900 seconds
- Reservation retry_after: 960 seconds
- Fetch checkpoint deadline: 480 seconds
- Overall import checkpoint deadline: 720 seconds
- Maximum page size: 100
- Maximum pages: 20
- Maximum imported rows: 2000

Pagination must be complete within the approved limits.
Large or incomplete batches fail rather than silently
reporting a truncated import as successful.

Application checkpoints are cooperative deadlines.
Hard process timeout behavior still requires validation.

## Import and transaction behavior

The package importer is independent of the HTTP controller.

Package pricing calculation is shared with the existing
package controller through the extracted pricing service.

Individual row operations use nested database savepoints.
A recoverable failed row is rolled back without retaining
its partial logistics records.

An expired batch before commit rolls back the whole
import transaction.

The background production importer writes logistics data,
the successful or partial import log, and the terminal
run result in the same database transaction.

All-failed imports are represented as failed, not partial.
Existing historical logs are not rewritten.

Atomicity applies to writes participating in the same
transactional database connection. External side effects
and ambiguous connection failures require reconciliation.

## Configuration

CHINA_WAYBILL_BACKGROUND_SUBMISSION_ENABLED=false

Keep admission disabled until the approved deployment
and worker validation requirements are satisfied.

The existing integration guard and real provider mode
requirements also apply.

Do not enable the existing integration flags merely to
test the new background submission behavior.

HFL-10 must align scheduler gating, process supervision,
worker startup, configuration cache and deployment order.

## Database migrations

Two additive migrations create the run lifecycle table
and add persistent progress fields.

Existing migrations were preserved.

The new migrations have been exercised only in isolated
SQLite test databases. Production MySQL migration and
concurrency validation remain mandatory.

## Frontend behavior

Both China API Sync and HFL Package Management use
shared session, polling and monitoring components.

The browser does not treat queue acceptance as completion.

- Poll interval: 5 seconds
- Monitoring deadline: 20 minutes
- Existing API request timeout: 20 seconds
- Status rate limit: 30 requests/minute/account
- No automatic POST retry
- Manual resume by run UUID, using GET only
- Stop monitoring does not cancel a server job
- Late responses are suppressed after monitoring stops
- Uncertain POST outcomes block repeat submission
  within the same mounted monitoring session

Run UUIDs are not persisted in browser storage.
Operators must retain the run identifier to resume after
navigation or reload.

Multiple tabs, simultaneous monitoring sessions and
account-switch behavior need full application validation.

## Diagnostics and interrupted-run recovery

The read-only command is:

    php artisan china:sync-status

Only run it against a verified, approved environment
with the required migrations.

It reports selected run metadata and aggregate queue
counts without exposing filters or serialized payloads.

The 960-second warning threshold is not proof of worker
termination. Queue observations are advisory snapshots.

No automatic unlock or mutating recovery command exists.

See docs/integrations/HFL_CHINA_WAYBILL_RECOVERY.md for the controlled
incident-specific recovery procedure.

## Regression coverage

Backend:
- Run lifecycle and active-slot uniqueness
- Queue insertion rollback and duplicate submission
- Requester authorization and status ownership
- Async API and CLI submission
- Actual database queue pop/fire with synthetic provider
- Row savepoints and batch deadline rollback
- Existing tracking identifier preservation
- Persistent progress and sanitized result disclosure
- Atomic terminal finalization and import log failure
- Read-only diagnostics and unchanged database snapshots

Frontend:
- Receipt and terminal result validation
- Sequential polling and monitoring deadline
- Cancellation and late-response suppression
- Submission deduplication and uncertain outcomes
- GET-only manual resume
- Existing customer authentication regression

The permanent browser smoke runner uses the actual
page components and API client with synthetic responses,
an isolated English language context and temporary browser
profile. It is not a full authenticated application E2E test.

## Remaining production release gates

- Real MySQL migrations, transactional engines and
  concurrent submissions/worker execution
- Actual process termination, hard timeout and recovery
- Dedicated worker supervision and scheduler admission gating
- Real China provider compatibility and approved batch scope
- Import replay, cross-customer mapping and identifier
  ambiguity review against approved synthetic/staging data
- Concurrent ERPNext writers and external notification effects
- Full login-to-sync and account-switch integration testing
- Khmer and Chinese translations for new monitoring labels
- Safari compatibility
- Monitoring quota validation across multiple browser tabs
- Frontend bundle size and ineffective dynamic imports
- Operational alerting, backups and deployment rollback

Production background admission must remain disabled
until these and subsequent release gates are satisfied.

## Final local verification evidence

- PHP runtime: isolated PHP 8.4 test container
- Backend: 421 tests, 4452 assertions passed
- Cached configuration and route regression: passed
- Frontend: 30 tests passed without failures or skips
- Browser: 5 synthetic integration scenarios passed
- Temporary production build: passed
- Production database and provider: not exercised
- Production queue worker and scheduler: not started
