# Backend Regression

## Latest runtime verification — bbe39b5

Tested source checkpoint `bbe39b51b3d2ff6a9a7deff1d981ea7ee830795c`. Local evidence: `offline-runtime-48jxid_3/results.json` (SHA-256 `7da6f4aa13d887feee0b1d89c109bc2f47ac1d58802addaba52b7cb72f1fe7ca`). Evidence is local and not a signed attestation. No raw logs or package archives are committed.

Both isolated PHP 8.4.28 / SQLite in-memory PHPUnit runs exited 0: 598 tests and 5,649 assertions each; summaries MATCH. 317 tracked backend inputs including manifests; 37 non-allowlisted entries omitted. This is not production MySQL, API integration or full browser verification.

## Earlier evidence (superseded where runtime status differs)

## Latest verification — 5fe14e6591ec53dedf5c5396b2d6999a908370af

NOT RUN. Composer metadata: six missing production packages and Carbon version mismatch. Do not copy mismatched vendor or update lockfile.

## Historical checkpoint evidence (superseded where counts/status differ)

Checkpoint: `4c3a781218c3c82ed29acd4e2ecf5e4e11578521` · 2026-12-15

NOT RUN — Composer installed metadata mismatch: nesbot/carbon 3.14.0 vs locked 3.15.2; missing 6 production packages: aws/aws-crt-php, aws/aws-sdk-php, league/flysystem-aws-s3-v3, mtdowling/jmespath.php, symfony/filesystem, symfony/polyfill-time។ មិនចម្លង vendor ឬដំណើរការ Laravel។
