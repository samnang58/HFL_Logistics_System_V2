# Phase 3A — indexed draft logistics review

Base: Phase 2A customer review. This phase prepares relationships for inspection without creating or changing HFL Customers, Packages, Containers, Shipments, Finance, tracking or Telegram records. Receiving and review remain local/testing-only, off by default, and blocked in production.

## Reference index

A new additive migration creates hfl_yangcheng_event_refs with a restrictive foreign key to the encrypted inbox, unique (inbox_id, kind, ref_key), and an indexed (kind, ref_key, inbox_id) lookup. For each *new* received event, the encrypted body and its references are written atomically in the same transaction. References use a domain-separated HMAC keyed by Laravel's app key, rather than plaintext parcel, waybill or container numbers. Identical retries still return the original ACK; index failure rolls back a new inbox row. Existing inbox events and domain records are not modified by migration. No automatic key rotation, backfill or bulk import is implemented yet. An old unindexed event or changed index-key tag causes review to stop, rather than silently exclude history. Missing/mismatched references on any retrieved event also stop review. A full consistency/backfill protocol is required before real operation (a lost sole lookup row cannot necessarily be discovered by a keyed query alone).

## Local draft projection

The CLI hfl:yangcheng-logistics-review takes one exact waybill number. It is available only in local/testing with HFL_YC_LOGISTICS_REVIEW=true and no operational caller; production cannot enable it. It reads the indexed event set in a bounded transaction (96 events, 2 MiB decoded bodies, 50 parcels, 20 distinct containers maximum). Larger cases stop rather than return a partial authoritative result. It does not query the partner.

- WaybillParcelsLinked is a full parcel snapshot. Accept identical/reordered evidence; flag differing sets, do not pick membership. Link measurements, receipt and photo notifications by exact expressId, never by a tracking number or fuzzy customer identity; preserve leading zeros. Flag an express ID seen on multiple waybills.
- Multiple distinct container links per waybill and a shared container across different waybills are permitted. Conflicting ID/insideNo observations are flagged. Internal container suffixes remain unchanged. The event does not identify which parcel occupies which container; no such allocation is inferred.
- China warehouse receipt evidence is NOT Cambodia receipt. Absence of a receipt is not proof of non-receipt. Different receipt numbers/times require review.
- The latest observed measurement by event UTC time is a draft observation, not a billing measurement. Ties with conflicting values, or changed marks, suppress it. No quantity, total CBM, gross/net distinction, price or ETA is inferred. Report only explicit cm/kg/m3 fields. No provider status code is mapped to HFL status until the dictionary is confirmed; repeated tracking identity conflicts suppress the draft timeline. Photo notifications are not image counts and are not downloads.
- Output is always approved=false, customerBinding=unconfirmed, eta=null. No marks, goods name, credentials or personal contact fields are returned. IDs may be sensitive: keep the CLI output private.

## Verification

The synthetic production rehearsal runs the complete Phase 1/2A checks plus SQLite/MySQL 8.4 draft projection, index uniqueness and transaction rollback, out-of-order receipt/measurement, multi-parcel and multi-container cases, shared container, exact IDs, conflicting snapshots, cross-waybill parcel conflict, changed marks, status conflicts, missing/incomplete index, read-only preview and unchanged business counts. The test fixture includes deliberate conflicts. The tests exercise synthetic data only; they do not approve the partner contract or deploy this feature.

Before activating a worker: confirm actual marks/Customer ID, authoritative amendments/reassignment and cancellation semantics, measurement quantities and units, ETA source and status dictionary; prepare query/backfill and index reconciliation, privacy/retention policy, durable ownership/authorization model and real staging tests. Private media ingestion remains separate.
