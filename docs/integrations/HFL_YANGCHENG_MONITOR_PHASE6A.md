# YangCheng Phase 6A — staff-only draft monitor

The China API Sync page gains a separate YangCheng read-only panel.
The existing HFL China sync workflow is not modified.

- GET /api/v1/china-sync/yangcheng-monitor; no write or retry endpoints.
- Requires a normal authenticated active staff account with explicit
  `china_sync.view` (or Super Admin). Customer accounts, inactive staff,
  unprivileged users and scoped partner tokens are denied. Resolved non-staff
  bearer owners are rejected by the existing global token boundary before
  staff authentication and throttling, specifically on the monitor route.
- Default off: `HFL_YC_MONITOR_ENABLED=false`. Only local/testing application
  environments can enable it. Production Nginx rejects the route regardless of
  configuration; deployment readiness checks that the flag is off.
- Global draft total by accepted event type and pending review, photo-job total
  by state, missing photo-job count, expired/missing processing leases, and
  retries due. Recent list bounded to 20 newest job IDs. A retry due is an
  observation, not execution. "Fixture ready" means preparation succeeded in
  the synthetic photo worker, not that a real cloud object is available.
- The summary never decrypts events, selects manifests, queries provider APIs,
  or accesses storage. Output includes only counts, server snapshot time,
  internal job references, attempts, approved state/error labels, and
  boolean review indicators. Unknown state/error strings are mapped to "other".
- No browser caching, no automatic polling, no operator mutation controls.
  Refresh validates count consistency and response shape, hides when denied or
  disabled, and clears stale data when a request starts or fails.

No additive schema migration is needed; this reads Phase 1/5A tables.
A missing table returns a generic 503 rather than fake zero totals. An older
local database must not be silently migrated; use an isolated rehearsal.

The full-history aggregate is intentionally restricted to draft review. Before
a production monitor is approved, measure production-size queries and add
indexed/rollup summaries as appropriate. A refresh is rate-limited, but runtime
and concurrency/load benchmarks remain future work. No private cloud or live
provider integration is activated.

## Rehearsal

Both fresh SQLite and MySQL fixtures use actual staff/customer/partner tokens
through the HTTP kernel. Tests cover explicit permissions, inactive/guest/
customer/partner/scoped denial, flag and environment checks, no-store,
revoked permissions/tokens, aggregate reconciliation, missing jobs, lease/retry
indicators, 20-row cap, unknown state/error redaction, and unchanged operational
and job records. Sanctum's normal token last-used metadata may change inside the
rolled-back test transaction. Browser rendering is built in the Docker web
image; Node tests exercise response validation, not an interactive browser.

Expected:
`HFL YANGCHENG SQLITE MONITOR PASS`,
`HFL YANGCHENG MYSQL MONITOR PASS`.
Production synthetic health checks require 404 even for an authenticated admin.
