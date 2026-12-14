# Docker on Windows + WSL2

The authoring shell cannot run `sudo` (password required), so Docker could not
be installed here. Choose one of these paths.

## Option A — Docker Desktop (recommended on Windows)

1. Install Docker Desktop from <https://www.docker.com/products/docker-desktop/>.
2. In **Settings → General**, enable **Use the WSL 2 based engine**.
3. In **Settings → Resources → WSL Integration**, enable your Ubuntu
   distribution (this environment is Ubuntu 24.04).
4. Close and reopen the WSL terminal, then verify:
   ```bash
   docker --version
   docker compose version
   docker run --rm hello-world
   ```
5. If the socket is not visible, restart WSL from PowerShell:
   ```powershell
   wsl --shutdown
   ```
   and reopen Ubuntu.

## Option B — Docker Engine inside WSL (Ubuntu 24.04)

Run these yourself; they require your sudo password:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
  | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io \
  docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker "$USER"
```

Then close WSL and reopen it (or run `newgrp docker`), and verify:

```bash
docker --version
docker compose version
docker run --rm hello-world
```

## Then

```bash
cd /home/spars/repos/openmessage
cp infra/.env.example infra/.env    # fill secrets
python3 scripts/render-config.py
docker compose --env-file infra/.env -f infra/compose.dev.yaml up -d postgres
docker compose --env-file infra/.env -f infra/compose.dev.yaml up -d
```

The Compose path is the reproducible production target. The embedded
PostgreSQL/`uv` Synapse path in [LocalMatrix.md](LocalMatrix.md) remains a
development fallback.
