# HFL V2.7C — Inactive queue configuration preflight

> Repository relocation note (2026-12-15): the original technical text below is retained. Paths and working-directory assumptions may reflect the original checkpoint. The current frontend application root is `frontend/`; the backend remains `backend/`. Validate instructions against the current release runbook and isolated environment before use. This relocation does not authorize operational commands or deployment.

`php artisan hfl:queue-preflight` is a configuration-only diagnostic for the
proposed database-backed worker templates, before external integrations and
admission are enabled. It returns 0 when all checks pass, 1 otherwise.
The command itself does not resolve queue connections, query job records,
start workers, invoke a scheduler, change configuration, or call providers.
It reports fixed labels rather than configuration values or job payloads.
Normal Laravel application bootstrap still applies; run in an approved isolated
environment first. Do not use it as a liveness check or an authorization gate.

## Expected inactive deployment configuration

- Default queue connection: database; default queue: default; table: jobs.
- Ordinary queue database is the application default (null or matching name).
- Ordinary retry_after must exceed 60 seconds (current worker template maximum).
- Dedicated WayBill queue mapping: reuse existing exact configuration validation
  (including 960 seconds retry_after). The existing worker/job uses 900 seconds
  timeout and one attempt; transaction behavior requires separate runtime tests.
- Failed jobs: database-uuids, application default database, failed_jobs table.
- Scheduler cache: configured database or Redis driver. This does not prove
  shared connectivity, lock behavior, or cache namespace agreement.
- WayBill admission, China integration, China customer integration and ERPNext
  pipeline are disabled. China API mode is disabled.

The command deliberately fails for the normal SQLite test harness's sync queue
and array cache. Regression tests override only in-memory configuration to
exercise the candidate deployment profile; no worker is started. Do not change
real environment settings merely to obtain a passing output.

## Remaining gates

Review the actual Supervisor/cron files, process identity, PHP 8.4 and PCNTL,
queue database identity and schema, existing jobs/failed jobs, shared cache,
shutdown and restart behavior, alerting, and integration admission separately.
Use the existing docs/deployment/HFL_QUEUE_WORKER_DEPLOYMENT.md and recovery procedures.
No job retries, automatic recovery, activation, or external calls are authorized.
