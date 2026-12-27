#!/usr/bin/env bash
# For .github/workflows/mobile-native.yml: a server with the demo data, for the simulators. It needs
# DATABASE_URL, and PUBLIC_URL as the simulator reaches it: the test payment page opens there.
set -euo pipefail
cd "$(dirname "$0")/.."
JWT_SECRET=$(openssl rand -hex 32)
export JWT_SECRET PAYMENT_PROVIDER=sandbox MIGRATE_ON_START=true
export STORAGE_LOCAL_DIR="$RUNNER_TEMP/media"
make build-api > /dev/null
nohup bin/moulballon serve > "$RUNNER_TEMP/api.log" 2>&1 &
for _ in $(seq 40); do
  if curl --silent --fail http://localhost:8080/v1/meta > /dev/null; then
    bin/moulballon seed
    exit 0
  fi
  sleep 1
done
cat "$RUNNER_TEMP/api.log"
exit 1
