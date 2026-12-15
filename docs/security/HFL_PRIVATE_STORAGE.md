# HFL private storage local checkpoint

- S3 adapter and Carbon security update verified on PHP 8.4; prior candidate Composer audit clean.
- New invoice-document endpoints use staff authentication and explicit invoice permissions, scoped document IDs and private disks.
- Downloads verify size and SHA-256 before sending any bytes. PDF size limit 10 MiB.
- Disposable MySQL verifies metadata foreign keys, orphan rejection, rollback guard and empty-table rollback/reapply.
- Production document access is deliberately blocked in code pending approved malware scanning and operational readiness. Do not remove the guard simply to enable the feature.
- Existing public photos, customer avatars, private staff avatars and QR files retain their current storage behavior. No existing files were moved or deleted.
- File inventory is not an approved migration mapping; review source ownership, classification, backup exclusions, destination keys, checksum verification and access cutover before copying any real file.
- Real Spaces credentials, endpoint, bucket privacy, IAM, storage failures, orphan reconciliation, malware scanning, retention policy, frontend workflow and actual file migration remain release gates.
- Do not publish invoices or bills via public URLs. Invoice access currently follows existing staff-wide invoice permissions, not a per-customer staff assignment policy.
- Composer lock changed; the live local vendor directory was not updated. Install the exact lock in an approved deployment/staging environment and repeat audit before release.

Local checkpoint only; production remains NO-GO.
