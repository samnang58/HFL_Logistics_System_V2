# Risks And Limitations

> Local relocation of the two reviewed historical documents: `PHASE2_PACKAGE_WAREHOUSE_SCAN.md` -> `docs/business/PHASE2_PACKAGE_WAREHOUSE_SCAN.md`; `docs/STEP8_E2E_TEST_REPORT.md` -> `docs/development/STEP8_E2E_TEST_REPORT.md`. 217 total physical moves (159 frontend, 57 documentation, 1 utility); 606 tracked entries, 23 audits retained. Original document text preserved with historical safety notes. High-priority three test blobs match the reviewed source. Phase 2 assignment is a placeholder; Step 8 assignment has placeholder/default shape, no exact literal found in tracked non-Markdown text; live credential validity and production configuration remain unverified. Local heuristic security scan at `28fe35df6eb8e68512cf91638540159cbaa7b1c7`: 142 reachable commits, 1096 text blobs, 4 excluded binary blobs, 89 current and 101 historical-only flagged blobs; further classification required. Runtime evidence remains PASS in prior tested scope; browser BLOCKED (0/5), live E2E NOT RUN, deployment UNVERIFIED, remote gate BLOCKED.

## Latest browser verification — 296521e

**Latest browser status: BLOCKED — 0/5 scenarios executed; Chromium sandbox UNVERIFIED.** Earlier NOT RUN wording remains historical: browser environment preparation was attempted, but the application harness was never started.

- Official Playwright v1.66.0 Linux ARM64 OCI index, manifest and configuration digests matched in the recorded acquisition/recovery. Chromium 160.0.8195.19 executable detected; Node v26.15.0. This is metadata/configuration evidence, not an independent image-layer byte audit.
- V4 (official profile) exited 3 after a `sys_chroot` / namespace zygote fatal error. V5 (one explicit chroot seccomp rule adjustment only) exited 3 after the sandbox verification predicate did not pass. No V4 fatal signature was observed in the supplied V5 log; the actual sandbox state remains unverified. D-Bus/V8 warnings do not establish the cause. The sandbox DOM was not retained in the supplied evidence.
- V5 reported zero container capabilities, NoNewPrivs 1 and active seccomp filter. No further security relaxation or sandbox bypass authorized. Stop this browser execution path; resume only in an approved sandbox-capable environment or with a separately reviewed diagnostic that does not reduce controls.
- Frontend builds (105/105 matching output hashes), Laravel regression (598 tests / 5,649 assertions per layout), and selected Node tests (75/75) remain PASS in their tested scopes. Overall local verification PARTIAL; full browser/UI, production integration, deployment and full security/history verification remain outstanding. Remote push, merge and deployment BLOCKED.

Local evidence only (not signed attestation), checkpoint `296521e97846a347b256fae476fc2cce9a338a26`:
- `browser-smoke-296521e/run-reb6s02r/results.json` SHA-256 `ceed90aa608bc689b29f7a172b9629c467196c9c01a65aec5cea7e2c011d1712`; `browser.log` SHA-256 `31fbf0e59a7b424a814423e90366d62bc2b9a11a8e8d4b4c9c5ddca8d77985f7`.
- `browser-smoke-296521e/run-z47e1_sj/results.json` SHA-256 `ec7502cad681a8a0748316ce092af7cc09a764521af33d071f6a7d5181c0c954`; `browser.log` SHA-256 `4a0e9efcb2264ac2c278ebb722286e27040b456f8f7e370cef6ecf03ada4ebfe`.

## Earlier evidence (historical where browser status differs)

## Latest runtime verification — bbe39b5

Tested source checkpoint `bbe39b51b3d2ff6a9a7deff1d981ea7ee830795c`. Local evidence: `offline-runtime-48jxid_3/results.json` (SHA-256 `7da6f4aa13d887feee0b1d89c109bc2f47ac1d58802addaba52b7cb72f1fe7ca`). Evidence is local and not a signed attestation. No raw logs or package archives are committed.

Overall PARTIAL. Browser smoke NOT RUN; production deployment compatibility UNVERIFIED; full secret/history review and two document security holds outstanding. Remote push, merge and deployment BLOCKED. Offline prepared dependencies: 118/118 Composer versions matched, no missing/extra/mismatched packages; 138 npm entries installed and 27 optional absent with no metadata errors; required Linux native bindings present. Platform requirements PASS. Both original lockfiles unchanged. Package byte authenticity not independently established. The original host vendor remains untouched.

