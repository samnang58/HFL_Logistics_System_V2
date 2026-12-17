# YangCheng receiving interface — Phase 1 (draft)

HFL Cambodia owns customer identities. YangCheng owns its logistics event data. The partner's draft v0.1 describes a push interface as well as customer-scoped read APIs. This change implements **only an isolated, local/testing receiver**. No partner credentials are required for the synthetic rehearsal. No production endpoint is available, and this is not authorization to deploy or accept real customer data.

## Proposed HTTP contract

- `POST /api/v1/yangcheng/events`, `Content-Type: application/json`, dedicated Bearer token.
- Local testing uses a new randomly generated 32-byte hexadecimal secret; this is a provisional format, not the approved production authentication protocol. Never reuse the detail query token, staff token, or legacy exchange secret. Do not commit credentials or send them in query strings.
- Default: `HFL_YC_RECEIVE_ENABLED=false`, `HFL_YC_INBOUND_TOKEN=`. Production fails closed in both Nginx and Laravel, and readiness requires these defaults.
- A valid event must follow the draft envelope (`schemaVersion`, `eventId`, `eventType`, `occurredAt`, `payload`, and `waybillNumber` for applicable waybill-level events).
- HTTP 200 with `success: true` and matching `eventId` means only that the original event is durably staged. It does not mean a package, container, invoice or delivery has been updated. Identical retries receive the same ACK. Same ID but a different raw body receives 409. Invalid input receives 400, missing/wrong credentials 401, oversized body 413, rate limit 429, unavailable storage 503, and disabled receiver 404. Ask YangCheng to confirm its retry/error contract.
- Each event is encrypted with the Laravel application key in a new `hfl_yangcheng_inbox` table. The event ID has a unique constraint; state is initially `pending_review`. Event time is normalized to UTC with microseconds. The SHA-256 of the original body is used for exact-byte replay comparison. Normal audit middleware records request metadata, not the payload or bearer.
- Provisional bounds: 256 KiB, 500 parcels in an event, 30 requests/minute/IP, strict known fields, lowercase UUIDs and string identifiers. Confirm legitimate payload sizes, optional fields, numeric representations, timestamp precision and retry rates before enabling. PHP's JSON decoder alone does not reject duplicate object member names; Phase 2A adds a separate strict duplicate-member check. Runtime and partner interoperability testing remain production requirements.

## Draft event types staged

| Event | Data staged (not imported) |
| --- | --- |
| WarehouseReceived | Express ID, express number, China receipt status and time |
| WaybillParcelsLinked | Waybill number and parcel IDs/numbers |
| PackageMeasured | Express ID, marks, names, dimensions, weight, volume |
| PackagePhotoChanged | Express ID, notification only (no photo URL assumed) |
| WaybillContainerLinked | Waybill number, container ID, complete inside number |
| LogisticsStatusChanged | Waybill number, tracking event ID, status code/name and optional location/remarks |

The receiver accepts out-of-order delivery for staging. It does not infer customer identity, change package status, call the vendor, transfer photos, or schedule notifications. The older HFL China receiver remains separate and disabled.

## Verification and follow-up

Run the production rehearsal on Docker Desktop with synthetic SQLite and fresh MySQL 8.4/TLS. Includes six event types, zero-preserving identifiers, Unicode suffix, exact ACK, validation, authentication, encryption, replay/conflict, rate limiting, unavailable storage, unchanged business tables, and blocked production HTTP POST. Only the rehearsal's disposable database/containers are used.

Next phase: get explicit confirmation of the customer create/update/deactivate interface and whether `marks` is the exact HFL Customer ID; map express and waybill IDs without silently merging records; implement review for unmatched customers and out-of-order events; confirm quantity, unit, container relinking, ETA and status rules; retrieve photo lists through the authorized query API and transfer to private HFL object storage; confirm credentials, retry behavior, photo expiry and a historical backfill plan. Before exposing the receiver, verify duplicate JSON keys, request limits, rate limits and credential rotation, production backup/restore, and real partner staging tests. Never auto-create HFL customers from untrusted marks. Keep application encryption keys outside GitHub and include them in controlled disaster-recovery procedures.
