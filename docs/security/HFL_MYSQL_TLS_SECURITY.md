# HFL-11 — Managed MySQL TLS and database security

## Status

Implemented and verified locally.

Production deployment and actual managed database
verification remain pending.

## Security implementation

The application registers SecureMySqlConnector and
SecureMariaDbConnector through MySqlTlsServiceProvider
in bootstrap/app.php.

Both connectors share EnforcesMySqlTls and MySqlTlsPolicy.

Production always requires verified TLS for these drivers.
Other environments can explicitly opt in.

The protected connection requires a valid readable
absolute CA bundle path, TCP connection parameters,
server certificate verification, and non-persistent PDO.

The connection-specific PDO options cannot override
the application-wide trusted CA and verification policy.

After connection creation, the connector verifies
a non-empty TLS cipher and TLS 1.2 or TLS 1.3.

Native prepared statements are enabled.

SQLite compatibility is preserved.

## Production configuration example

These are placeholders, not approved server values.

    APP_ENV=production
    APP_DEBUG=false
    DB_CONNECTION=mysql
    DB_HOST=provider-issued-hostname.example.invalid
    DB_PORT=<provider-issued-port>
    DB_DATABASE=<approved-database>
    DB_USERNAME=<approved-service-account>
    DB_PASSWORD=<securely-provisioned-secret>
    DB_SOCKET=
    HFL_MYSQL_TLS_REQUIRED=true
    MYSQL_ATTR_SSL_CA=/etc/hfl/certificates/mysql-ca.pem
    HFL_ERPNEXT_PIPELINE_ENABLED=false
    ERPNEXT_SYNC_ENABLED=false

Never copy placeholders into an active environment.

Verify the effective connection after Laravel resolves
configuration, including any DB_URL override.

Use the provider-issued DNS hostname that matches
the database server certificate.

Do not disable certificate verification or use an
unverified IP address to work around hostname errors.

Production depends on the correct APP_ENV setting.
Verify the effective driver and environment in both
PHP-FPM and PHP CLI processes.

## CA certificate management

Obtain the CA bundle from the approved database provider
through an authenticated, trusted distribution channel.

Validate the bundle's provenance and fingerprint using
provider-approved information where available.

Install it outside the repository and public web root.

Example path:
    /etc/hfl/certificates/mysql-ca.pem

The application accepts PEM CA certificate bundles
up to 1 MiB, with CA:TRUE basic constraints.

Private keys and unrelated file contents are rejected.

The public CA certificate does not require secrecy,
but it must be protected from unauthorized modification.

Use administrator-controlled ownership and grant only
necessary read access to PHP-FPM and CLI service users.
Verify all directory traversal permissions.

Suggested file mode: 0644 for a public CA in a protected
directory, or 0640 with an approved service group.

The application must not be able to replace the trusted CA.

Verify the actual provider bundle is compatible with
the application policy before deployment.

Certificate parsing alone does not prove provenance,
chain validity, expiration, or hostname identity.

## Certificate rotation

1. Obtain and independently verify the replacement CA.
2. Check provider rotation instructions and overlap dates.
3. Test the new trust bundle on an approved staging system.
4. Coordinate admission pause and graceful worker draining.
5. Replace the approved CA file atomically.
6. Refresh configuration cache if configuration changed.
7. Recycle affected PHP-FPM and long-running CLI processes.
8. Verify fresh encrypted database sessions.
9. Resume approved workload only after verification.
10. Retire the old CA according to provider instructions.

Existing PDO sessions do not automatically renegotiate
TLS merely because the CA file changes.

Never bypass certificate validation during rotation.
Retain an approved rollback procedure.

## Database-side security

Where supported by the managed provider:

- Require encrypted transport at the database server.
- Require TLS for application database accounts.
- Restrict database network access and source identities.
- Apply least-privilege database grants.
- Keep migration and administrative credentials separate.

Verify provider-specific controls before release.

## External database tools and ERPNext

Legacy ERPNext operational and shipping commands are
restricted to approved local database configurations.

Production, staging, required TLS mode, remote hosts,
database URL overrides, and read/write split
configurations are rejected by the local-only guard.

The operational pipeline's external mysqldump and
private promoter do not inherit Laravel PDO TLS policy.

The existing local backup implementation is preserved.
It is not approved for managed database backup operations.

Local configuration checks do not prove that a loopback
endpoint cannot be forwarded or tunneled elsewhere.

Do not execute private migration scripts directly
against production.

The private incremental promoter is outside the
repository and has not been audited.

Keep both ERPNext integration flags disabled in production.
The existing scheduler flag must also remain disabled;
command rejection is not a substitute for schedule control.

If ERPNext becomes a production requirement, design
and test a separate secure integration and backup path.

Use provider-approved backup and restore procedures
for the managed database.

Any approved external database client must independently
enforce certificate and hostname verification.

Never pass actual passwords on the command line.

## Repository and Docker protection

Certificate and key extensions are excluded from Git
and the backend Docker build context.

These patterns are defense in depth, not secret scanning.

They do not protect already tracked files, previously
published Git history, or secrets using other filenames.

Do not commit real environment files, private keys,
database dumps, or production credentials.

Do not use git add -f to bypass certificate exclusions.

## Local verification evidence

Runtime: PHP 8.4.28, mysqlnd, OpenSSL.
Framework: Laravel 12.75.0.
Disposable MySQL server: 8.4.11.

- TLS policy tests: 6 tests, 81 assertions.
- Connector registration tests: 7 tests, 15 assertions.
- Actual PDO TLS sessions: 3/3 passed.
- Negotiated protocol: TLS 1.3.
- Negotiated PDO cipher: TLS_AES_256_GCM_SHA384.
- Certificate security scenarios: 8/8 passed.
- Wrong CA and hostname rejection: passed.
- Verification override protection: passed.
- Unsupported PDO option rejection: passed.
- Plaintext-only server rejection: passed.
- Additional authenticated connections: 0.
- Plaintext positive controls: 2/2 passed.
- Packet-level credential transmission: not measured.
- Cached reconnect sessions: 4/4 passed.
- Missing CA reconnect rejection: passed.
- ERPNext guard tests: 5 tests, 54 assertions.
- Full backend regression: 449 tests, 4754 assertions.
- Cached security regression: 18 tests, 150 assertions.

Actual MySQL tests used synthetic certificates,
random credentials, and disposable Docker databases.

No real logistics data or managed database was used.

## Permanent test runners

- tests/Unit/MySqlTlsPolicyTest.php
- tests/Feature/MySqlTlsRegistrationTest.php
- tests/Feature/LegacyErpnextDatabaseGuardTest.php
- tests/Support/MySqlTlsConnectionSmoke.php
- tests/Support/MySqlTlsNegativeSmoke.php
- tests/Support/MySqlTlsDowngradeSmoke.php
- tests/Support/MySqlTlsReconnectSmoke.php

Support runners require isolated synthetic environments.
Do not invoke them against a live application database.

## Remaining production release gates

- Verify actual managed MySQL identity and TLS negotiation.
- Verify PHP-FPM and CLI driver/runtime equivalence.
- Verify production service-account CA permissions.
- Test provider certificate rotation and expiration handling.
- Verify provider-side TLS requirements and network controls.
- Validate actual MariaDB handshake if MariaDB is used.
- Review alternate drivers and any direct database clients.
- Audit private migration tools before any approved use.
- Review command and application error logging for secrets.
- Verify managed backup restoration and migration compatibility.

The successful connection counter test does not prove
that no authentication material was transmitted.

The local tests do not constitute a production
deployment authorization.

Production readiness remains NO-GO.
