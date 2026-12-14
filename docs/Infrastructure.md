# Infrastructure

## Components

| Component | Image | Role |
|---|---|---|
| Caddy | `caddy:2.11.9-alpine` | TLS, static PWA, Matrix reverse proxy, security headers |
| Synapse | `matrixdotorg/synapse:v1.167.0` | Homeserver, E2EE event store, media, registration tokens |
| PostgreSQL | `postgres:17.12-alpine` | Synapse state |
| Push gateway | `services/push` (Node) | Matrix notify endpoint → Web Push |

Federation is disabled: no federation listener, empty domain allowlist, no
public directory, no guest access. All services run on one VPS with named
volumes. There is no custom invitation service.

## Sizing measurement (required before VPS purchase)

For four users, measure a 2 vCPU / 4 GB / 80 GB candidate for at least 24 hours:

```bash
docker stats --no-stream
docker compose … exec postgres psql -U synapse -c "select pg_size_pretty(pg_database_size('synapse'));"
du -sh infra/synapse/media_store
```

Record: peak RAM, CPU, media growth per week, backup size, and push latency.
Then choose the smallest plan with 2× headroom. Do not buy infrastructure until
this is measured and approved.

## Ports

- Public: 80, 443 (TCP/UDP).
- Private: Synapse 8008, PostgreSQL 5432, push gateway 2586 inside the network.
- Admin API: denied at Caddy; reachable only on the host/VPN.

## Updates

- Pin image and npm versions.
- Take a backup before Synapse upgrades.
- Check the Synapse release notes for configuration migrations.
- Keep the previous image tags for rollback.
- Enable unattended OS security updates; patch Node/npm dependencies weekly via
  Dependabot.

## Monitoring

Minimum: HTTPS health check for the PWA, `/_matrix/client/versions`, Synapse
`/health`, push gateway `/health`, disk usage, and backup age. Monitoring must not
read message content or include personal data.
