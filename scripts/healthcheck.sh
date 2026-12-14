#!/usr/bin/env bash
set -euo pipefail

DOMAIN="${DOMAIN:-message.localhost}"
PUSH_GATEWAY_DOMAIN="${PUSH_GATEWAY_DOMAIN:-gateway.$DOMAIN}"

echo -n "Synapse health: "
curl -fsS "http://localhost:8008/health" && echo
echo -n "PWA: "
curl -fsS -o /dev/null -w "%{http_code}\n" "https://$DOMAIN/"
echo -n "Matrix versions: "
curl -fsS "https://$DOMAIN/_matrix/client/versions" | head -c 120 && echo
echo -n "push gateway health: "
curl -fsS "https://$PUSH_GATEWAY_DOMAIN/health" && echo
