# HFL-07 - API Rate Limiting

## Status

- Verification date: 2026-12-09
- Branch: fix/production-readiness
- Baseline commit: c83ce73
- Scope: local implementation and isolated verification
- Production release decision: NO-GO

HFL-07 introduces separate login and operation rate-limit
policies while preserving the existing authorization rules.

## 1. Original findings

- Staff and customer login routes used unprefixed numeric throttles.
- Unrelated endpoints could share rate-limit buckets.
- Sensitive operations lacked dedicated rate limits.
- No application-specific named rate-limit policies were found.
- Effective production cache and proxy settings were unverified.

## 2. Login rate-limit policy

| Account type | Identifier and IP | Overall IP |
| --- | --- | --- |
| Staff | 5/minute | 20/minute |
| Customer | 5/minute | 20/minute |

Staff and customer quotas are independent.

Staff login supports the login field and legacy email field.
Customer login uses the username field.

Identifiers are normalized using trimming and lowercase conversion.
Malformed identifiers are handled without unsafe string casting.

HMAC-SHA256 protects generated limiter keys using the application key.
Passwords are not included in the limiter key.

Both successful and unsuccessful requests consume quota.

Exhausted quotas return HTTP 429 with Retry-After.

The overall IP allowance is higher than the old five-per-minute
numeric throttle to accommodate users sharing a network.
This is a provisional operational tradeoff.

## 3. Authenticated operation policies

All paths below are relative to /api/v1 unless otherwise stated.

| Operation | Requests/minute |
| --- | --- |
| Telegram admin link-code | 5 |
| Staff avatar uploads, both routes combined | 15 |
| Customer ID prefix creation | 10 |
| Partner customer codes and validation combined | 20 |
| Package China synchronization | 3 |
| China synchronization preview | 10 |
| Staff password reset | 5 |
| Customer avatar upload | 10 |
| Package image upload | 15 |
| Billing KHQR upload | 5 |
| Financial closing export | 10 |
| Financial closing and reopening combined | 10 |
| Invoice void | 10 |
| Payment creation | 30 |

Partner endpoints are under /api/partner/china.

Named operation policies use the authenticated model type
and Eloquent primary key instead of the bearer token.

Rotating tokens does not create a new account quota.

Existing authentication, account-state checks, permissions,
Super Admin requirements and partner authorization remain
responsible for controlling access to business operations.

The partner rate limiter does not replace partner role
or token-ability authorization.

## 4. Customer model compatibility

The initial numeric throttle candidate failed with:

    Customer::getAuthIdentifier() is undefined.

The failed candidate was not applied to the repository.

Customer extends an Eloquent base model and uses Sanctum tokens.
The corrected implementation uses named limiters and getKey()
without modifying the authentication models or controllers.

Wrong-account-type tests confirm rejection rather than
the previous HTTP 500 error on the tested authenticated routes.

## 5. Existing public route policies

| Endpoint | Requests/minute |
| --- | --- |
| Telegram webhook | 60 |
| Mock China WayBill query | 60 |
| Mock China SVG image | 120 |

Public numeric throttles retain independent prefixes.

The environment restrictions and token protections introduced
by HFL-06 remain unchanged.

See docs/security/HFL_MOCK_CHINA_SECURITY.md.

## 6. Policy coverage

- 2 named login policies.
- 14 named operation policies.
- 3 prefixed public numeric policies.
- 22 rate-limited route definitions.
- No numeric throttle remains on the inspected auth:sanctum routes.

The policy inventory was verified with cached Laravel routes.

This is targeted protection, not universal API rate limiting.
Other authenticated endpoints still require workload-specific
resource and abuse protection review.

## 7. Cache persistence

Three cache drivers were tested across separate PHP processes.

| Driver | Sixth staff request | Sixth customer request |
| --- | --- | --- |
| Array | HTTP 422 | HTTP 422 |
| File | HTTP 429 | HTTP 429 |
| Database (SQLite) | HTTP 429 | HTTP 429 |

HTTP 422 was the intentional missing-password validation response.

The first five requests returned HTTP 422 in each scenario.

All 42 request probes produced the expected responses.
Staff/customer and client-IP quota separation were verified.
No authentication tokens were issued.

