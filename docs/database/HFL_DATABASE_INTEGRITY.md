# HFL-12 Database Integrity and Index Security

## Verified local implementation

- 473 backend tests and 4,856 assertions passed.
- 72 migrations applied on isolated MySQL 8.4.
- Customer ID and username uniqueness constraints.
- Five package, tracking and legacy timeline indexes.
- Invoice customer/date and payment customer/date indexes.
- Payment invoice reference lookup index.
- Exact string and byte-level identifier comparisons.
- Three restrictive financial actor foreign keys.
- Orphan preflight rejection.
- Migration rollback and reapply verified.
- Existing synthetic records and unrelated constraints preserved.
- Historical tracked migrations unchanged.

## Migration safety

Never apply these migrations to a live database without an
approved backup, restore rehearsal, maintenance plan and
preflight review on a representative staging copy.

Do not automatically delete, merge, renumber or reassign
duplicate customers or orphaned financial records.

Financial actor foreign keys use RESTRICT instead of CASCADE.
Preserve historical financial records.

Tracking lookups use canonical package database identifiers.
Tracking-number-only fallback is intentionally excluded.
Legacy event visibility must be reconciled before release.

## Remaining release blockers

- Validate production customer duplicates, cross-field
  identifier collisions and concurrent identity writes.
- Review reverse invoice/payment lookups and income relationships
  for noncanonical string identifiers and incorrect associations.
- Resolve package pricing_type nullability compatibility.
- Review remaining legacy references and orphan records.
- Verify customer identifier update propagation.
- Verify endpoint-level customer and package isolation.
- Review duplicate package lookup ambiguity.
- Confirm production migration duration, locking and rollback.

The notification composite index is deferred because MySQL
replaced its existing supporting foreign-key index during testing.

Carry these open items into HFL-13, HFL-18 and the final release
audit. They are not accepted or waived by this checkpoint.

## Evidence

Local private verification directories:
- final-integrity-batch.4dmrll
- final-mysql-r1.dpqiq8
- finance-revised.afZCn1
- tracking-mysql.9a2xEy

All tests used disposable databases and synthetic records.
No live database was accessed or migrated.

## Status

Verified local implementation checkpoint.
Full production readiness remains NO-GO.
