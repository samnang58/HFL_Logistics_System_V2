# HFL-13/14 Query and Report Hardening

## Verified local implementation

- 481 SQLite backend tests and 4,914 assertions.
- 73 migrations verified using disposable MySQL with TLS.
- Dashboard package aggregation consolidated into one query.
- Five pagination paths bounded to 1,000 records per page.
- Finance report source queries limited to 5,000 records.
- Oversized reports rejected rather than silently truncated.
- Canonical invoice and package reference matching.
- Same-customer, non-test financial associations in Package 360.
- Shipment and invoice scanning uses 250-record chunks.
- Package pricing permits NULL while preserving the GC default.
- Pricing rollback rejects unresolved NULL records.

## Outstanding release requirements

- Complete true report pagination and large export workflow.
- Validate report limits against operational data volumes.
- Review remaining unbounded list and detail endpoints.
- Normalize shipment JSON associations for indexed lookup.
- Verify complete endpoint authorization and finance relationships.
- Validate financial totals against representative staging records.
- Test production schema parity and migration rollback strategy.
- Measure realistic latency, memory and concurrent load.
- Review deferred notification index optimization.

Local implementation checkpoint only.
Outstanding HFL-12 blockers remain applicable.
No real database accessed. Production release remains NO-GO.
