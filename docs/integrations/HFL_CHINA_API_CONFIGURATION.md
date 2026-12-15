# HFL-08 - China WayBill API Configuration and Reliability

## Status

- Verification date: 2026-12-09
- Branch: fix/production-readiness
- Baseline commit: 9ed197e
- Scope: local implementation and isolated verification
- Production readiness: NO-GO

## 1. Original findings

The WayBill integration previously read environment variables
directly from services and controllers.

The initial line-based inventory found 23 runtime references.
Whole-file inspection identified one additional multiline
endpoint reference, making the correct total 24.

The failed first migration candidate was not applied.
The corrected migration passed isolated testing.

The old environment template included unused legacy keys,
a mock-mode default and a nonempty mock token.

The WayBill client also lacked explicit connection timeout,
retry policy and strict pagination completeness checks.

## 2. Central configuration

WayBill settings now reside in config/china_waybill.php.

| Environment key | Configuration entry | Default |
| --- | --- | --- |
| CHINA_API_MODE | mode | disabled |
| CHINA_API_URL | base_url | empty |
| CHINA_API_ENDPOINT | endpoint | /api/WayBill/QueryWayBillSpeed |
| CHINA_API_TOKEN | token | empty |
| CHINA_API_TIMEOUT | timeout | 60 |
| CHINA_API_MAX_ATTEMPTS | max_attempts | 1 |
| CHINA_API_PAGE_SIZE | page_size | 100 |
| CHINA_API_MAX_PAGES | max_pages | 500 |
| CHINA_API_FORM_NO | form_no | ty-sy |
| CHINA_API_STOCK_ID | stock_id | 1 |
| CHINA_API_DATE_RANGE | date_range | empty |
| CHINA_API_IMAGE_BASE | image_base | empty |

Six existing container defaults are preserved:

- CHINA_DEFAULT_CONTAINER_TYPE: 40HQ
- CHINA_DEFAULT_SHIPPING_MODE: SEA
- CHINA_DEFAULT_ORIGIN: China
- CHINA_DEFAULT_DESTINATION: Cambodia
- CHINA_DEFAULT_LOCATION: China Warehouse
- CHINA_DEFAULT_CONTAINER_STATUS: Loading

These values are grouped under china_waybill.defaults.

Runtime references were migrated as follows:

| Source | References |
| --- | --- |
| ChinaWayBillService | 12 |
| ChinaSyncController | 5 |
| PackageController | 6 |
| DashboardController | 1 |
| Total | 24 |

The dashboard now normalizes its mode to real or disabled.

## 3. Environment template and compatibility

The canonical China-related template contains 25 keys.

Three unused legacy keys were removed:

- CHINA_PACKAGE_API_URL
- CHINA_PACKAGE_API_TOKEN
- CHINA_PACKAGE_API_TIMEOUT

No automatic legacy credential fallback was added.

Real environment files were not modified.

Production configuration must be reconciled manually using
the canonical keys, including any duplicated definitions.

Review older deployment documentation and template comments
before enabling the integration.

Config cache contains resolved credentials and must remain
private and excluded from source control.

## 4. Independent safety flags

The following integration boundaries remain independent:

- CHINA_API_MODE=disabled
- CHINA_MOCK_ENABLED=false
- HFL_CHINA_SYNC_ENABLED=false
- CHINA_CUSTOMER_SYNC_ENABLED=false

ERPNext integration settings were not changed.

Real-mode preview access and package synchronization are
separate capabilities. Real mode alone does not enable
package synchronization.

Mock API production restrictions from HFL-06 remain intact.
Rate-limit policies from HFL-07 remain intact.

## 5. HTTP transport security

The existing POST Form request and Token field are preserved.

- HTTPS is required.
- Base URLs containing embedded credentials, queries or
  fragments are rejected.
- The endpoint must be a permitted relative path.
- Redirect following is disabled.
- Request timeout is bounded to 1-60 seconds.
- Connection timeout is bounded by the request timeout,
  with a maximum of 10 seconds.
- Non-success HTTP responses are rejected.
- Raw upstream failure messages are not returned.
- Connection failures use a sanitized exception message.

The HTTPS requirement and stricter endpoint format are
intentional compatibility changes.

The actual provider URL and TLS support remain unverified.

URL validation alone is not comprehensive SSRF protection.
Production DNS, outbound network access and certificate
validation still require verification.

## 6. Bounded retry policy

Automatic retries remain disabled by default.

CHINA_API_MAX_ATTEMPTS=1 permits one total request attempt.

If explicitly configured to permit retries:

- Maximum two total attempts.
- Retry delay: 200 milliseconds.
- Retryable HTTP responses: 502, 503 and 504.
- Connection failures may be retried.
- Authentication failures and HTTP 429 are not retried.
- Application-level provider errors are not retried.

The provider must confirm that the POST query is safe to
repeat before enabling a second attempt.

