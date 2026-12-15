# China Waybill Detail — local pilot

Status: implementation candidate, restricted to local/testing. This is not an authorization for production or live end-to-end access.

The owner verified one provider-approved waybill with HTTP 200, matching identity, parcel count 1 and received count 1. The external contract observed was POST JSON to `https://ycserver.zq-zn.com/api/hfl/v1/waybills/detail`, with `Token` and `WaybillNumber`, returning `data.waybillNumber`, `data.parcelCount` and `data.receivedCount`. The provider's meaning of received count and cross-customer isolation remain unverified; do not use these counts to confirm physical warehouse receipt. Do not replace the legacy bulk China Sync integration.

## Pilot controls

- Local/testing environment only; feature disabled by default. Existing authenticated active Super Admin access required. Other staff and customer accounts denied. A dedicated named staff rate limiter uses explicit model identity (10 requests per minute), independent of legacy sync quotas. Only exact provider-approved waybills in the configured allowlist can be queried. Do not broaden the list until the provider confirms customer ownership and authorization rules. This is a single-customer pilot, not a customer-facing multi-tenant implementation.
- Backend endpoint: `GET /api/v1/china-waybill-detail?waybillNumber=...`. GET keeps the existing mutation audit middleware unchanged; HEAD is rejected before the provider call. Normal authentication and rate-limiter infrastructure may update token-use metadata or cache; this feature performs no package/database business writes. The waybill query parameter may appear in access logs; never put the provider token in this URL.
- The provider call uses a fixed HTTPS URL, JSON, one attempt, certificate verification, no redirects, explicit timeouts and bounded response-body parsing. Return only the validated identity/counts and calculated remaining count. Do not log provider request/response payloads or enable request tracing that captures the token.
- Frontend panel on China API Sync is visible only to Super Admin; submits only on explicit action. No automatic requests, no provider token, no persistence, no import, no changes to legacy sync actions. Labels are English in this initial pilot.

## Configuration (not activated by installation)

These variables belong only in a separately authorized isolated backend environment. Do not edit the original or production `.env`, put credentials in tracked files or browser variables, or reuse the legacy bulk API token.

```dotenv
CHINA_WAYBILL_DETAIL_ENABLED=false
CHINA_WAYBILL_DETAIL_TOKEN=
CHINA_WAYBILL_DETAIL_ALLOWED_WAYBILLS=
```

For a separately authorized live local test, enable only in the isolated environment and enter the provider-issued token through a local secret mechanism. Configure only provider-approved waybill identifiers. Keep the production gate blocked. Do not use a historic/default administrator password. Do not start real workers or schedulers. No database schema changes required.

## Test scope

Automated tests use synthetic fixtures and mocked provider HTTP, including permission checks, disabled state, allowlist, malformed data, upstream errors, redirects and transport failure. Offline build and test reports are outside the repository. Actual browser execution, live Laravel-to-provider integration, provider account isolation, and production compatibility remain outstanding; earlier repository restructuring evidence applies to its own checkpoint only. Remote push, merge and deployment remain blocked.
