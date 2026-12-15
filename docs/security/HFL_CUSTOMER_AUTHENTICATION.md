# HFL-04 — Customer Authentication Security

> Repository relocation note: current application roots are `frontend/` and `backend/`. Commands, source paths and prior validation claims in this document may describe the earlier layout. This document does not authorize execution or deployment; use the current release runbook and verified isolated environment.

## 1. Scope and status

Project: HFL Logistics System
Branch: fix/production-readiness
Baseline commit: 93544f8
Verification date: 2026-12-08

Status: Core implementation and local regression testing passed.
Production deployment approval remains pending.

This work replaces insecure browser-side customer authentication
with Laravel Sanctum customer authentication.

## 2. Original security findings

The previous customer authentication service contained:

- Browser-side credential verification.
- Unsalted SHA-256 password hashing.
- Plaintext password fallback.
- Predictable default password generation.
- Weak password reset generation.
- Customer sessions trusted from localStorage.
- Customer Portal located inside staff-protected routes.
- Customer tokens issued without explicit expiration.
- Missing token revocation during customer password changes.

## 3. Implemented security changes

### Frontend authentication

Files:

- src/services/customerPortalAuth.mjs
- src/pages/CustomerPortal.jsx
- src/App.jsx

Changes:

- Removed the obsolete customerLocalService.js implementation.
- Replaced local password verification with Laravel API requests.
- Added asynchronous login handling.
- Added loading and error states.
- Cleared password input after login attempts.
- Added server-side session verification on page reload.
- Added API-based logout with local session removal.
- Separated customer and staff authentication tokens.
- Registered an independent Customer Portal route.
- Preserved existing staff authentication files.

Customer token storage:

    sessionStorage: hfl_customer_auth_token

Staff token storage:

    sessionStorage: hfl_auth_token

The two authentication services use separate token keys.
Customer requests do not use the staff authentication client.

Browser sessionStorage reduces persistence but remains accessible
to JavaScript. It does not eliminate token theft through XSS.
HTTPS, XSS prevention and production CSP review remain required.

### Customer routes

    /customer-portal
    /login

The customer login page is available independently of staff login.

Customer account information requires customer authentication.
Staff ERP routes remain protected by the existing staff route guard.

### Backend authentication

Files:

- backend/app/Http/Controllers/CustomerAuthController.php
- backend/app/Http/Controllers/CustomerController.php

Existing controls verified by tests:

- Laravel password hashing and password verification.
- Inactive account rejection.
- Invalid credentials rejection.
- Sanctum bearer token authentication.
- Customer account middleware.
- Login rate limiting.
- Password exclusion from tested API responses.
- Staff and customer token separation.

New controls:

- Newly issued customer tokens expire after seven days.
- Password updates revoke all tokens of the affected customer.
- Account deactivation revokes affected customer tokens.
- Ordinary profile updates preserve customer tokens.
- Logout revokes the current customer token.
- Other customer and staff tokens remain unchanged in tested cases.
- Global Sanctum expiration policy remains unchanged.

Password change and account deactivation revocation are implemented
inside the existing CustomerController update transaction.

Other customer mutation paths and concurrent login/update behavior
require additional review.

## 4. Customer API contract

Authentication endpoints:

    POST /api/v1/customer/login
    GET  /api/v1/customer/me
    POST /api/v1/customer/logout

Tested shipment endpoints:

    GET /api/v1/customer/shipments
    GET /api/v1/customer/shipments/counts
    GET /api/v1/customer/shipments/{trackingNumber}
    GET /api/v1/customer/shipments/{trackingNumber}/tracking

Tests verified that Customer A cannot access Customer B shipment
lists, counts, detail or tracking using the tested identifiers.

Unauthorized cross-customer shipment detail and tracking requests
returned HTTP 404.

These tests do not establish authorization coverage for every
customer endpoint or every possible database state.

## 5. Verification results

### Backend automated tests

Runtime: PHP 8.4.28
Framework test runner: PHPUnit 11.5.56
Database: SQLite in-memory
Environment: Network-isolated Docker container

Original backend tests: 129
New customer security tests: 23

Final result:

    OK (152 tests, 427 assertions)
    PHPUnit exit code: 0

Customer security subset:

    OK (23 tests, 83 assertions)

Composer platform requirements passed.

### Frontend automated tests

Test file:

    tests/customerPortalAuth.test.mjs

Command:

    node --test tests/customerPortalAuth.test.mjs

Result:

    Tests: 10
    Passed: 10
    Failed: 0

Covered authentication, token separation, invalid responses,
session rejection, logout and rate-limit response handling.

### Production frontend build

Command:

    VITE_API_URL=/api/v1 npm run build

Build performed in an isolated temporary project directory.

Result: PASS

Final customer frontend bundle checks: 10/10 PASS.

Legacy customer storage keys and legacy authentication service
were absent from the generated JavaScript bundle.

Known non-blocking build warnings:

- Large JavaScript bundle size.
- Ineffective dynamic imports.

