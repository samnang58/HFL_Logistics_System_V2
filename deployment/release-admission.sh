#!/usr/bin/env bash
# Intentionally fail closed until the release process has been approved and implemented.
set -euo pipefail
printf '%s\n' 'HFL production admission: NO-GO.' \
  'Review docs/deployment/HFL_RELEASE_RUNBOOK.md and close all release gates.' \
  'No deployment, migration or service restart was executed.' >&2
exit 1
