# YangCheng Phase 5A — durable photo jobs (synthetic only)

This is additive preparation, not partner activation. The receiver inserts a
single `hfl_yangcheng_photo_jobs` row per accepted `PackagePhotoChanged` inbox
event, atomically with encrypted receipt and references. Duplicate deliveries
cannot create another job. The job starts in `pending_review` even if the worker
is disabled. A missing job table prevents ACK of a new photo event. Pre-5A inbox
rows can be repaired in bounded batches through the fixture-only recovery method.

## Worker state machine

- `pending_review`: stored observation; not authorized to download.
- `pending`: explicit synthetic fixture activation.
- `processing`: claim UUID, attempt count and five-minute UTC lease. SQL updates
  compare the current claim, attempt and state. An expired or replaced claim
  cannot publish a manifest. An unexpired lease cannot be stolen.
- `retry`: transient query/download/storage error; 60 then 120 seconds of delay.
  A new query is made each attempt, and existing immutable objects are verified.
- `failed`: terminal error (invalid image/event, size/count limit, exhaustion).
  No automatic replay beyond three attempts.
- `ready`: verified synthetic private objects recorded in one manifest commit.
  No source URL, provider credential, raw express ID, or personal data is written
  to a manifest. An empty result never deletes any previous objects.

Up to ten images per job, 8 MiB per supplied image and 24 MiB aggregate source
bytes. Existing GD conversion generates JPEG full and thumb variants, with the
Phase 4A pixel and dimension checks. The worker receives already supplied bytes:
these are not limits on a future network streaming implementation. Partial
writes are not published; a future attempt can verify and reuse the same keys.
Unreferenced private partial writes require a separate retention/cleanup policy.

## Test boundary and limitations

There is no live credential resolver, HTTP transport, network downloader, cloud
adapter, CLI scheduler, gallery publishing, or operational import. Only
`APP_ENV=testing`, `HFL_YC_SYNTHETIC_TEST=yes`, opt-in config and the isolated
rehearsal database can execute the fixture worker; processing also requires both
query and photo review enabled. Production defaults remain off. The local fixture
sink checks adapter type, content digest, size and private visibility; no public
object URLs. Future live storage and downloading need separately audited
streaming limits, DNS/IP and redirect protections, scoped credentials, verified
customer ownership, retention/cleanup and cloud policy verification.

The Docker rehearsal exercises both SQLite and MySQL with mock transfers:
atomic staging, replay, recovery, explicit activation, partial write/retry,
readback, corrupted object handling, empty list, invalid image, count limit,
bounded attempts and lease fencing. These are sequential synthetic tests, not
multi-process stress tests. Do not enable real integration merely on this result.
