# HFL-06 - Mock China API Security

## Status

- Verification date: 2026-12-09
- Branch: fix/production-readiness
- Baseline commit: 57bcc0f
- Scope: local implementation and isolated security verification
- Production release decision: NO-GO

This document records the current Mock China API security policy.
It supersedes conflicting mock activation instructions in older
documentation. It does not certify overall production readiness.

## 1. Security findings

The original Mock WayBill implementation:

- Blocked production but did not explicitly allowlist environments.
- Used a nonempty hardcoded token fallback.
- Read environment variables directly at request time.
- Cast untrusted token input to a string.
- Used ordinary string comparison.
- Did not explicitly validate pagination and filter parameters.
- Used public SVG caching.
- Had no dedicated mock endpoint rate limits.

These issues have been addressed within the local HFL-06 scope.

## 2. Secure environment configuration

Configuration file:

    backend/config/china_mock.php

Safe default settings:

    CHINA_MOCK_ENABLED=false
    CHINA_MOCK_TOKEN=

Mock WayBill endpoints require all of the following:

- Application environment is local or testing.
- The enabled configuration value is boolean true.
- The configured token is a nonempty string.

Production, staging and other environments are denied.

For disposable development environments only, an operator may
explicitly enable the mock API and supply a unique random token.
Use a separate mock credential, never a real China API credential.

Do not enable the mock API against a real business database.

Configuration changes require appropriate Laravel cache lifecycle
management. Never build production configuration caches using
development environment settings.

Real environment files were not changed during HFL-06.

## 3. Mock WayBill token verification

Endpoint:

    POST /api/v1/mock-china/WayBill/QueryWayBillSpeed

The existing Token request field is preserved.

Security controls:

- Accept credentials from the request body, not the URL query.
- Support Form POST and JSON request bodies.
- Reject missing and non-string token values.
- Compare tokens using hash_equals.
- Do not use a hardcoded fallback credential.
- Return a generic authentication error.

For compatibility, invalid credentials retain HTTP 200 with
application-level JSON code 401 and an empty data array.

Clients must check the application-level response code.

The environment guard returns HTTP 404 when the mock API
is unavailable, subject to earlier middleware responses.

## 4. Request validation

Supported request parameters:

| Parameter | Validation |
| --- | --- |
| page | Integer, 1 to 1000000 |
| limit | Integer, 1 to 200 |
| InsideNO | Nullable string, maximum 255 characters |

Default pagination:

- page: 1
- limit: 100

Invalid request parameters return HTTP 422 with JSON code 422.

The existing successful WayBill response structure is preserved.
Out-of-range pagination is rejected instead of silently clamped.

## 5. SVG protection

Endpoint:

    GET /api/v1/mock-china/image/{n}.svg

The SVG endpoint requires the same environment opt-in and
configured-token availability checks as the query endpoint.

Response protection:

- Content-Type: image/svg+xml
- Cache-Control: private, no-store, max-age=0
- X-Content-Type-Options: nosniff

The SVG endpoint does not require a per-request token.
This is intentional for development image loading compatibility.

It must not be exposed as a public production image service.

## 6. Mock endpoint rate limiting

| Endpoint | Requests per minute |
| --- | --- |
| WayBill query | 60 |
| SVG image | 120 |

Independent throttle prefixes isolate the query and image quotas.

Failed token attempts consume the query quota.
Exceeding a quota returns HTTP 429.

For anonymous requests, limits use the Laravel request identity
based on client IP. Rate limits are provisional development values.

Because throttling precedes the controller guard, a disabled
endpoint may return HTTP 429 after its quota is exhausted
instead of HTTP 404.

The production cache backend, proxy IP handling and multi-worker
rate-limit persistence remain subject to HFL-07 verification.

## 7. Legacy staff mock endpoints

The seven legacy staff mock endpoints retain their existing
authentication and authorization requirements.

- Six read endpoints require china_sync.view.
- The sync endpoint requires china_sync.manage.
- Staff authentication and active-account checks remain required.
- Customer accounts cannot access staff mock endpoints.
- Legacy staff mock operations remain disabled.
- Explicit WayBill mock activation does not enable staff mock sync.

Tests verified disabled responses in production, staging,
local and testing environments.

Eight selected business tables remained unchanged.
No Laravel HTTP requests or queued jobs were dispatched in
the tested Super Admin disabled-response scenarios.

The tests do not establish that every database table is unchanged.
Normal audit logging may still occur.

## 8. Verification evidence

| Check | Result |
| --- | --- |
| PHP runtime | 8.4.28 CLI |
| PHPUnit | 11.5.56 |
| Backend tests before HFL-06 | 276 |
| Backend assertions before HFL-06 | 1788 |
| Backend tests after HFL-06 | 295 |
| Backend assertions after HFL-06 | 2731 |
| New backend tests | 19 |
| Public mock security tests | 15/15 passed |
| Public mock assertions | 832 |
| Staff mock security tests | 4/4 passed |
| Staff mock assertions | 111 |
| Staff permission regression | 76/76 passed |
| Frontend authentication tests | 10/10 passed |
| PHP syntax checks | 205 files passed |
| Config cache scenarios | 5/5 passed |
| Route cache compatibility | Passed |
| Private quarantine integrity | 22/22 passed |

All backend tests used a disposable Docker container with
network disabled, no host mounts, synthetic credentials,
SQLite in-memory database and array cache.

Configuration and route caching were tested inside the container.
The full PHPUnit regression ran after isolated caches were cleared.

No host Laravel cache commands were executed.
No real China API calls or real database operations occurred.

## 9. Changes intentionally excluded

HFL-06 does not modify:

- Active database migrations.
- Real ChinaWayBillService integration source.
- Legacy staff MockChinaApiController implementation.
- Real environment files.
- Real customer records, tokens, uploads or SQL backups.

## 10. Remaining release gates

- HFL-07: API rate-limit policy, persistence and proxy handling.
- HFL-08: real China API configuration and config-cache migration.
- HFL-09 and HFL-10: background jobs and scheduler.
- MySQL integration and concurrent-request validation.
- Production network and endpoint exposure verification.
- Laravel token input normalization and duplicate parameter review.
- MockProductImages console command safety review before use.
- Development environment and database isolation.
- Legacy mock documentation and deployment instructions review.
- Historical credential and SQL backup exposure remediation.

Removing the old fallback token from active source does not
remove it from historical Git commits.

Do not reuse historical mock credentials.
Do not rewrite or force-push shared history without a separately
coordinated incident remediation plan.

See docs/security/HFL_AUTHORIZATION_SECURITY.md for other unresolved
security and production release gates.

## 11. Rollback

Keep HFL-06 on the production-readiness branch until the full
production release review is complete.

No database schema changes are introduced by HFL-06.

If a future rollback is necessary, review the HFL-06 commit and
perform a coordinated code rollback. Do not re-enable legacy
mock endpoints or restore the previous fallback token.

Production status remains NO-GO.
