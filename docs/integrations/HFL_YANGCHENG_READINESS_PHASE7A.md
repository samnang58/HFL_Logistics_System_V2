# YangCheng integration review and readiness — Phase 7A

Reviewed against the supplied bilingual YangCheng × HFL Logistics API draft
(revised document received from YangCheng on 17 December 2026), and the HFL
Phase 1–6A development branch. The draft is not a final approved production
contract. The only confirmed real query result reported by HFL IT is a
successful authorized waybill detail request returning waybill number, parcel
count and received count. Other route behavior is validated on fixtures only.

## Contract and data mapping

| Item | Current HFL preparation | Still required |
| --- | --- | --- |
| HFL-owned Customer ID | Exact active customer/code and registered prefix candidate lookup; no account creation from provider events | Provider confirms exact `marks` semantics (example HFL-A001 differs from local alphanumeric ID), scoped token issuance and lifecycle |
| Customer export to YangCheng | Existing generic customer exchange not activated or approved for this provider | Registration/update/deactivation endpoint, request/ACK, uniqueness, authorization and retry semantics |
| `WarehouseReceived` | Encrypted event, exact string `expressId` and `expressNo`, observed China receipt | Confirm partial arrival, duplicate tracking across records and timing; not a Cambodia receipt |
| `WaybillParcelsLinked` | Full snapshot review; multiple parcels, exact string references | Confirm amendments, cancellations, moves between waybills and snapshot precedence |
| `PackageMeasured` | Observation of marks, goods category/name and explicit cm/kg/m3 values | Confirm ownership, net/gross, rounding, quantities and corrections; not billing values |
| `PackagePhotoChanged` | One durable draft photo job per event, synthetic query/variants/retry | Confirm authorized photo fetch, host list, URL lifetime, deletion/replacement, retention and access |
| `WaybillContainerLinked` | Exact container ID and full insideNo; many-to-many evidence | Confirm unloading/reassignment and allocation; no parcel-to-container inference |
| `LogisticsStatusChanged` | Raw tracking observation, ordered review; no automatic local status changes | Complete status code dictionary, ordering/revision semantics, ETA field/source |
| Query APIs | 8 request/response draft validators, fixture tests | Actual scoped credentials and staging test of each route, cross-customer isolation, cursor and failure handling |

The eight queries use POST under the supplied YangCheng query base. Authentication
is a customer-scoped opaque body Token; keep it out of Git, console output, URL,
frontend and browser preview. The provider draft states that scoped credentials
must filter queries to the associated HFL customer. This is a claim to test,
not permission to use one token across all customers. The photo response lists
URLs, not binary contents. HFL draft receiver is a separate POST
`/api/v1/yangcheng/events`, with a proposed dedicated bearer, durable
eventId ACK and duplicate/conflict handling. It is disabled in production; no
reachable production receiving URL has been assigned.

No automatic Customer/Package/Container creation, ownership association,
payment/CBM billing, status mapping, ETA calculation or notification from these
draft events is approved. Existing generic integrations remain separate.

## New local integrity audit

`hfl:yangcheng-integrity-audit` is an opt-in local/testing CLI, off by default.
It scans all draft events within a hard limit of 250 and 8 MiB ciphertext, not
an index sample, so it can find an event whose only reference disappeared.
Verifies encrypted event hash and metadata, active key tag, exact derived
reference set, missing/unexpected photo job and orphan references/jobs.
No repair, import, outbound call, secret or raw identifiers. Returns a counts
summary and `activation_allowed:false` even for consistent drafts.
Empty/oversized/incomplete/inconsistent drafts do not return a successful exit.
The audit doesn't validate source business facts, approved customer ownership,
all photo bytes, historical completeness outside the draft or performance at
production scale. Key rotation and historical backfill remain separate tasks.

The test validates both SQLite and MySQL with synthetic data: clean draft,
missing sole lookup/extra lookup, tampered body, stale key tag, wrong/missing
job, scan cap, empty state, read-only behavior and rollback. This is not a live
database audit.

## Browser-only preview

The separate Phase 7A kit's preview mode exports the pinned candidate to a new
temporary directory, installs the locked frontend dependencies there, builds
a standalone harness importing the actual YangChengMonitor React component,
and serves the compiled static page on a random localhost port. It has no
backend, uses no existing credentials, never starts Docker or existing HFL,
and intercepts all application fetches. Browser content policy blocks network
connections. It automatically checks populated dashboard, refresh error, empty
state, denied/disabled view and invalid totals and displays the result; scenario
buttons allow manual checking. This only proves fixture rendering, not live
staging, and requires the user's browser to execute the checks.

## Release blockers / acceptance checklist

- [ ] Obtain final customer registration/update/deactivation API and exact
  marks-to-Customer-ID contract from YangCheng.
- [ ] Confirm partner authentication, scope, rate/size limits, source IP policy,
  event replay/backfill and acknowledgement contract.
- [ ] Approve mapping of amendments, multi-parcel/multi-container, measurement
  and status codes, Cambodia arrival and ETA authority.
- [ ] Set up a separate staging endpoint and privately provision secrets.
- [ ] Test all eight real query routes and six event types with permitted test
  identities; prove another customer's parcel and mixed-container waybills
  cannot be retrieved. Test retry/out-of-order/conflicting cases and recovery.
- [ ] Implement reviewed durable ownership/binding and operational imports only
  after approval; validate conflict and reconciliation paths.
- [ ] Select HFL-owned private object storage, enforce least-privilege policies,
  verify streaming limits/SSRF protection, signed URLs, retention/deletion,
  failure recovery, quotas and backup/restore for image metadata.
- [ ] Choose production server/domain/TLS and MySQL, prepare tested encrypted
  backup and restore of the actual intended schema/data on staging; preserve
  APP_KEY under the agreed key management procedure.
- [ ] Review workers and polling/load, migrations, release/rollback, health,
  alerting, staff scope, access and retention.
- [ ] Written HFL and partner approval. Only then enable the relevant feature
  flags and staged deployment after end-to-end smoke tests.

Phase 7A is a preparation milestone, not release authorization. Do not merge,
deploy or enable live connectivity solely because the synthetic audit passes.
