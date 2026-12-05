#!/usr/bin/env bash
# Run on the native production architecture against the exact candidate digest.
set -euo pipefail
image=${1:?Pass the image reference to test}
name="ugtm-redis-smoke-${GITHUB_RUN_ID:-local}-${GITHUB_RUN_ATTEMPT:-1}"
volume="$name-data"
cleanup() {
  docker rm -f "$name" >/dev/null 2>&1 || true
  docker volume rm "$volume" >/dev/null 2>&1 || true
}
trap cleanup EXIT
docker volume create "$volume" >/dev/null
docker run -d --name "$name" --network none --memory 192m \
  -v "$volume:/data" "$image" redis-server \
  --requirepass synthetic-smoke-password --appendonly yes --appendfsync always \
  --maxmemory 128mb --maxmemory-policy noeviction >/dev/null
ready() {
  for attempt in {1..30}; do
    if docker exec -e REDISCLI_AUTH=synthetic-smoke-password "$name" redis-cli ping | grep -qx PONG; then
      return 0
    fi
    sleep 1
  done
  docker logs "$name"
  return 1
}
cli() {
  docker exec -e REDISCLI_AUTH=synthetic-smoke-password "$name" redis-cli --raw "$@"
}
ready
docker exec "$name" redis-server --version | grep -q 'v=7.4.12 '
docker exec "$name" redis-cli ping | grep -q NOAUTH
test "$(cli SET smoke:persistence preserved)" = OK
test "$(cli LPUSH smoke:queue task-1)" = 1
# Recreate the container to verify AOF compatibility and /data ownership.
docker stop "$name" >/dev/null
docker rm "$name" >/dev/null
docker run -d --name "$name" --network none --memory 192m \
  -v "$volume:/data" "$image" redis-server \
  --requirepass synthetic-smoke-password --appendonly yes --appendfsync always \
  --maxmemory 128mb --maxmemory-policy noeviction >/dev/null
ready
test "$(cli GET smoke:persistence)" = preserved
test "$(cli RPOP smoke:queue)" = task-1
echo 'Redis smoke test passed: authentication, queue, AOF and persistent volume'
