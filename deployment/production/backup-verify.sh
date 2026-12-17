#!/usr/bin/env bash
# Run on the authorized backup host. See README for independent evidence.
set -euo pipefail
[[ "${HFL_MAINTENANCE_CONFIRMED:-}" == yes ]] || { echo 'STOP: confirm quiesced writes, backup scope and restore target'; exit 1; }
exec bash "$(dirname "$0")/../../backend/scripts/hfl-backup-verify.sh"
