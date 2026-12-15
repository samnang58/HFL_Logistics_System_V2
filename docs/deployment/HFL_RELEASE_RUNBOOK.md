# HFL-18–20 release preparation (local checkpoint)

Status: **NO-GO for production**. This document is a preparation checklist, not authorization to deploy. The local branch is not a production release.

## HFL-18 Migration and seeder policy
- Do not run `migrate:fresh`, `migrate:refresh`, `db:wipe` or `db:seed` against operational databases. Both existing seeders now require testing and in-memory SQLite. Default privileged-account creation has been removed. Provision real staff through an approved, separately reviewed account bootstrap procedure; no shared/default credentials. Provision missing shipping modes through reviewed reference-data changes.
- Keep historical migrations immutable. Inspect the private migration risk inventory; static flags include rollback code and must be reviewed with migration ordering and the staging ledger.
- A populated legacy upgrade is NOT verified. Specifically review the historical customer-ID standardization migration for stale or misassigned references. Never rerun it or renumber existing customer IDs to work around errors.
- Preflight a representative, access-controlled staging copy: migration ledger, schema drift, customer-ID/username duplicates and cross-field collisions, finance actor orphans, package/customer ownership, noncanonical payment/tracking references, pricing classification and existing financial totals. Record count-only exceptions; do not silently repair or delete data.
- Disposable MySQL TLS fresh schema and synthetic dump/restore exercise do not prove production restore time, data integrity or locking. Obtain encrypted database and object-store backups, verify restore to an isolated server, record recovery point/time and rehearse maintenance and rollback with the production schema and representative volumes. Do not use rollback to discard documents or unclassified package records. Prefer restore/forward fixes after review.

## HFL-19 Configuration and handover
- Review `docs/database/HFL_DATABASE_INTEGRITY.md`, `docs/security/HFL_QUERY_REPORT_SECURITY.md`, `docs/security/HFL_PRIVATE_STORAGE.md` and `docs/deployment/HFL_QUEUE_WORKER_DEPLOYMENT.md` together. This runbook supersedes conflicting unsafe commands in older notes.
- Store credentials outside git and web root. Rotate any previously exposed credentials, review repository history and backup exposure. Use PHP 8.4 and exact Composer/npm lockfiles. Install dependencies into a new release directory, never mutate a running vendor directory. Run fresh dependency/security audits on the exact release.
- APP_ENV=production, APP_DEBUG=false, preserved secret APP_KEY, explicit canonical HTTPS origin, correct proxy/host/CORS/Sanctum policies; MySQL TLS CA/hostname validation required. No real secrets in build logs, documentation or frontend assets. Set VITE_API_URL=/api/v1 in a clean build; validate public assets and frontend routing.
- China integration and private document feature remain disabled pending separately approved validation. Private files are not public assets. Do not enable uploads to Spaces until malware scanning, permissions, bucket privacy, ownership mapping, and migration reconciliation are approved.

## HFL-20 Deployment gates and sequence
1. Approve all security, migration, storage, functional and performance gates (HFL-21–24). Record owner approval, immutable commit, dependency lock hashes, artifacts, backup/restore evidence, migration plan and rollback decision points.
2. Prepare a separate staging release directory, install exact dependencies and build frontend with synthetic/non-secret configuration. Review actual web server and PHP-FPM configuration: only intended frontend dist and Laravel public entrypoint/assets exposed; deny dotfiles, backups, storage private files, source and arbitrary PHP scripts. Never expose repository root. Validate server config and TLS before traffic switching. Confirm file ownership and least privilege.
3. On approved maintenance window only: drain queues, stop scheduled imports, preserve writes/traffic as required by the recovery plan; take verified backups. Run only reviewed pending migrations with explicit approval. No seed or destructive commands. Verify migration ledger, integrity counts and application smoke tests before restoring traffic.
4. Atomically switch the reviewed release, reload PHP-FPM/OPcache, verify health and logs. Queue worker/scheduler admission remains disabled unless reviewed separately. Monitor error rate, latency, DB locks, queue backlog, financial totals and auth failures. Revert code only if schema is backward compatible; otherwise follow rehearsed recovery plan. Never restore blindly over new writes.

## Pending release evidence
- Populated legacy migration and production schema parity, production backup/restore, actual Nginx/PHP-FPM/staging deployment, real Spaces/file migration, private document scanning/admission, true report pagination and large exports, concurrency and endpoint authorization, representative load, security closure and owner sign-off.
- Local checkpoints do not waive any prior blocker. No deploy, live database access, backup upload, queue start or production config change was performed by this batch.
