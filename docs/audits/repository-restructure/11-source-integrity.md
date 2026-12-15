# Source Integrity

> Local relocation of the two reviewed historical documents: `PHASE2_PACKAGE_WAREHOUSE_SCAN.md` -> `docs/business/PHASE2_PACKAGE_WAREHOUSE_SCAN.md`; `docs/STEP8_E2E_TEST_REPORT.md` -> `docs/development/STEP8_E2E_TEST_REPORT.md`. 217 total physical moves (159 frontend, 57 documentation, 1 utility); 606 tracked entries, 23 audits retained. Original document text preserved with historical safety notes. High-priority three test blobs match the reviewed source. Phase 2 assignment is a placeholder; Step 8 assignment has placeholder/default shape, no exact literal found in tracked non-Markdown text; live credential validity and production configuration remain unverified. Local heuristic security scan at `28fe35df6eb8e68512cf91638540159cbaa7b1c7`: 142 reachable commits, 1096 text blobs, 4 excluded binary blobs, 89 current and 101 historical-only flagged blobs; further classification required. Runtime evidence remains PASS in prior tested scope; browser BLOCKED (0/5), live E2E NOT RUN, deployment UNVERIFIED, remote gate BLOCKED.

## Latest runtime verification — bbe39b5

Tested source checkpoint `bbe39b51b3d2ff6a9a7deff1d981ea7ee830795c`. Local evidence: `offline-runtime-48jxid_3/results.json` (SHA-256 `7da6f4aa13d887feee0b1d89c109bc2f47ac1d58802addaba52b7cb72f1fe7ca`). Evidence is local and not a signed attestation. No raw logs or package archives are committed.

Original and migrated application Git blobs and modes matched. No application source changes. Both isolated Linux ARM64 Node.js 24.24.0 Vite builds exited 0. Each generated 105 files; relative output paths and SHA-256 hashes match exactly. Synthetic API URL only; browser smoke NOT RUN. Both isolated PHP 8.4.28 / SQLite in-memory PHPUnit runs exited 0: 598 tests and 5,649 assertions each; summaries MATCH. 317 tracked backend inputs including manifests; 37 non-allowlisted entries omitted. This is not production MySQL, API integration or full browser verification.

## Earlier evidence (superseded where runtime status differs)

## Latest verification — 5fe14e6591ec53dedf5c5396b2d6999a908370af

579 original paths mapped, 545 identical blobs and 34 changed original entries (documentation, ignore, utility usage, gate message only). All original modes unchanged. Application source modifications 0. No original tracked path lost. Runtime behavior not certified.

```text
.gitignore
CHINA_API_SETUP.md
CONTAINER_RECEIVING_UPDATE.md
CONTAINER_TRACKING_SINGLE_SOURCE_FIX.md
CONTAINER_TRACKING_SYNC.md
CUSTOMER_REPORT_AND_EXPENSE_DETAIL_2026-09-30.md
EXPENSE_DELIVERY_COST_2026-09-29.md
FINAL_INTEGRATION_NOTES.md
FINAL_SETUP.md
FINAL_VALIDATION_REPORT.md
HFL_PRODUCTION_HARDENING_CHANGELOG.md
MOCK_API_GUIDE.md
OPEN_BILL_IMPLEMENTATION.md
PRICING_SERVER_ERROR_FIX_2026-09-28.md
PRODUCTION_SETUP.md
PRODUCT_IMAGES_UPDATE_2026-09-29.md
README.md
TRACKING_BY_PACKAGE_UPDATE.md
TRACKING_FIX_README.md
deployment/release-admission.sh
docs/FRONTEND_ARCHITECTURE.md
docs/HFL_API_RATE_LIMITING.md
docs/HFL_CHINA_BACKGROUND_SYNC.md
docs/HFL_CUSTOMER_AUTHENTICATION.md
docs/HFL_CUSTOMER_REFERENCE_PREFLIGHT.md
docs/HFL_FINAL_LOCAL_AUDIT.md
docs/HFL_FRONTEND_CONFIGURATION.md
docs/HFL_MOCK_CHINA_SECURITY.md
docs/HFL_PHP_RUNTIME.md
docs/HFL_QUEUE_PREFLIGHT.md
docs/HFL_QUEUE_WORKER_DEPLOYMENT.md
docs/HFL_RELEASE_RUNBOOK.md
docs/LOGISTICS_UX_UPDATE.md
scripts/measure-frontend-bundle.mjs
```

## Historical checkpoint evidence (superseded where counts/status differ)

Checkpoint: `4c3a781218c3c82ed29acd4e2ecf5e4e11578521` · 2026-12-15

PASS (tracked content) — original entries 579, current 583, original paths mapped 579; 574 original blobs unchanged, 5 approved content adjustments outside application source។ Application source files modified: 0; unauthorized deletions: 0; business logic changes: 0 (source comparison only)។ UI/UX, API runtime and database behavior: UNVERIFIED។
```text
.gitignore
OPEN_BILL_IMPLEMENTATION.md
README.md
docs/FRONTEND_ARCHITECTURE.md
scripts/measure-frontend-bundle.mjs
```