HTTP Fake tests verify application-level retry behavior.
Actual network timing and provider behavior remain untested.

## 7. Pagination completeness

Bulk queries use 20-200 records per page.

The page limit is bounded to 1-500 pages.

The queryAll result preserves the existing rows, count and
pages structure on successful completion.

Malformed record lists and invalid counts are rejected.

If the provider reports a count:

- The reported count must remain consistent when supplied.
- Received records must not exceed the reported count.
- A short page with missing records is rejected.

A full final page without evidence of completion fails
rather than returning a known truncated result.

Both data and packages response keys remain supported.

This policy assumes count represents the total number of
records matching the query. Provider confirmation is required.

Count checks do not prove record uniqueness or stable ordering.
Without a count, a short page is treated as completion.

The page cap is not an overall execution deadline.
Up to 100,000 rows may still be accumulated in memory.

## 8. Controller validation and error handling

Preview validation:

- limit: integer from 1 to 100, default 20
- inside_no: nullable string, maximum 255 characters
- date_from and date_to: nullable YYYY-MM-DD

Package synchronization uses the same filter validation,
without the preview limit field.

Reversed date ranges are rejected.

| Condition | HTTP status |
| --- | --- |
| Disabled integration | 503 |
| Invalid input | 422 |
| Handled preview failure | 502 |
| Package synchronization failure | 422 |
| Existing successful or partial import | 200 |

Raw exception messages were removed from the modified
package synchronization responses and log-writing paths.

Individual row failures use a generic error message.

Existing successful response and partial import semantics
remain unchanged.

Historical logs were not sanitized or deleted.

Structured diagnostic logging, row-level transaction safety,
unexpected exception handling and successful upstream
response field allowlisting require further review.

## 9. Frontend compatibility

Static inspection confirmed that:

- chinaSyncApi.js uses the existing status, preview, run
  and logs endpoints.
- packageApiService.js sends an empty object for package sync.
- ChinaApiSync.jsx uses inside_no, date_from and date_to.

The source snippets do not establish complete date input
compatibility or successful error presentation.

The visible Sync completed message does not include the
failed-row count in the inspected snippet.

Partial success presentation and asynchronous progress
handling should be addressed in HFL-09.

Frontend authentication tests passed, but these do not
constitute China integration browser E2E tests.

No frontend source was changed in HFL-08.

## 10. Verification evidence

| Check | Verified result |
| --- | --- |
| PHP runtime | 8.4.28 CLI |
| PHPUnit | 11.5.56 |
| HFL-07 baseline | 312 tests, 3078 assertions |
| Configuration tests | 5 tests, 19 assertions |
| HTTP security tests | 7 tests, 69 assertions |
| Reliability tests | 13 tests, 44 assertions |
| Controller security tests | 8 tests, 58 assertions |
| New permanent tests | 33 tests, 190 assertions |
| Existing WayBill import regression | 1 test, 17 assertions |
| Full backend regression | 345 tests, 3268 assertions |
| Frontend authentication | 10/10 passed |
| PHP syntax | 212 files passed |
| Configuration scenarios from HFL-08B | 5/5 passed |
| Final cached HFL-08 test suites | 33/33 passed |
| Final cached integration scenarios | 2/2 passed |
| Canonical template keys | 25/25 verified |
| Runtime China env references | 0 |
| Private quarantine integrity | 22/22 passed |

Backend tests ran in disposable Docker containers with
no network access and no host mounts.

Synthetic credentials, HTTP Fake responses and SQLite
in-memory databases were used.

The final regression used test-only BCRYPT_ROUNDS=4.

Configuration and route caching were tested in isolation.
The synthetic cached query completed two pages containing
21 records without runtime environment credentials.

No real China API request was performed.

## 11. Remaining production release gates

- Confirm the real provider HTTPS endpoint and TLS trust.
- Confirm authentication, request and response contracts.
- Verify count semantics, pagination ordering and uniqueness.
- Confirm POST retry safety before enabling automatic retry.
- Verify real workload timeout and response-size requirements.
- Add background jobs and synchronization locks in HFL-09.
- Add worker and scheduler safeguards in HFL-10.
- Review partial import integrity and idempotency.
- Review raw successful preview data and historical logs.
- Review china:test diagnostic output and CLI input bounds.
- Verify image URL trust and storage behavior.
- Complete frontend China integration E2E testing.
- Verify production cache and proxy configuration.
- Complete managed MySQL TLS and integration testing.
- Remediate historical SQL backup and credential exposure.

Do not enable production synchronization before these gates
and the overall release review have been completed.

## 12. Change isolation and rollback

HFL-08 introduces no database schema changes.

Real environment files, authentication models, queue jobs,
routes and existing integration configuration are unchanged.

The local SQL backup and private quarantine are preserved.

If rollback is required, review the loss of HTTP security
and configuration protections before reverting this commit.

Do not merge, push or deploy automatically.

Production readiness remains NO-GO.