Performance optimization remains a separate work item.

### Manual browser integration

Browser: Safari
Test server: 127.0.0.1:4175
API: Mock only
Accounts: Synthetic test accounts

Results:

1. Customer login: PASS
2. Session persistence after refresh: PASS
3. Logout and return to login page: PASS
4. Invalid password rejection: PASS
5. Staff dashboard route protection: PASS

Login, profile and logout mock API requests were observed
in the terminal output.

Total verification cases passed:

    Backend automated tests: 152
    Frontend automated tests: 10
    Manual browser scenarios: 5
    Combined total: 167

The browser tests did not use a live Laravel backend.
The backend tests did not use production MySQL.

Mock server port 4175 was stopped after testing.
Existing backend port 8004 and frontend port 5173 remained active.

## 6. Legacy browser data strategy

Previously used browser storage keys:

    hfl_customers_v1
    hfl_customer_portal_session_v1

Removing the source code does not remove historical data from
existing browser storage or previous deployment bundles.

Required actions before production rollout:

1. Identify affected browsers and previous application origins.
2. Reconcile legitimate local-only customer records with the
   authoritative Laravel customer database.
3. Do not export or import legacy passwords as usable credentials.
4. Require secure password resets for affected legacy accounts.
5. Treat exposed plaintext passwords as potentially compromised.
6. Remove obsolete browser records and sessions after reconciliation
   using an approved, narrowly scoped cleanup process.
7. Review old deployment assets, caches and service workers.
8. Verify that legacy authentication cannot be restored by cached code.

Do not indiscriminately clear all browser storage.
Do not delete real customer records without reconciliation.
Do not copy customer credentials into logs or documentation.

No browser data migration or production cleanup was performed
during HFL-04 local implementation.

## 7. Existing token migration strategy

The seven-day expiration applies to newly issued customer tokens.
Previously issued tokens may have no expiration date.

Before deployment:

1. Inspect customer token metadata without exposing token values.
2. Identify non-expiring customer tokens.
3. Approve a customer reauthentication and notification plan.
4. Revoke legacy customer tokens using a customer-scoped procedure.
5. Preserve staff and partner integration tokens.
6. Verify new login tokens contain an expiration date.
7. Review expired-token pruning and retention requirements.

Do not truncate the personal_access_tokens table.
Do not globally revoke staff and partner tokens.

Token cleanup has not been executed against a real database.

## 8. Mobile application compatibility

The Flutter customer application may share the customer API.

Before rollout, verify:

- Existing login response compatibility.
- Seven-day token expiration handling.
- Expired token handling.
- Password change and account deactivation behavior.
- Logout and reauthentication.
- Secure mobile token storage.
- Shipment authorization.

Flutter compatibility has not yet been verified.

## 9. Remaining production security requirements

The following remain open release gates:

- End-to-end browser testing against isolated Laravel and MySQL.
- Production MySQL migration and constraint verification.
- Customer username uniqueness enforcement review.
- Cross-field username/customer_id ambiguity review.
- Empty or malformed customer identifier validation.
- Malformed legacy password hash handling.
- Other customer password and status mutation paths.
- Concurrent login and password-update security.
- Customer deletion and remaining token lifecycle review.
- Authorization review of remaining customer endpoints.
- Production HTTPS, CSP and security header verification.
- Legacy browser credential cleanup.
- Legacy non-expiring token revocation.
- Flutter application compatibility.
- Production backup and rollback rehearsal.

Customer identifier and authorization issues should be reviewed
under HFL-05. Database constraints should be reviewed under HFL-12.
Deployment verification remains mandatory in later release tasks.

## 10. Customer Portal feature limitations

The following frontend statistics are intentionally displayed
as unavailable until their API integration is verified:

- Total Packages.
- Total CBM.
- Total Paid.
- Outstanding Balance.

Unconnected portal menu actions remain disabled.

No fabricated financial totals are displayed.

The customer authentication interface is implemented, but the
complete functional Customer Portal is not production-ready.

## 11. Change inventory

Modified files:

- backend/app/Http/Controllers/CustomerAuthController.php
- backend/app/Http/Controllers/CustomerController.php
- src/App.jsx
- src/pages/CustomerPortal.jsx

Deleted file:

- src/services/customerLocalService.js

Added files:

- backend/tests/Feature/CustomerAuthenticationSecurityTest.php
- src/services/customerPortalAuth.mjs
- tests/customerPortalAuth.test.mjs
- docs/security/HFL_CUSTOMER_AUTHENTICATION.md

## 12. Release decision

Local authentication implementation: PASS
Local automated regression testing: PASS
Mock browser integration testing: PASS

Real customer database migration: NOT PERFORMED
Legacy token cleanup: NOT PERFORMED
Flutter compatibility: NOT VERIFIED
Production end-to-end testing: NOT VERIFIED

Production readiness: NO-GO

No production deployment, real password reset, real database
migration or remote Git push was performed during this work.
