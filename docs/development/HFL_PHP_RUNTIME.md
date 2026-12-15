# HFL Logistics System - PHP Runtime Requirements

> Repository relocation note (2026-12-15): the original technical text below is retained. Paths and working-directory assumptions may reflect the original checkpoint. The current frontend application root is `frontend/`; the backend remains `backend/`. Validate instructions against the current release runbook and isolated environment before use. This relocation does not authorize operational commands or deployment.

## Task Information

- Task: HFL-01
- Validation date: 2026-12-08
- Branch: fix/production-readiness
- Status: Runtime and regression validation passed

## Approved Runtime Target

- Target PHP series: PHP 8.4
- Tested PHP version: 8.4.28
- Composer PHP constraint: ^8.4.1
- Framework: Laravel 12
- Target operating system: Ubuntu 24.04
- Target web server: Nginx
- Target production runtime: PHP 8.4-FPM

Use a maintained PHP 8.4 security patch release.

PHP 8.3 is incompatible with the current root PHP requirement.

## Required PHP Extensions

Provision and verify the following extensions:

- PDO MySQL
- PDO SQLite (for SQLite-based testing)
- cURL
- mbstring
- OpenSSL
- Fileinfo
- GD
- ZIP
- Intl
- BCMath
- PCNTL (CLI queue workers)
- POSIX (CLI queue workers)
- XML, DOM and related Composer requirements

Verify all requirements using Composer on the target server.

## Dependency Security Updates

| Package | Previous | Updated |
|---|---|---|
| laravel/framework | 12.69.2 | 12.75.0 |
| symfony/http-foundation | 7.4.19 | 7.4.25 |
| symfony/http-kernel | 7.4.19 | 7.4.25 |
| symfony/mailer | 7.4.19 | 7.4.24 |
| symfony/routing | 7.4.18 | 7.4.24 |

Security advisories before update: 31
Security advisories after update: 0

Both locked and installed dependency audits passed
at the time of validation.

## Validation Results

- PHP syntax validation: 212 files passed
- Local PHP extension validation: 11/11 passed
- Composer platform requirements: PASS
- Composer production requirements: PASS
- Composer security audit: PASS
- Linux Docker runtime: PHP 8.4.28
- PHPUnit version: 11.5.56
- Regression tests: 129/129 passed
- Assertions: 344
- Test execution time: 23.335 seconds
- Test container exit code: 0

## Test Isolation

Regression testing used:

- A temporary copy of the backend source
- Updated Composer dependencies
- SQLite in-memory database
- Disabled external container networking
- A temporary application key
- No production environment file

## Production Deployment Requirements

Before deployment:

1. Provision a maintained PHP 8.4-FPM runtime.
2. Verify PHP CLI and PHP-FPM versions.
3. Verify required PHP extensions.
4. Install dependencies from composer.lock.
5. Run composer check-platform-reqs --no-dev.
6. Run composer audit --locked --no-dev.
7. Configure Nginx for the actual PHP-FPM socket.
8. Validate the application in an isolated staging environment.

Do not use --ignore-platform-reqs.

Do not use php artisan serve as the production web server.

## Remaining Validation

- Ubuntu production PHP-FPM configuration
- Managed MySQL compatibility and TLS
- Production environment configuration
- Application security and authorization
- Production performance and deployment validation

Passing HFL-01 does not constitute production deployment approval.