The existing cache-table migration ran successfully in a
disposable SQLite database inside the test container.

Array cache is not suitable for persistent production limits.
File cache may be suitable for a single host, subject to
filesystem, concurrency and performance requirements.

A shared database cache is a provisional production candidate.
Redis may be evaluated if workload and infrastructure justify it.

The real cache driver and cache.limiter override must be
verified before deployment. Production cache configuration
was not modified.

## 8. Trusted proxy verification

Two temporary proxy configurations were tested:

- Existing default proxy configuration.
- An explicit synthetic trusted proxy with X-Forwarded-For.

Results:

- Default configuration: 2 tests, 79 assertions.
- Explicit trust configuration: 2 tests, 81 assertions.
- Existing login security regression: 10 tests, 187 assertions.

Tests verified direct header-spoofing rejection and the
expected client-IP quota behavior for the tested proxy chains.

Wildcard proxy trust was not used.

The synthetic address must never be copied into production
configuration as an actual trusted proxy.

The temporary tests and modified bootstrap configuration
were not applied to the repository.

Production Nginx, FastCGI, load balancer and trusted-proxy
settings remain pending verification.

Where Nginx passes the original client address directly through
FastCGI REMOTE_ADDR, additional Laravel proxy trust may not
be required. Determine the actual deployment topology first.

## 9. Final regression evidence

| Check | Result |
| --- | --- |
| PHP runtime | 8.4.28 CLI |
| PHPUnit | 11.5.56 |
| HFL-06 backend baseline | 295 tests, 2731 assertions |
| HFL-07 backend regression | 312 tests, 3078 assertions |
| New permanent security tests | 17 |
| Login security suite | 10 tests, 187 assertions |
| API rate-limit policy suite | 7 tests, 160 assertions |
| Mock security regression | 15 tests, 832 assertions |
| Staff permission regression | 76 tests, 1012 assertions |
| Partner API regression | 42 tests, 100 assertions |
| Frontend authentication | 10/10 passed |
| PHP syntax checks | 207 files passed |
| Named rate-limit policy registration | 16/16 verified |
| Protected route inventory | 22/22 verified |
| Config and route cache | Passed |
| Cross-process cache scenarios | 3/3 passed |
| Private source quarantine integrity | 22/22 passed |

All backend tests ran in isolated Docker containers
with no network access and no host mounts.

Synthetic credentials, SQLite and isolated cache stores were
used instead of production services.

The final regression used BCRYPT_ROUNDS=4 for testing speed.
This test-only value is not a production hashing recommendation.

Cached policy suites passed before isolated caches were cleared.
The full backend regression passed after clearing those caches.

No actual production load or concurrency benchmark was performed.

## 10. Remaining production release gates

- Select and verify a persistent production limiter cache.
- Verify cache schema, access, capacity and failure behavior.
- Test concurrent requests using the selected production cache.
- Verify actual Nginx/FastCGI and reverse-proxy client identity.
- Prevent untrusted direct access around production proxies.
- Validate provisional thresholds against business workloads.
- Review IPv6 and distributed brute-force protection.
- Review account aliases and identifier-level abuse across IPs.
- Test shared quota enforcement across endpoint pairs.
- Review broader API throttling and resource consumption.
- Verify frontend HTTP 429 handling beyond customer login.
- Add synchronization concurrency controls in HFL-09/HFL-10.
- Verify financial transaction and idempotency safety separately.
- Complete Managed MySQL integration and TLS verification.
- Remediate historical SQL backup and credential exposure.
- Review obsolete mock commands and activation documentation.

Rate limiting does not replace permission checks, transaction
safety, idempotency, concurrency locks or request-size limits.

Sequential SQLite and file-cache tests do not establish strict
quota enforcement under simultaneous distributed requests.

## 11. Change isolation and rollback

HFL-07 introduces no database schema changes.

Authentication models, controllers, active migrations,
production proxy settings and real environment files are unchanged.

The failed numeric throttle candidate was discarded.

The verified changes remain on the production-readiness branch
until the overall production release review is complete.

If rollback becomes necessary, review the security impact before
reverting the HFL-07 commit.

Do not merge, push or deploy automatically.

Production readiness remains NO-GO.
