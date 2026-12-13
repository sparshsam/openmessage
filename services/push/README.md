# OpenMessage Web Push gateway

Minimal Matrix Push Gateway + Web Push sender. It accepts the Matrix
`/_matrix/push/v1/notify` payload and sends a generic Web Push notification to
the subscription stored in the pusher's `data` (`endpoint`, `p256dh`, `auth`).

## Generate VAPID keys

```bash
cd services/push
node -e "const w=require('web-push');console.log(w.generateVAPIDKeys())"
```

Put the values in a local, gitignored environment file. Never commit the private
key.

## Run

```bash
cd services/push
npm install
VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... node server.mjs
```

Health: `GET /health`. Public key: `GET /v1/vapid-public-key`.

## Client configuration

- `VITE_WEB_PUSH_PUBLIC_KEY` — VAPID public key.
- `VITE_PUSH_GATEWAY_URL` — e.g. `http://localhost:2586` locally, or the
  HTTPS gateway URL in production.

The client subscribes with `PushManager`, then registers a Matrix pusher with
`kind: "http"` and `data: { url: gateway, format: "event_id_only", endpoint,
keys }`. Synapse forwards notifications to the gateway.

## Hardening

- `PUSH_ALLOWED_IPS` can restrict the notify endpoint to Synapse egress IPs.
- Notify requests are rate-limited to 60/minute per source IP.
- Bodies are capped at 64 KiB and at most 20 devices per request.
- Endpoints must be HTTPS, port 443, without userinfo, on a known push-service
  host. Endpoint strings are never logged.
- The Matrix push-gateway API is unauthenticated by specification; rely on
  network isolation, the IP allowlist and Caddy.

## Limits

- Delivery to real push services requires network access to FCM/Mozilla/Apple.
- The gateway allow-lists known push-service hosts and rejects others.
- Notification content is generic; no message text is sent to the push service.
