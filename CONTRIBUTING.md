# Contributing to HFL Logistics System

## Current monorepo workflow (2026-12-15)

- Frontend work belongs under `frontend/`; Laravel work stays under `backend/`.
- Run frontend tooling from `frontend/` (or use `npm --prefix frontend ...` from the repository root). The repository-level worker template test remains in `tests/`.
- Review path-only changes, compare mapped file hashes and lockfiles, and record baseline versus migrated test results. Do not alter business logic as part of restructuring.
- The owner has authorized local structural changes on `chore/professional-repository-restructure`, not remote publication, merging, deployment, production integration, worker or scheduler activation. Older scope restrictions below describe the initial documentation-only phase; security requirements still apply.


> Documentation-only organization guidelines. No production release is authorized.

## Scope and approval

Repository organization is documentation-only unless the owner explicitly approves another task. Production stability, business functionality, data integrity and compatibility take precedence over cleanliness. Never combine organization with code refactoring, feature development or bug fixes.

## Git workflow

- Record the exact baseline commit and inspect the working tree read-only. Preserve uncommitted developer changes; use a separate approved isolated checkout.
- Local-only organization branch: `chore/safe-repository-organization`. Suggested prefixes for separately authorized work: `docs/`, `chore/`, `fix/`, `feat/`.
- Do not create or push a remote branch or open a pull request until GitHub, hosting and external integration triggers have been verified safe and the owner has explicitly authorized the operation. Never push directly to main, force-push or rewrite history. Local operations require a clean, isolated offline clone, verified baseline, safe Git hooks and no external automation.
- Use clear, small commits, e.g. `docs: add centralized documentation index`. Do not mix unrelated work.

## Pull request requirements

Describe the purpose, approved scope, baseline commit, changed paths, risk assessment, test evidence, checksum verification, known limitations and rollback approach. Attach a full diff summary. Obtain owner review; do not merge on behalf of the owner. Do not open a PR until the remote safety gate is cleared.

## Documentation standards

Use meaningful Markdown headings, relative links, explicit dates and clear scope. Preserve existing technical content and historical notes; do not label documents superseded without evidence. Verify inbound and outbound references before a move. Do not silently reconcile conflicting instructions or create unused directories. Record file moves individually and obtain separate authorization for deletion.

## Validation and production protection

Only use a verified isolated environment, existing locked dependencies, synthetic data, and disabled or fake integrations. Prevent outbound production access. Inspect scripts and test setup before execution; a testing environment label alone is not proof of isolation. If dependencies or isolation cannot be verified, mark tests NOT RUN. Compare original and final SHA-256 checksums of protected source and configuration, lockfiles, migration paths and regression results. Review the complete Git diff and stop on any unauthorized change. No production deployment, live database operations, queue workers, schedulers, webhook invocation or external integration activation is permitted in this assignment.

## Security

Never commit or disclose secrets, API keys, tokens, customer data, private files or sensitive logs. Report suspected exposure privately to the owner without displaying values. Do not remove suspected sensitive material from history or archive it without a separately approved incident response plan.

## Rollback

If an approved documentation change causes a problem, stop and revert only that change in the isolated review branch after owner approval. Preserve unrelated developer work. Do not use destructive reset/clean commands or force push.
