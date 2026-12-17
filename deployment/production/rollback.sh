#!/usr/bin/env bash
# Code/image rollback only; never revert schema or restore data automatically.
set -euo pipefail
[[ $# = 2 ]] || { echo 'Usage: rollback.sh /etc/hfl/deploy.env FULL_PREVIOUS_COMMIT_SHA'; exit 2; }
exec bash "$(dirname "$0")/deploy.sh" rollback --env "$1" --release "$2"
