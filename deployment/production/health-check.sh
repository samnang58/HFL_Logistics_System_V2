#!/usr/bin/env bash
set -euo pipefail
[[ $# = 1 && "$1" =~ ^https://[a-zA-Z0-9.-]+(:[0-9]+)?$ ]] || { echo 'Usage: health-check.sh https://hostname'; exit 2; }
url="$1"
curlargs=(--silent --show-error --max-time 10 --connect-timeout 5)
if [[ -n "${HFL_HEALTH_CA:-}" ]]; then curlargs+=(--cacert "$HFL_HEALTH_CA"); fi
body="$(mktemp)"
trap 'rm -f "$body"' EXIT
check() {
    local expected="$1" path="$2" wanttype="${3:-}" result status content_type
    if ! result="$(curl "${curlargs[@]}" -o "$body" -w '%{http_code} %{content_type}' -H 'Accept: application/json' "$url$path")"; then
        echo "FAIL $path connection"; return 1
    fi
    status="${result%% *}"
    content_type="${result#* }"
    [[ "$status" == "$expected" ]] || { echo "FAIL $path expected $expected got $status (content-type: $content_type)"; return 1; }
    [[ -z "$wanttype" || "$content_type" == "$wanttype"* ]] || { echo "FAIL $path expected content-type $wanttype got $content_type"; return 1; }
    echo "PASS $path $status"
}
# Allow slow container boot, but do not retry other failures silently.
for ((i=0;i<30;i++)); do
    if check 200 /up 2>/dev/null; then break; fi
    sleep 2
done
check 200 /up
check 200 / text/html
check 401 /api/v1/auth/me application/json
python3 -I - "$body" <<'PY'
import json, sys
from pathlib import Path
raw=Path(sys.argv[1]).read_bytes()
if not raw.startswith(b'{'):
    raise SystemExit('FAIL guest response emitted bytes before JSON')
p=json.loads(raw)
if not isinstance(p,dict) or p.get('message')!='Unauthenticated.' or 'data' in p or 'token' in p:
    raise SystemExit('FAIL guest response is not Laravel unauthenticated JSON')
print('PASS Laravel guest JSON')
PY
# A nonexistent API route must reach Laravel and return JSON 404, not a React SPA or API root.
check 404 /api/v1/__hfl_route_probe__ application/json
check 404 /.env
check 404 /storage/private/test.txt
check 404 /uploads/test.jpg
check 404 /index.php
check 404 /api/partner/china/waybills
check 404 /api/v1/yangcheng/events
check 404 /api/v1/china-sync/yangcheng-monitor
status="$(curl "${curlargs[@]}" -o "$body" -w '%{http_code}' -H 'Content-Type: application/json' -X POST --data '{}' "$url/api/v1/yangcheng/events")"
[[ "$status" == 404 ]] || { echo "FAIL YangCheng POST not blocked"; exit 1; }
echo "PASS YangCheng POST blocked"
check 404 /api/v1/telegram/webhook
check 403 /api/v1/packages/1/images
