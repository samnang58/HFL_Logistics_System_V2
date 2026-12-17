# Phase 2A — draft Customer ID review (not an ownership binding)

HFL Cambodia owns all customer identifiers. The YangCheng draft push contract includes shipping marks on the PackageMeasured event, not a confirmed customer ID on every event.

**Contract discrepancy:** the provider's illustrative marks value is HFL-A001. HFL's current customer creation rule accepts only uppercase alphanumeric identifiers of 3–20 characters, with a registered 2–8-character prefix and 1–12-character suffix. The dash is not accepted. Do not strip the dash, uppercase, trim, search by phone or username, or silently map an alias. This discrepancy must be clarified with YangCheng; the example is not necessarily real production data.

## Local review only

The new Artisan command lists at most 50 pending inbox events, or previews one encrypted event by its UUID. It is disabled by default (HFL_YC_CUSTOMER_REVIEW=false) and refuses production regardless of the flag. There is no public API route, scheduler, durable customer binding, customer creation/update, outbound synchronization, package creation or image transfer in this phase.

The reviewer decrypts the stored event, revalidates the draft JSON, and verifies its hash, event ID, type, version, time and pending state. Duplicate JSON object members, including encoded equivalent names, are now rejected both when receiving and reviewing. It does not use the raw body as a source of authorization.

For PackageMeasured, it checks exact marks syntax and a unique registered prefix, checks public customer_id AND customer_code for exact equality, refuses cross-column collisions (including username collisions), and requires the current HFL status Active. Collation-equivalent values do not count as exact. Results are possible candidates only, with approved=false in every result. The output includes the internal customer primary key and public ID only for an exact candidate; other results reveal no customer details. It contains no raw marks, names, contact information or credentials.

Other event types are reported as awaiting_measurement or waybill_review_required. No inference from a waybill or a container to a single customer is performed; multiple parcels, out-of-order events, changed marks and multiple containers require future review.

## Test and next steps

The existing synthetic production rehearsal exercises the review on SQLite and MySQL 8.4, including the provider's dashed example, valid exact matches, inconsistent IDs/codes, username-only matches, ambiguous cross-column matches, inactive users, missing/invalid prefixes, no-match, duplicate JSON, tampered events and disabled production. Synthetic customer rows roll back. The test verifies unchanged customer and inbox rows around each review batch. No actual client information or external YangCheng call is required.

Once YangCheng confirms whether marks contains the exact HFL-issued ID or a separately maintained shipping mark, agree on normalization/alias rules, ownership scope, ID changes/deactivation and historical reconciliation before recording any approved binding. Obtain the customer registration/update/deactivation API contract before enabling outbound exchange. An exact candidate is not permission to create or expose operational records.
