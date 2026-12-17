# Phase 4A — query contract and private photo preparation

This phase prepares a **draft request builder and response validator**, NOT a live query transport. The partner draft specifies eight POST endpoints under /api/hfl/v1; the previously successful waybill-count test used ycserver.zq-zn.com. The same host is assumed for candidate requests only, until the partner verifies all seven other routes. The opaque provided Token is placed only in the JSON body. It is supplied by the caller, not stored, split, concatenated, guessed, logged, or embedded in a URL. The only HTTP calls in this patch are inside the synthetic test and intercepted by exact Laravel HTTP fakes, with stray requests prohibited. No controller, scheduled worker, network credential, or production switch is enabled.

## Eight draft queries

| Route | Identity | Response checks |
| --- | --- | --- |
| packages/receipt | ExpressNo | Exact tracking, distinct expressId, waiting vs China receipt time |
| waybills/detail | WaybillNumber | Exact waybill, nonnegative integer counts, received <= total |
| waybills/packages | WaybillNumber | ExpressData page, nullable measurement, unique volume ID, nullable express ID, numeric cm/kg/m3, explicit quantity |
| packages/photos | ExpressId | HTTPS URL array or empty array, exact configured approved hosts |
| waybills/containers | WaybillNumber | Unique container ID and insideNo within page; preserve suffix |
| containers/waybills | InsideNo | Exact request, unique returned waybill IDs within page |
| waybills/status | WaybillNumber | Provisional statusCode/statusName/occurredAt, optional echoed identity |
| waybills/tracking-events | WaybillNumber | Exact echoed waybill, unique event IDs, nondecreasing UTC |

Pagination uses PageSize 1–100 and opaque Cursor; nextCursor required for paginated responses, null is terminal. Reject immediate cursor repetition; no automatic pagination, cross-page deduplication or retry yet. Non-200 status, unknown response fields, malformed/duplicate-key JSON and responses over 1 MiB fail closed. Measurements can cover the whole waybill, not just the parcel page; no automatic attribution or totals. The latest-status draft lacks a complete response example; confirm exact fields/time, optional nulls, tracking source/tie-break, limits, quantity and error behavior before enabling. Result is always draftOnly=true, ownershipVerified=false. Photo and container responses may not echo the requested identity; server credential scoping is not independently proven. Confirm with a mixed-owner fixture.

## Private media preparation

Photo URLs must be HTTPS, have the exact explicitly approved hostname and no userinfo, explicit port, fragment or raw control characters. Signed query strings may exist and are kept out of object keys and logs. This checks syntax/allowlist only: fetch requires separate DNS/IP pinning, egress restrictions, no redirects, timeout/size checks and authorization; no downloader was added. Approved host list starts empty.

A photo draft service accepts bytes supplied by the caller, reuses the existing bounded GD decoding/resizing, and prepares JPEG variants: full (max 2400 px) and thumbnail (max 320 px). Full is a resized/re-encoded image, not a byte-for-byte original. Variant keys contain a domain-separated keyed express identifier and source-byte SHA-256, no raw customer ID, parcel ID, filename, URL, or Token. Same image for same exact parcel gives same versioned candidate path. The service only returns bytes and descriptors and does not fetch or store objects, assign package ownership, or expose a public gallery. The synthetic test writes to an isolated private temporary local disk to rehearse object naming, visibility, resize and integrity; no S3/R2/Spaces request. Real object storage, bucket access policies, media history/delete/replacement, authorized package binding, retry and repair, signed-view delivery, retention, original-image policy, and worker scheduling remain future steps.

Default configuration: HFL_YC_QUERY_REVIEW=false, HFL_YC_PHOTO_REVIEW=false, HFL_YC_PHOTO_HOSTS empty. Both services refuse production even if config flags are changed; production readiness also requires all defaults. Existing China and YangCheng receivers and old images remain unchanged.

Test markers: complete previous SQLite/MySQL receiver/review rehearsal plus HFL YANGCHENG QUERY AND PHOTO DRAFT PASS. New contract tests use synthetic responses only, not real provider compatibility or customer ownership tests.
