# Frontend Regression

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

Prior selected Node regression comparison: 75/75 before and after (70 frontend + 5 deployment templates). Both isolated Linux ARM64 Node.js 24.24.0 Vite builds exited 0. Each generated 105 files; relative output paths and SHA-256 hashes match exactly. Synthetic API URL only; browser smoke NOT RUN.

## Earlier evidence (superseded where runtime status differs)

## Latest verification — 5fe14e6591ec53dedf5c5396b2d6999a908370af

Prior selected comparison: 75/75 before and after, 11 files. No new regression execution in documentation closure. Full browser and backend tests NOT RUN.

## Historical checkpoint evidence (superseded where counts/status differ)

Checkpoint: `4c3a781218c3c82ed29acd4e2ecf5e4e11578521` · 2026-12-15

PASS — selected offline cases only; 70 frontend + 5 deployment template cases, 75/75 before and after។ Browser smoke NOT RUN.

| File | Baseline | Migrated |
|---|---:|---:|
| chinaSyncPolling.test.mjs | 12/12 | 12/12 |
| chinaSyncSession.test.mjs | 8/8 | 8/8 |
| customerExcelExport.test.mjs | 2/2 | 2/2 |
| customerPagination.test.mjs | 4/4 | 4/4 |
| customerPortalAuth.test.mjs | 10/10 | 10/10 |
| dataExport.test.mjs | 2/2 | 2/2 |
| packagePhotoLimits.test.mjs | 5/5 | 5/5 |
| paymentDecimal.test.mjs | 11/11 | 11/11 |
| paymentRetry.test.mjs | 13/13 | 13/13 |
| routeLoading.test.mjs | 3/3 | 3/3 |
| workerDeploymentTemplates.test.mjs | 5/5 | 5/5 |
