#!/bin/bash
# Build, test and ship dist/index.html to the games hub as a static folder.
# Settings come from .env (see .env.example): DEPLOY_HOST, DEPLOY_DIR, PUBLIC_URL.
set -e
cd "$(dirname "$0")/.."
[ -f .env ] || { echo "no .env: copy .env.example and fill it"; exit 1; }
. ./.env
: "${DEPLOY_HOST:?}" "${DEPLOY_DIR:?}" "${PUBLIC_URL:?}"
VER=$(cat VERSION)
python3 build.py
# the suite runs in 5 processes, together they cover every test; any failure stops the deploy
PIDS=""
for i in 0 1 2 3 4; do BREZH_NOBUILD=1 BREZH_SHARD=$i/5 python3 -m pytest -q tests & PIDS="$PIDS $!"; done
BAD=0
for p in $PIDS; do wait "$p" || BAD=1; done
[ "$BAD" = 0 ] || { echo "tests failed, not deployed"; exit 1; }
ssh "$DEPLOY_HOST" "mkdir -p '$DEPLOY_DIR'"
rsync -az dist/index.html "$DEPLOY_HOST:$DEPLOY_DIR/index.html"
# the live page must carry the version we just built
for i in 1 2 3 4 5; do
  if curl -fsS -H 'Cache-Control: no-cache' "$PUBLIC_URL?v=$VER" | grep -q "\"$VER\""; then echo "live: $PUBLIC_URL v$VER"; exit 0; fi
  sleep 2
done
echo "deployed, but $PUBLIC_URL does not show v$VER"; exit 1
