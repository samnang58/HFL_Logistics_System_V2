# HFL Logistics System — Documentation index

Navigation baseline: [`2f88236d0054`](https://github.com/samnang58/HFL_Logistics_System/tree/2f88236d0054037b96a830a731928b82cbbf2cfa).

This index organizes documentation by topic and reflects approved physical moves. An initial nine business documents were relocated to `docs/business/` in commit `38d9016`; other documents retain their locations unless explicitly listed under a new path. No archival or permanent deletion has been approved. Titles and categories describe topics, not approval of technical instructions. The authority and current applicability of individual notes remain subject to owner review.

## Recommended reading order

1. [Project README](../README.md) — current repository overview and preserved legacy technical notes.

2. Backend setup notes are excluded from this navigation until the owner completes a separate sensitive-content review.

3. [Frontend architecture](architecture/FRONTEND_ARCHITECTURE.md) and [API contract](api/API_CONTRACT.md).

4. [Core workflow v6](business/HFL_CORE_WORKFLOW_V6.md) — business-flow reference, not an independently verified current specification.

5. [Release runbook](deployment/HFL_RELEASE_RUNBOOK.md) and [final local audit](audits/HFL_FINAL_LOCAL_AUDIT.md) — production admission remains blocked per these checkpoints; do not treat this index as release approval.

## Status and safe use

- No document has been confirmed as approved for archival by this review. Historical-looking notes are labeled separately below, not relocated.

- Do not execute commands from setup, migration, integration or operational documents without checking the current isolated environment and authorization.

- The release runbook explicitly supersedes conflicting unsafe commands in older notes; it does not automatically supersede entire documents.

- Do not disclose configuration values, credentials, or production data.
- Legacy instructions remain preserved; some document paths have changed. References inside historical notes may describe the previous layout. Do not treat this index as confirmation of their current validity.

## Architecture

- [Frontend architecture](architecture/FRONTEND_ARCHITECTURE.md)

## API

- [Logistics API contract](api/API_CONTRACT.md)

## Business workflows

- [Container and tracking identifier standard](business/CONTAINER_IDENTIFIER_STANDARD.md)

- [HFL numbering standard](business/HFL_NUMBERING_STANDARD.md)

- [Operational and finance flow](business/HFL_OPERATIONAL_FINANCE_FLOW.md)

- [Open bill and billing edit implementation](business/OPEN_BILL_IMPLEMENTATION.md)

- [Phase 1 core logistics flow](business/PHASE1_LOGISTICS_FLOW.md)

- [Phase 2 packages, China warehouse, scanning and synchronization](business/PHASE2_PACKAGE_WAREHOUSE_SCAN.md)

- [Phase 3 container and shipment operations](business/PHASE3_CONTAINER_SHIPMENT_FLOW.md)

- [Phase 4 Cambodia arrival and warehouse](business/PHASE4_CAMBODIA_ARRIVAL_WAREHOUSE.md)

- [Phase 6 delivery and customer handover](business/PHASE6_DELIVERY.md)

- [Pricing route model](business/PRICING_ROUTE_MODEL_2026-09-28.md)

- [Variable logistics billing update](business/VARIABLE_LOGISTICS_BILLING_UPDATE_2026-09-29.md)

- [Core workflow v6](business/HFL_CORE_WORKFLOW_V6.md)

- [Production workflow hardening V1](business/HFL_PRODUCTION_WORKFLOW_V1.md)

- [Logistics UX update](business/LOGISTICS_UX_UPDATE.md)

- [Billing and payment update](business/NEW_FINANCE_BILLING_UPDATE.md)

- [Step 5 measurement, CBM, pricing and billing readiness](business/STEP5_CAMBODIA_WAREHOUSE_BILLING.md)

- [Step 6 invoice, payment and delivery readiness](business/STEP6_BILLING_PAYMENT_DELIVERY_READINESS.md)

## Development

- [ERP package setup](development/FINAL_SETUP.md)

- [PHP runtime requirements](development/HFL_PHP_RUNTIME.md)

## Deployment and release checkpoints

- [Production setup notes](deployment/PRODUCTION_SETUP.md)

- [Frontend production configuration](deployment/HFL_FRONTEND_CONFIGURATION.md)

- [Laravel production configuration](deployment/HFL_LARAVEL_CONFIGURATION.md)

- [Inactive queue configuration preflight V2.7C](deployment/HFL_QUEUE_PREFLIGHT.md)

- [HFL-10 queue worker and scheduler deployment](deployment/HFL_QUEUE_WORKER_DEPLOYMENT.md)

- [HFL-18–20 release preparation local checkpoint](deployment/HFL_RELEASE_RUNBOOK.md)

## Integrations

- [China API integration](integrations/CHINA_API_SETUP.md)

- [Integration notes](integrations/FINAL_INTEGRATION_NOTES.md)

- [Mock China API test guide](integrations/MOCK_API_GUIDE.md)

- [HFL-08 China WayBill API configuration and reliability](integrations/HFL_CHINA_API_CONFIGURATION.md)

- [HFL-09 China WayBill background synchronization](integrations/HFL_CHINA_BACKGROUND_SYNC.md)

- [Interrupted WayBill run recovery](integrations/HFL_CHINA_WAYBILL_RECOVERY.md)

- [YangCheng customer API](integrations/HFL_YangCheng_Customer_API.md)

- [Mock China API, development only](integrations/MOCK_CHINA_API.md)

## Security

- [HFL-07 API rate limiting](security/HFL_API_RATE_LIMITING.md)

- [HFL-05 authorization, validation and security](security/HFL_AUTHORIZATION_SECURITY.md)

- [HFL-04 customer authentication security](security/HFL_CUSTOMER_AUTHENTICATION.md)

- [HFL-06 mock China API security](security/HFL_MOCK_CHINA_SECURITY.md)

- [HFL-11 managed MySQL TLS and database security](security/HFL_MYSQL_TLS_SECURITY.md)

- [Private storage local checkpoint](security/HFL_PRIVATE_STORAGE.md)

- [HFL-13/14 query and report hardening](security/HFL_QUERY_REPORT_SECURITY.md)

## Database

- [Customer reference preflight V2.5.1](database/HFL_CUSTOMER_REFERENCE_PREFLIGHT.md)

- [HFL-12 database integrity and index security](database/HFL_DATABASE_INTEGRITY.md)

## Testing evidence

- [Step 8 end-to-end integration test](development/STEP8_E2E_TEST_REPORT.md)

## Audits and historical evidence

- [Production hardening validation report](audits/FINAL_VALIDATION_REPORT.md)

- [Production hardening change history](audits/HFL_PRODUCTION_HARDENING_CHANGELOG.md)

- [HFL-21–24 final local audit](audits/HFL_FINAL_LOCAL_AUDIT.md)

## Historical-looking change notes — archive status unverified

- [Container receiving update](business/CONTAINER_RECEIVING_UPDATE.md)

- [Container movement and tracking single source of truth](business/CONTAINER_TRACKING_SINGLE_SOURCE_FIX.md)

- [Container tracking synchronization](business/CONTAINER_TRACKING_SYNC.md)

- [Expense detail and customer Excel reporting](business/CUSTOMER_REPORT_AND_EXPENSE_DETAIL_2026-09-30.md)

- [Expense and delivery cost management](business/EXPENSE_DELIVERY_COST_2026-09-29.md)

- [Pricing server error fix note](business/PRICING_SERVER_ERROR_FIX_2026-09-28.md)

- [China API product images](integrations/PRODUCT_IMAGES_UPDATE_2026-09-29.md)

- [Tracking by package update](business/TRACKING_BY_PACKAGE_UPDATE.md)

- [Tracking module fix note](business/TRACKING_FIX_README.md)

## Repository restructuring checkpoint

- [Audit checkpoint (23 reports)](audits/repository-restructure/21-risks-and-limitations.md) - committed in `1d58023`; records the structural checkpoint before this subsequent documentation batch. Full frontend build and Laravel functional tests remain NOT RUN; remote publication and deployment remain blocked.
- [File movement inventory at that checkpoint](audits/repository-restructure/03-file-movement-inventory.md).

Subsequent reviewed moves (original technical text preserved except explicit relocation notes):

- `docs/LOGISTICS_UX_UPDATE.md` -> `docs/business/LOGISTICS_UX_UPDATE.md`
- `docs/NEW_FINANCE_BILLING_UPDATE.md` -> `docs/business/NEW_FINANCE_BILLING_UPDATE.md`
- `docs/HFL_PHP_RUNTIME.md` -> `docs/development/HFL_PHP_RUNTIME.md`
- `docs/HFL_QUEUE_PREFLIGHT.md` -> `docs/deployment/HFL_QUEUE_PREFLIGHT.md`
- `FINAL_INTEGRATION_NOTES.md` -> `docs/integrations/FINAL_INTEGRATION_NOTES.md`
- `docs/HFL_CUSTOMER_REFERENCE_PREFLIGHT.md` -> `docs/database/HFL_CUSTOMER_REFERENCE_PREFLIGHT.md`
- `FINAL_VALIDATION_REPORT.md` -> `docs/audits/FINAL_VALIDATION_REPORT.md`
- `HFL_PRODUCTION_HARDENING_CHANGELOG.md` -> `docs/audits/HFL_PRODUCTION_HARDENING_CHANGELOG.md`

### Reference-resolution batch

- `docs/HFL_PRODUCTION_WORKFLOW_V1.md` -> `docs/business/HFL_PRODUCTION_WORKFLOW_V1.md`
- `PRODUCTION_SETUP.md` -> `docs/deployment/PRODUCTION_SETUP.md`
- `docs/HFL_CHINA_BACKGROUND_SYNC.md` -> `docs/integrations/HFL_CHINA_BACKGROUND_SYNC.md`
- `docs/HFL_QUERY_REPORT_SECURITY.md` -> `docs/security/HFL_QUERY_REPORT_SECURITY.md`
- `docs/HFL_DATABASE_INTEGRITY.md` -> `docs/database/HFL_DATABASE_INTEGRITY.md`
- `CONTAINER_RECEIVING_UPDATE.md` -> `docs/business/CONTAINER_RECEIVING_UPDATE.md`
- `CONTAINER_TRACKING_SINGLE_SOURCE_FIX.md` -> `docs/business/CONTAINER_TRACKING_SINGLE_SOURCE_FIX.md`
- `CONTAINER_TRACKING_SYNC.md` -> `docs/business/CONTAINER_TRACKING_SYNC.md`
- `CUSTOMER_REPORT_AND_EXPENSE_DETAIL_2026-09-30.md` -> `docs/business/CUSTOMER_REPORT_AND_EXPENSE_DETAIL_2026-09-30.md`
- `EXPENSE_DELIVERY_COST_2026-09-29.md` -> `docs/business/EXPENSE_DELIVERY_COST_2026-09-29.md`
- `PRICING_SERVER_ERROR_FIX_2026-09-28.md` -> `docs/business/PRICING_SERVER_ERROR_FIX_2026-09-28.md`
- `TRACKING_BY_PACKAGE_UPDATE.md` -> `docs/business/TRACKING_BY_PACKAGE_UPDATE.md`

### Remaining-document review (2026-12-15)

17 further documents are categorized in this batch. The 23 audit reports record the historical `1d58023` checkpoint. Runtime and remote gates remain blocked.

### Current documentation closure

55 of 57 documentation candidates are categorized; two remain at their original paths pending owner security review. The release-admission script remains fail-closed. The 23 restructuring audit reports contain updated evidence and retain the historical checkpoint in Git.

### Latest documentation relocation

57/57 candidates categorized locally; the two historical documents are now in `business/` and `development/`. Earlier counts are historical. See the security audit; production credential usage remains unverified.

- [Package warehouse historical reference](business/PHASE2_PACKAGE_WAREHOUSE_SCAN.md)
- [Historical Step 8 E2E report](development/STEP8_E2E_TEST_REPORT.md)