## Earlier evidence (superseded where runtime status differs)

## Latest verification — 5fe14e6591ec53dedf5c5396b2d6999a908370af

Overall PARTIAL: two security-review documents, full secret review, frontend build, browser smoke, Composer mismatch, Laravel tests, deployment compatibility and remote safety remain unresolved. Source preservation and selected regression evidence PASS; no production readiness claim.

## Historical checkpoint evidence (superseded where counts/status differ)

Checkpoint: `4c3a781218c3c82ed29acd4e2ecf5e4e11578521` · 2026-12-15

ស្ថានភាពសរុប PARTIAL។ Full build NOT RUN, Laravel tests NOT RUN, Browser smoke NOT RUN, deployment UNVERIFIED, remaining docs PARTIAL, sensitive review PARTIAL។ Owner actions: provide verified offline isolation and approved locked dependencies, review deferred documentation and verify hosting/triggers before any separate publication approval.

| Category | Result |
|---|---|
| Professional repository structure | PARTIAL |
| Frontend separation | PASS |
| Laravel backend preservation | PASS (files) |
| Documentation | PARTIAL |
| Deployment organization | PARTIAL |
| Scripts | PASS (structural scope) |
| Root standardization | PASS |
| Source integrity | PASS |
| Business logic preservation | PASS (source only) |
| UI/UX preservation | UNVERIFIED (runtime) |
| API contract preservation | PASS (source only) |
| Database schema preservation | PASS (source only) |
| Dependency integrity | PASS (lockfiles); installed UNVERIFIED |
| Backend tests | NOT RUN |
| Frontend tests | PASS (selected) |
| Production build | NOT RUN |
| Deployment compatibility | UNVERIFIED |
| Remote publishing | NOT PERFORMED |
| Production deployment | NOT PERFORMED |

Metrics: inspected 579 original and 583 checkpoint entries; moved 175; new tracked directory paths 32 (including audit dirs; not a count of filesystem mkdir operations); new documentation files 26 including these 23 reports; original documents updated 3 (README, architecture, open bill), added docs later updated separately; application source path edits 0; configuration files modified 1 (.gitignore), created 1 (.editorconfig); dependency changes 0; unauthorized deletions 0.


## Security evidence update — SEC-001 (2026-12-15)

**OPEN — historical hardcoded password and current documentation exposure.**
This update supersedes earlier placeholder-shaped classification for the historical Step 8 password assignment. No credential value is reproduced here.

- Local pre-audit checkpoint: `4853e615526afc349db78eee7b0fb4d9f48f9671`.
- Two reachable historical `backend/database/seeders/DatabaseSeeder.php` blobs contain the same nonempty literal in a password hashing expression: `57897612ee8f3a2836d6cc6572314285211ed3fc` (line 18) and `ff9697de982e40d52cc38f55970bb144abd9636a` (line 25). The exact literal is absent from the current seeder.
- Read-only exact-string Git grep over current tracked nonbinary content identifies exactly `backend/README.md` and `docs/development/STEP8_E2E_TEST_REPORT.md`. The latter contains the matching password assignment. This is a confirmed source/documentation exposure, not a confirmed active production credential or account compromise.
- Owner-authorized follow-up: review affected historical accounts and prior credential use; if the credential was ever used for a real account, treat it as potentially exposed and arrange authorized rotation/revocation and session review. Replace the literal in both current documents with a nonsecret reference after separate approval. Removing current references does not remove the historical Git objects. Do not test the password against any live login.
- No credential redaction, production access, rotation, history rewrite, file deletion, remote operation or deployment was performed by this audit.

### Security assessment scope and unresolved gates

- Prior heuristic scan at `28fe35df6eb8e68512cf91638540159cbaa7b1c7`: 142 reachable commits, 1,096 text blobs, four excluded binary blobs. Prior context triage of 170 unclassified blobs: 23 current findings reviewed, 45 historical context-match candidates not cleared, 102 initially queued for manual review. Subsequent targeted review of 37 prioritized blobs reported 15 literal-shaped candidates (including the two SEC-001 blobs) and 22 with no match under those rules; neither result clears other findings. These are historical snapshot counts, not a fresh scan or final secret clearance.
- Three high-priority test fixture blobs and both environment template blobs match the reviewed originals. Other assignments, historical versions, three tracked image assets, excluded binary content, external refs, unreachable objects, ignored/untracked files and live credential validity are not cleared.
- Static deployment review only: backend Dockerfile and inert worker/scheduler examples reviewed; frontend root is now `frontend/`. Actual hosting/build roots, triggers, runtime settings and database compatibility remain unverified; the HFL Railway project was not identified among the accessible projects. Do not change settings or trigger deployments.
- Local organization complete in approved scope: 217 moves, 57/57 documents, 606 tracked entries, 23 audit reports. Prior isolated frontend builds (105 output hashes match), Laravel suites (598 tests and 5,649 assertions per run), and selected Node regression (75 tests) remain PASS in their tested scope. Browser sandbox verification BLOCKED (0/5 scenarios), live E2E NOT RUN, security PARTIAL, production readiness NO-GO. Remote push, merge and deployment BLOCKED.


