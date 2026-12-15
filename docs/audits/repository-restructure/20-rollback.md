# Rollback

## Latest runtime verification — bbe39b5

Tested source checkpoint `bbe39b51b3d2ff6a9a7deff1d981ea7ee830795c`. Local evidence: `offline-runtime-48jxid_3/results.json` (SHA-256 `7da6f4aa13d887feee0b1d89c109bc2f47ac1d58802addaba52b7cb72f1fe7ca`). Evidence is local and not a signed attestation. No raw logs or package archives are committed.

Use a new isolated clone of the original or tested source checkpoint. Preserve existing local history; no reset, force push, or deletion. Runtime evidence update changes audit Markdown only.

## Earlier evidence (superseded where runtime status differs)

## Latest verification — 5fe14e6591ec53dedf5c5396b2d6999a908370af

Use a new isolated clone of the original or chosen local checkpoint; no reset, force push or clean. Original `2f88236d0054037b96a830a731928b82cbbf2cfa`; historical audit `1d58023aa041622605983d6ff7a1d8e5a668544c`; latest structural `5fe14e6591ec53dedf5c5396b2d6999a908370af`. Review rollback in reverse commit order.

## Historical checkpoint evidence (superseded where counts/status differ)

Checkpoint: `4c3a781218c3c82ed29acd4e2ecf5e4e11578521` · 2026-12-15

រក្សា original repository ដដែល។ សម្រាប់ rollback ប្រើ isolated offline clone ថ្មីពី checkpoint SHA ដែលបានជ្រើសរើស; កុំប្រើ reset --hard, clean ឬ force push។ បើត្រូវ revert commit ធ្វើតាមលំដាប់បញ្ច្រាស និងពិនិត្យ diff; report commit ត្រូវ revert មុន commits ដែលវាពិពណ៌នា។ Original: `2f88236d0054037b96a830a731928b82cbbf2cfa`។ Structural checkpoint: `4c3a781218c3c82ed29acd4e2ecf5e4e11578521`។
