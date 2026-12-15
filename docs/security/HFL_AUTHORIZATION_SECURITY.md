# HFL-05 - Authorization, Validation and Security Hardening

## Status

- Verification date: 2026-12-09
- Branch: fix/production-readiness
- Baseline commit: fceb136
- Scope: local security hardening and isolated regression testing
- Production release decision: NO-GO

This document records the completed local HFL-05 implementation.
It is not a certification of production security.

## 1. Customer authentication and identity

- Reject missing, blank and whitespace-padded customer identifiers.
- Reject ambiguous customer login identifiers.
- Validate username and customer ID cross-field uniqueness.
- Preserve existing registered-prefix and linked-record checks.
- Restrict customer profile responses to approved fields.
- Separate staff, customer and partner authorization boundaries.
- Revoke customer sessions after password, status, username,
  customer ID or customer code changes.
- Remove customer personal access tokens during account deletion.
- Preserve ordinary profile updates and unrelated account sessions.

Customer ID and customer code update integration still requires
MySQL verification. Username uniqueness under concurrent writes
also requires database-level review.

## 2. Customer API authorization

- Verify customer ownership for shipment detail and tracking.
- Verify customer-specific shipment counts and summary listings.
- Validate shipment filters and search input.
- Protect customer warehouse and avatar operations.
- Remove internal tracking notes from customer responses.
- Keep unimplemented customer scanning endpoints fail-closed
  with HTTP 501.

Customer scanning remains a business functionality release gate.

## 3. Staff authorization

- Require active staff User accounts for staff routes.
- Reject customer accounts from staff permission middleware.
- Enforce explicit permissions and Super Admin boundaries.
- Verify staff route middleware coverage.
- Limit staff directory response fields.
- Protect staff notification ownership and read operations.
- Protect private staff avatar responses.

Complete permission-to-business-action review, including sensitive
financial operations, remains necessary.

## 4. Request and password validation

- Bound customer and staff login input lengths.
- Bound notification pagination and customer shipment filters.
- Correct staff token expiry to the Cambodia business-day boundary.
- Reject malformed or unsupported password hashes with HTTP 401.
- Preserve hash algorithm verification.
- Enforce a 72-byte maximum for newly created or changed passwords.
- Reject embedded null bytes in new passwords.
- Preserve existing minimum lengths of six customer characters
  and eight staff characters.

Existing login limits remain unchanged for compatibility.
Legacy BCrypt truncation and password migration policy remain
release gates. The existing minimum lengths are not a complete
modern password security policy.

## 5. Account and token lifecycle

- Revoke tokens when a customer or staff account changes status.
- Prevent reactivation from restoring legacy sessions.
- Revoke tokens following password changes and resets.
- Prevent unauthorized Super Admin password resets.
- Preserve staff records when disabling accounts.
- Revoke tokens during customer deletion.
- Revoke tokens after customer identity changes.
- Verify unrelated staff and customer tokens remain valid.

Concurrent login, credential changes and identity mutations have
not been validated under MySQL transaction locking.

Existing production tokens have not been modified.

## 6. Sensitive data and audit protection

- Exclude raw query parameters from mutation audit metadata.
- Separate customer, staff, partner and anonymous audit actors.
- Prevent customer IDs from being incorrectly attributed to staff.
- Limit customer-facing profile fields.
- Remove internal tracking notes from customer responses.
- Remove password and remember-token fields from Test Data API.

Historical audit records and infrastructure access logs have not
been sanitized. Test Data API still requires broader field and
production-access review.

## 7. File handling protection

- Validate staff avatar paths before serving or deleting files.
- Protect private staff avatar responses with no-store headers.
- Validate package image content, dimensions and deletion paths.
- Stage new billing KHQR files before replacing the active image.
- Preserve the previous KHQR image if publication fails.

Public upload privacy, customer avatar storage, file/database
atomicity, concurrency, symlink risks and production object
storage remain under the storage hardening workstream.

## 8. Source and build-context protection