## SEC-001 documentation remediation (2026-12-15)

**Current tracked documentation redaction: completed at the remediation commit containing this note. SEC-001 remains OPEN for historical exposure and account/rotation review.**

- Owner authorized documentation-only remediation and a local audit commit. The exact historical password was recovered locally in memory from the two previously verified reachable seeder blobs; the value was not printed, written to a report, passed in process arguments, or reproduced in this note.
- The two approved current documents, `backend/README.md` and `docs/development/STEP8_E2E_TEST_REPORT.md`, were redacted. Historical report text is retained apart from the matching literal replacements and a safety notice. The historical E2E assignment now uses a required environment-variable expansion; this is documentation, not authorization to execute the example.
- Exact-string Git grep of the resulting staged tracked nonbinary content is required to return no matches before commit. The committed tree and post-commit scan must match that preflight expectation. This is not a fresh comprehensive secret scan and does not cover binary content, ignored/untracked files, external refs, unreachable objects, or deployed systems.
- No production access, account verification, credential rotation, source/lockfile changes, history rewrite, file deletion, remote action or deployment. The previous commits and reachable historical password blobs are intentionally retained. The credential's prior use, active validity and rotation remain UNKNOWN. An authorized administrator should review affected accounts and arrange rotation/revocation and session review if previously used; do not try the historical password against any service.
- Earlier runtime evidence remains PASS in its tested scope (105 matching frontend output hashes; 598 Laravel tests and 5,649 assertions per run; 75 selected Node tests). Browser BLOCKED (0/5), live E2E NOT RUN, security PARTIAL, hosting/deployment UNVERIFIED, production NO-GO, remote gate BLOCKED. All 23 audit reports and 606 tracked entries are retained; 217 prior physical moves and 57/57 document relocations remain unchanged.

## Limited-scope security review and pilot evidence (2026-12-15)

**Current status: security PARTIAL; SEC-001 OPEN; SEC-002 historical risk; production NO-GO; remote gate BLOCKED.** This note supersedes older status/count statements only where explicitly indicated. All earlier evidence remains historical, not a new certification.

### Source review and scope

- Evidence checkpoint `8e903e142e800bceb1047cd6c51c4fa0a4c8fd02`. Owner-run inventory inspected 1,134 reachable local blobs for one confirmed historical literal (none skipped for the 10 MiB size limit); six historical blobs matched, zero current blobs matched at that checkpoint. This is an exact-literal scan, not a comprehensive secret scan. Encoded/derived credentials, external refs, unreachable objects, ignored/untracked files and deployed systems were not covered.
- Owner-run delta review classified all nine flagged lines in six current files as redaction markers, configuration references, rate-limit metadata, or synthetic test fixtures. No new real credential was identified in those reviewed lines. No whole-file clearance is implied.
- Chat-assisted read-only source review using exact GitHub blob IDs classified the prior manual queue (2 historical seeders, 35 application/other, 62 test and 3 document blobs; total 102). Two seeders and two documents are known SEC-001 exposure sources. Test findings were synthetic fixtures, mock inputs, validation cases or test configuration. The additional historical-context review covered 46 blobs: the 45 prior context candidates plus the old AppServiceProvider blob, formerly among 23 reviewed-current findings and superseded by the pilot integration. These are overlapping review groups, not additive vulnerability counts. The remaining 22 prior reviewed-current blobs retain their earlier scoped assessment. The chat review is a line/context assessment, not a machine-reperformed full audit or proof of credential validity.

### SEC-001 — historical Super Admin credential (OPEN; high priority)

