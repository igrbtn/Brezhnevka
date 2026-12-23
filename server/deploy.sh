#!/bin/bash
# Ship the multiplayer relay to the games hub and (re)start its container.
# Settings come from ../.env: DEPLOY_HOST, RELAY_DIR, PUBLIC_URL.
# The hub nginx proxies /brezhnevka/ws to this container (voxel-shooter repo, nginx-landing.conf).
set -e
cd "$(dirname "$0")"
[ -f ../.env ] || { echo "no .env: copy .env.example and fill it"; exit 1; }
. ../.env
: "${DEPLOY_HOST:?}" "${RELAY_DIR:?}" "${PUBLIC_URL:?}"
npm test
ssh "$DEPLOY_HOST" "mkdir -p '$RELAY_DIR'"
rsync -az --delete --exclude node_modules --exclude test --exclude deploy.sh ./ "$DEPLOY_HOST:$RELAY_DIR/"
ssh "$DEPLOY_HOST" "cd '$RELAY_DIR' && docker compose up -d --build"
# a websocket handshake through the public URL must be answered by the relay
WS_URL="${PUBLIC_URL%/}/ws"
for i in 1 2 3 4 5 6; do
  CODE=$(curl -s --http1.1 -o /dev/null -w '%{http_code}' -H 'Connection: Upgrade' -H 'Upgrade: websocket' -H 'Sec-WebSocket-Version: 13' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' -H "Origin: ${PUBLIC_URL%%/brezhnevka*}" --max-time 3 "$WS_URL" || true)
  if [ "$CODE" = "101" ]; then echo "relay live: $WS_URL"; exit 0; fi
  sleep 3
done
echo "relay deployed, but $WS_URL answered $CODE instead of 101"; exit 1