- Extend Git ignore rules for database backups, runtime uploads
  and obsolete source backup files.
- Extend Docker context exclusions for environment files,
  database dumps, runtime data and obsolete source backups.
- Remove 22 obsolete source backup files from the working tree.
- Preserve those 22 files in a private local quarantine outside
  the repository, with SHA-256 verification.
- Require an explicitly supplied smoke-test password.

Keep the private quarantine inaccessible to unauthorized users.
Do not restore obsolete copies into the active source tree.

A historical SQL backup was found in local Git history and in
locally available remote-tracking history. This indicates
potential prior remote exposure, but does not establish current
remote accessibility or confirmed unauthorized access.

The SQL backup was not opened, altered or transferred.

Restrict repository access as appropriate, assess exposure,
rotate affected credentials, review token revocation, and
coordinate any history remediation separately. Deleting working
tree files or adding ignore rules does not erase Git history.

Do not force-push or rewrite shared history without a coordinated
incident remediation plan.

## 9. Alternative mutation paths

- Limit mock cleanup commands to local/testing environments.
- Revoke customer tokens when eligible mock customers are deleted.
- Preserve existing database-name and mock eligibility checks.
- Block development seeders outside local/testing environments.
- Keep existing seed data behavior in allowed environments.

An environment label alone does not prove that the connected
database is disposable.

Successful deletion through the full mock:clean-china dataset
path still requires an isolated integration test.

Production reference data and initial administrator provisioning
must be redesigned and verified before deployment.

Do not use existing development seeders for production startup.

## 10. Verification evidence

| Check | Result |
| --- | --- |
| PHP runtime | 8.4.28 CLI |
| PHPUnit | 11.5.56 |
| Backend tests before HFL-05 | 152 |
| Backend assertions before HFL-05 | 427 |
| Backend tests after HFL-05 | 276 |
| Backend assertions after HFL-05 | 1788 |
| Additional backend tests | 124 |
| Frontend authentication tests | 10/10 passed |
| Final PHP syntax checks | 201 files passed |
| Private quarantine SHA-256 checks | 22/22 passed |
| Active database migrations | Unchanged |
| API routes | Unchanged |
| Smoke script syntax | Passed |
| Real database operations | None |

Backend tests ran in a disposable Docker container with
network disabled, no host mounts, synthetic credentials and
SQLite in-memory storage.

Real environment files, SQL backups, runtime uploads and
obsolete source copies were excluded from the test environment.

No live backend, external API or production database integration
is implied by these results.

## 11. Remaining release gates

- HFL-06: mock API protection and public test endpoint review.
- HFL-07: broader rate limiting and resource-abuse protection.
- HFL-08 to HFL-10: China configuration, queues and scheduler.
- HFL-11 to HFL-12: managed MySQL TLS, indexes, constraints,
  identifier uniqueness and transaction/concurrency validation.
- HFL-13 to HFL-14: query bounds, reports and pagination.
- HFL-15 to HFL-17: object storage and private document handling.
- HFL-18: secure initialization and migration/seed review.
- HFL-19 to HFL-20: documentation and deployment verification.
- HFL-21 to HFL-24: functional, security, performance and final
  production readiness testing.

Additional gates include legacy authentication compatibility,
customer scanning implementation, Flutter client compatibility,
historical secret exposure remediation, existing-token policy,
and end-to-end testing over HTTPS.

Review the permissions of sensitive finance and package actions,
unbounded list endpoints, imported customer identifiers,
legacy audit data and test-only data access before release.

## 12. Rollback and operational notes

Keep HFL-05 isolated on the production-readiness branch until
the remaining release gates have been reviewed.

No database schema change is introduced by HFL-05.
The deleted migration backup is not an active migration.

Review the eventual HFL-05 commit and use a coordinated code
rollback if necessary. Do not restore obsolete backup files
into the deployment context.

A code rollback cannot reverse password changes or token
revocation that may occur after a future deployment.

No real passwords, tokens, uploads or database records were
changed during the local HFL-05 verification.

Production status remains NO-GO.
