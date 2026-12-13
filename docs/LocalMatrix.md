# Local Matrix without Docker

Docker is not installed in the authoring environment and `sudo` requires a
password, so the Compose stack cannot be started here. The PWA was validated
against a real Synapse 1.167 + PostgreSQL 17.12 stack using an embedded
PostgreSQL process and a `uv` Python environment. This is a development fallback, not a
replacement for the production Compose configuration.

## Prerequisites

- Python 3.12 (for Synapse 1.167)
- Node 22+
- `uv`
- No system PostgreSQL required

## Commands

```bash
# Python environment
uv venv --python /usr/bin/python3.12 .venv-synapse
uv pip install --python .venv-synapse/bin/python \
  'matrix-synapse==1.167.0' psycopg2-binary pyyaml

# Embedded PostgreSQL 17.12 (port 55433)
cd infra/local && npm install && LOCAL_PG_PASSWORD='<local-db-password>' node postgres.mjs
# defaults: data/pg17, port 55433

# Generate the local homeserver config once, then patch database/listeners.
# The generated file is gitignored because it contains local secrets.
.venv-synapse/bin/python -m synapse.app.homeserver \
  --generate-config -H localhost -c infra/local/homeserver.yaml --report-stats=no

# Start Synapse (separate terminal)
.venv-synapse/bin/python -m synapse.app.homeserver \
  --config-path infra/local/homeserver.yaml
```

The local database uses PostgreSQL 17.12 and `allow_unsafe_locale: true` because
the embedded cluster is `C.UTF-8`; this is local-only and must not be copied to
production. The redundant PostgreSQL 19 development instance has been removed.

## Invitation and validation

```bash
# Create the first local admin
.venv-synapse/bin/register_new_matrix_user \
  -u admin -p '<<admin-passphrase>>' -a \
  -c infra/local/homeserver.yaml http://localhost:8008

# Issue a single-use token
MATRIX_BASE_URL=http://localhost:8008 \
MATRIX_ADMIN_TOKEN=... OPENMESSAGE_JOIN_URL=http://localhost:4173 \
node scripts/invite.mjs --uses 1 --expiry-days 1

# Validate registration, room creation and token revocation
MATRIX_ADMIN_PASSWORD='<<admin-passphrase>>' \
node scripts/validate-local-matrix.mjs
```

## PWA in Matrix mode

```bash
VITE_MESSAGING_MODE=matrix \
VITE_MATRIX_HOMESERVER_URL=http://localhost:8008 \
npm run build
npm run preview
```

Register with a token, set a display name, and create recovery. Invite the new
account to a room through the admin API or another Matrix client. The room must
have `m.room.encryption` (`m.megolm.v1.aes-sha2`) for E2EE.

## Docker (still required for Compose validation)

User intervention is required because the current shell cannot run `sudo`:

```bash
sudo apt-get update
sudo apt-get install -y docker.io docker-compose-v2
sudo usermod -aG docker "$USER"
newgrp docker
```

Then follow [Deployment.md](Deployment.md).
