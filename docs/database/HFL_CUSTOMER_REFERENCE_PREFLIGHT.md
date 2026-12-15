# Customer reference preflight (V2.5.1)

> Repository relocation note (2026-12-15): the original technical text below is retained. Paths and working-directory assumptions may reflect the original checkpoint. The current frontend application root is `frontend/`; the backend remains `backend/`. Validate instructions against the current release runbook and isolated environment before use. This relocation does not authorize operational commands or deployment.

**NO-GO for populated legacy upgrades until reviewed and rehearsed.**

The historical migration `2026_09_22_110000_standardize_hfl_customer_ids`
changes customer IDs to temporary IDs, but does not move the references in
other tables to those temporary IDs before the final update. A previously
applied migration must not be rerun, and a pending migration must not be run
on populated data without a reviewed correction plan.

This patch deliberately does not change the historical migration, repair data,
or change release admission. It adds a read-only CLI diagnostic. Run only on
an explicitly approved isolated copy with a read-only database account and
`APP_ENV=staging` (or local/testing). Verify the connection out of band; the
flag and environment check cannot prove isolation.

    php artisan hfl:customer-integrity --isolated-copy

The command checks migration history, invalid/temporary customer IDs,
duplicates under the database collation, and exact nonempty references in
packages, quotations, invoices, payments and incomes. Notifications and
deliveries are checked when the column exists. The command emits counts only,
uses a nonzero exit code on findings or unsupported/missing required schema,
and performs no writes. Optional null/empty references are not checked.

A successful result is NOT proof of correct historical ownership: a wrong
customer ID may still exist in the customer table. Other tables, JSON
references and external IDs are outside this check. No automated repair or
renumbering is provided. Do not bypass the migration warning.

Required follow-up: obtain approval for a sanitized staging copy; reconcile
against an independently trusted old-ID to new-ID mapping, rehearse a
reviewed migration on a restored copy with before/after integrity counts,
verify financial balances and ownership, then rehearse backup/restore and
rollback. The preflight must be used before admitting a populated upgrade.
Fresh synthetic installations must be tested separately. No production
connection or migration is authorized by this document.
