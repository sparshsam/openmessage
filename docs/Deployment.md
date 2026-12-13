# Deployment

## Shape

One VPS runs Caddy, Synapse, PostgreSQL, ntfy and the minimal Web Push gateway
(`services/push`). Caddy serves the static PWA from `dist/` and proxies Matrix.
The frontend does not require Vercel. The push gateway can run on the same host
or a separate HTTPS host; it must be reachable by Synapse and expose
`/_matrix/push/v1/notify`.

```
Internet → Caddy :443
  ├── message.kovina.org      → dist/ + /_matrix → Synapse
  ├── push.message.kovina.org → ntfy (optional UnifiedPush/Web Push)
  └── gateway.message.kovina.org → services/push Matrix notify → Web Push
```

## Docker on Windows/WSL

See [DockerWSL.md](DockerWSL.md) for exact installation options and verification.

## Before provisioning

Measure first. For four users, start with 2 vCPU / 4 GB RAM / 80 GB disk and
record `docker stats`, database size, media growth, and memory after 24 hours.
Do not choose a VPS or buy infrastructure without approval.

## Configure

```bash
cp infra/.env.example infra/.env
# Fill secrets; generate with: openssl rand -hex 32
python3 scripts/render-config.py
npm ci && npm run build
```

`infra/synapse/homeserver.generated.yaml` is gitignored. `MATRIX_SERVER_NAME` is
irreversible after the first boot: users and rooms are bound to it.

## First boot

```bash
docker compose --env-file infra/.env -f infra/compose.prod.yaml up -d postgres
docker compose --env-file infra/.env -f infra/compose.prod.yaml up -d synapse

# Create the first admin (registration_shared_secret is in the config)
docker compose --env-file infra/.env -f infra/compose.prod.yaml \
  exec synapse register_new_matrix_user \
  -u owner -p 'a-long-unique-passphrase' -a \
  -c /data/homeserver.yaml http://localhost:8008

# Remove REGISTRATION_SHARED_SECRET from infra/.env, re-render, restart.
docker compose --env-file infra/.env -f infra/compose.prod.yaml up -d
```

Then start the full stack:

```bash
docker compose --env-file infra/.env -f infra/compose.prod.yaml up -d
./scripts/healthcheck.sh
```

## DNS and TLS

- `message.kovina.org` and `push.message.kovina.org` → VPS IPv4/IPv6.
- Use Cloudflare **DNS-only** (grey cloud) initially. Matrix WebSockets and large
  uploads can be affected by proxying; test before enabling it.
- Caddy obtains and renews TLS automatically.
- No DNS changes are made by this repository's automation.

## Invitations

Native Synapse registration tokens only. No custom invitation service.

1. Log in as the admin and obtain an access token for `MATRIX_ADMIN_TOKEN`.
2. Run `node scripts/invite.mjs --uses 1 --expiry-days 7`.
3. Share the printed `…/join/<token>` link out of band.
4. The PWA registers with `m.login.registration_token`.
5. Invite the account to the family room with a native Matrix invite (or approve
   a knock).
6. Revoke with `node scripts/invite.mjs --revoke <token>`.

The admin API is denied at Caddy (`/_synapse/admin/*` → 404). Use it only from
the VPS or a trusted network.

## Operations

- Health: `./scripts/healthcheck.sh`.
- Logs: `docker compose … logs -f --tail=200`.
- Backups: `./scripts/backup.sh` (set `AGE_RECIPIENT`, optionally `RCLONE_REMOTE`).
- Restore: `./scripts/restore.sh <stamp>`; see [Recovery.md](Recovery.md).
- Upgrades: pin image tags; take a backup; `docker compose pull && up -d`; verify
  health and a two-device login. Keep the previous tag for rollback.
- Firewall: expose 80/443 only; SSH key-only; admin API and PostgreSQL stay
  private.

## Rollback

1. Stop the stack.
2. Restore the latest pre-upgrade database/media backup.
3. Pin the previous Synapse/ntfy/Caddy image tags in compose.
4. Start and run health checks and a two-device login.

## Hard rules

- No secrets in git, client bundles, logs or screenshots.
- Do not expose the Synapse admin API publicly.
- Do not enable public registration or guest access.
- Do not commit generated config or `.env`.
