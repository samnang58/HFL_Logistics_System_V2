# HFL finance integrity phase 2

Candidate for the separate feature worktree. Never apply this migration to the
old hfl-local-data-v2 volume. No legacy import and no partner integration.

## Changes

- Five restrictive foreign keys: income-to-payment, invoice and customer,
  quotation-to-customer, and Telegram customer link-to-customer.
- Unique nullable income payment reference: one income per payment, unlimited
  independent income records with a NULL payment reference.
- MySQL income numeric references become nullable unsigned BIGINT matching
  parents. SQLite retains text references with canonical positive-ID checks.
- Reject historical orphan links, aliases, duplicate payments, inconsistent
  customer/invoice/amount/test classification before changing table definitions.
  The new constraints do not by themselves enforce all cross-table amount or
  ownership invariants. Payment posting remains transactional, and manual
  income creation validates exact customer IDs and DECIMAL(15,4) precision.
- Read-only `php artisan hfl:finance-integrity` reports aggregate link,
  balance, payment/receipt and timestamp screening results. Use in a consistent
  maintenance snapshot, alongside `php artisan hfl:cash-review`.
- Readiness verifies the new foreign keys and named unique index.
- Calendar dates from phase one remain unchanged. Timestamp strings are audited
  but not silently converted: date-only values, timezone offsets and China
  provider formats need a documented timezone/precision contract first.
  No timestamp DDL or timezone rewriting is included.

## Safety and release requirements

MySQL table-level DDL can partially commit. Back up and verify restore, rehearse
on a representative restored clone, quiesce writers, review privileges,
schema drift and all reporting differences before deployment. If any constraint
is already present the migration fails closed; diagnose partial DDL rather than
rerunning blindly. SQLite performs a transactional rebuild and checks
foreign-key/integrity results before commit. Preserve historical data. No
automatic cleanup, deduplication, financial repair or downgrade.
The rollback is intentionally blocked. Use a verified pre-migration snapshot
and compatible application code, only under an approved recovery procedure.

Synthetic rehearsals must verify SQLite and isolated MySQL, row and schema
equality across MySQL dump/restore, exact payment replay, independent incomes,
and invalid references/duplicates. Test real reporting, actual financial
reconciliation, timestamps and representative-scale load separately.
