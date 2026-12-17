#!/usr/bin/env bash
# Read-only release checks. A successful check does not start workers, run DDL or deploy.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ -s frontend/dist/index.html && -s backend/vendor/autoload.php ]] || { echo 'STOP missing built artifacts'; exit 1; }
cd backend
composer --no-plugins --no-scripts check-platform-reqs --no-dev
case "${1:-}" in
  --china) php artisan hfl:readiness --china ;;
  '') php artisan hfl:readiness ;;
  *) exit 2 ;;
esac
echo 'Runtime checks passed. Manual release evidence required.'
for gate in HFL_BUILD_REVIEWED HFL_RESTORE_REHEARSED HFL_ACCESS_TESTED HFL_ROLLBACK_READY HFL_OPERATIONS_APPROVED; do
  [[ "${!gate:-}" == yes ]] || { echo "STOP missing $gate"; exit 1; }
done
if [[ "${1:-}" == --china ]]; then
  [[ "${HFL_PARTNER_APPROVED:-}" == yes && "${HFL_BUCKET_TESTED:-}" == yes ]] || { echo 'STOP missing partner or bucket evidence'; exit 1; }
fi
echo 'Release preflight complete. No deployment was executed.'
