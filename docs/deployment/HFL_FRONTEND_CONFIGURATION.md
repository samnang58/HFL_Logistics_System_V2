# HFL Logistics System - Frontend Production Configuration

> Repository relocation note: current application roots are `frontend/` and `backend/`. Commands, source paths and prior validation claims in this document may describe the earlier layout. This document does not authorize execution or deployment; use the current release runbook and verified isolated environment.

## Task Information

- Task: HFL-03
- Validation date: 2026-12-08
- Branch: fix/production-readiness
- Status: Frontend configuration and build validation passed

## Dependency Security Updates

| Package | Previous | Updated |
|---|---|---|
| react-router-dom | 6.30.6 | 7.18.7 |
| react-router | 6.30.6 | 7.18.7 |
| vite | 5.4.21 | 8.4.2 |
| @vitejs/plugin-react | 4.7.0 | 6.3.1 |
| postcss-selector-parser | 6.1.4 | 6.1.6 |
| source-map-js | 1.2.1 | 1.3.0 |

- React and React DOM retained at 18.3.1.
- Tested Node.js version: 26.13.0.
- Tested npm version: 11.20.0.
- Initial npm audit: 6 vulnerabilities.
- Final full npm audit: 0 reported vulnerabilities.
- Final production npm audit: 0 reported vulnerabilities.

Dependency updates were resolved and tested in an
isolated directory before application to the project.

No forced npm audit upgrade was used.

## Local Development

- Frontend: http://127.0.0.1:5173
- Backend: http://127.0.0.1:8004
- API: http://127.0.0.1:8004/api/v1

Start the backend from the backend directory:

    php artisan serve --host=127.0.0.1 --port=8004

Start the frontend from the repository root:

    npm run dev

Verify that the backend uses a safe development database
before performing authenticated integration tests.

## Production Configuration

- Vite base path: /
- React Router basename: Vite BASE_URL
- Frontend and API: same HTTPS origin
- Production API path: /api/v1

Use the following production build command:

    VITE_API_URL=/api/v1 npm run build

The explicit environment variable is required to override
any older local production environment configuration.

Do not deploy an existing or stale dist directory.

The production build must be regenerated from the
approved source code and locked dependencies.

Nginx must serve SPA routes with an index.html fallback
and route API requests to the Laravel backend.

Backend media and private document routes must be
validated separately during deployment.

## Configuration Changes

- Replaced the hardcoded /hfl/ deployment base path.
- Linked React Router basename to Vite BASE_URL.
- Added separate development and production API defaults.
- Corrected the development backend port to 8004.
- Consolidated package image API origin configuration.
- Improved backend origin matching for image deletion.
- Removed the hardcoded initial login identifier.
- Preserved empty initial password state.
- Preserved existing business route names.

## Validation Results

- Isolated production build: PASS.
- Modules transformed: 2168.
- Final build time: 578 milliseconds.
- Build directory size: approximately 5.9 MB.
- Initial production asset checks: 12/12 passed.
- Final port revalidation asset checks: 11/11 passed.
- SPA HTTP route checks: 6/6 passed.
- Login-default rebuild checks: 4/4 passed.
- Local browser login page rendering: PASS.
- Mock API communication: PASS.
- Expected HTTP 401 handling: PASS.
- Dependency lockfile integrity: PASS.

HTTP route tests verified SPA HTML fallback only.
They did not verify authenticated business functionality.

## Security Validation

A basic pattern scan of the pre-login-fix production build
found no matching private keys, selected API token patterns,
backend environment key references or suspicious build files.

The final rebuild confirmed that the previous login default
was absent from the generated JavaScript.

The real environment files were not changed.

These checks are not a comprehensive secret scan or
application security audit.

## Remaining Risks and Follow-up Tasks

- React Router authenticated navigation requires further testing.
- Real login and dashboard functionality require isolated testing.
- Package image upload and deletion require integration testing.
- Production Nginx routing requires deployment validation.
- Existing local dist output must be regenerated before deployment.
- Review 21 tracked frontend backup files for sensitive data.
- Review repository history for exposed credentials.
- Rotate any real credentials that were previously exposed.
- Recharts 2.15.4 is deprecated; plan a separate v3 migration.
- JavaScript bundle is approximately 1511 KB before compression.
- Review ineffective dynamic imports and route-level code splitting.

Remaining checks belong to the security, deployment,
functional testing and performance tasks.

## Completion Scope

HFL-03 verifies frontend dependency remediation,
configuration changes, isolated production compilation
and limited unauthenticated smoke testing.

It does not constitute production deployment approval.