- Two historical seeders use the same email selector and Super Admin role. Six historical matching blobs represent two seeders, two versions of an E2E report, a historical smoke script and a backend README. The current tracked documentation redaction remains in place; the historical value and account selector must not be reproduced in shared reports.
- Actual deployed account existence, credential use and rotation remain UNKNOWN. An authorized administrator must check the affected account and, if the credential was used, promptly rotate/revoke it, review sessions and relevant access logs, and document the outcome without recording secrets. Do not attempt login with the historical password. History remediation is a separate approved workstream; rotation is not replaced by history cleanup. No production access, password rotation, history rewrite or deletion is authorized by this documentation update.

### SEC-002 — historical customer authentication (historical risk; not closed)

- Historical blob `896f54b1e7b389e3f055856046a5a0dd16eb41c4` used predictable initial passwords derived from customer ID, unsalted SHA-256, a plaintext fallback, non-cryptographic randomness for reset passwords, and browser localStorage for customer authentication data. Current tracked path search and exact source-reference searches for the legacy service and `getPortalSession` returned no matches at the evidence checkpoint. This is a limited negative source check, not proof of absence from past deployments, renamed implementations, old browser storage or production. Review prior use and affected customer credentials/storage with the authorized owner if applicable.
- Historical staff-token localStorage references and a development mock token default were also reviewed as historical implementation context, not certified safe for production use.

### Image review (three unresolved assets)

Owner reported UNKNOWN for all three. Treat as potentially sensitive pending business necessity/privacy assessment; no image inspection, transfer, removal or modification was performed by this update.

- `backend/public/assets/aba-khqr.jpg`
- `backend/public/uploads/package-images/46/taiy3agxapuxyycg.jpg`
- `backend/public/uploads/package-images/50/tjwuuci7n2tp1qtg.jpg`

### Runtime, browser and release gates

- China Waybill Detail pilot: V4 local integration commit `8e903e142e800bceb1047cd6c51c4fa0a4c8fd02`; 12 feature tests / 78 assertions, full Laravel 610 tests / 5,729 assertions, selected frontend 74 tests and build 105 output files passed in isolated test runs. Earlier 75 selected Node tests included repository-level deployment tests; do not interpret these differing scopes as a regression. Live Laravel route test for one authorized waybill passed with HTTP 200, one provider request, matching identity and counts 1/1/0, synthetic Super Admin and SQLite memory. Pilot remains disabled by default; no production database or deployment was used. Provider-wide/customer isolation and full UI/E2E are unverified. No new live request is made by this update.
- Browser remains ENVIRONMENT BLOCKED: earlier sandbox verification unsuccessful, 0/5 legacy browser scenarios executed; new tracking UI browser tests NOT RUN. No further security relaxation, sandbox bypass, privileged mode, added capabilities or host IPC. Resume only in a separately isolated, verified sandbox-capable environment using synthetic data and no production network, credentials or services. Full E2E NOT RUN; hosting configuration UNVERIFIED; backup/rollback preparation pending.
- Scope of this authorized local commit: four existing audit Markdown files only. Application source, tests, lockfiles, images, production credentials, and prior Git history are preserved. All 23 audit reports and 614 tracked entries retained. Remote push, merge, PR and deployment remain blocked pending separate authorization and release review.

### Local evidence references (unsigned local records)

- `security-remediation-inventory-85yrkltk/summary.json` SHA-256 `60624c6a62c02a6bc4c106c07a16e6b8c3e54de8f9ea7c50b15d2468eaa7f9b5`.
- `security-remediation-inventory-85yrkltk/prior-review-queue.json` SHA-256 `c81839d1884f40aeab9b6db51ff9d97f3b806d067e5603a4472b33371a47cee0`.
- `security-finding-review-mx74zoxn/summary.json` SHA-256 `c7b75f43143777d815a91190135f59165ec85dc4532a8a38c3ecb1ddb184cb10`.
- `security-finding-review-mx74zoxn/delta-review.json` SHA-256 `4c337de0492628c5e3c48e2d919eb6ba0e11764dbc54ed0a0f2962c33f22a799`.
- `china-waybill-detail-ho22srkl/results.json` SHA-256 `2dbf0dd3ba0a513acfb8a9649db4985bccc684481796e22da837ad378726a4eb`.
- `china-waybill-live-rjbn62yw/results.json` SHA-256 `b223c823356afbe5e6fbd9877dece608292501b12f5efb382b4db6d012fbb284`.
- `browser-smoke-296521e/run-z47e1_sj/results.json` SHA-256 `ec7502cad681a8a0748316ce092af7cc09a764521af33d071f6a7d5181c0c954`.
