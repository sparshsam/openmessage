# OpenMessage — Agent Instructions

This project follows the Kovina ecosystem standards:
https://github.com/sparshsam/kovina/tree/main/standards

**Read `AGENTS.md` first.** It is authoritative for product vision, modularity,
architecture boundaries, current state, limitations, deployment strategy,
startup/shutdown and next-session priorities. This file contains only immediate
operating rules and commands.

## Commands

```bash
npm install
npm run dev          # simulated mode by default
npm run check        # lint + typecheck + tests + build
npm run build        # production PWA
npm run preview      # http://localhost:4173
npm run test
npm run lint
npm run typecheck
npm run icons
cd services/push && npm test
```

Matrix-mode local build:

```bash
VITE_MESSAGING_MODE=matrix \
VITE_MATRIX_HOMESERVER_URL=http://localhost:8008 \
VITE_PUSH_GATEWAY_URL=http://127.0.0.1:2586 \
VITE_WEB_PUSH_PUBLIC_KEY=<vapid-public> \
npm run build && npm run preview
```

## Rules

1. Feature branches only; no direct `main` unless the founder explicitly asks.
   No force push.
2. Write the failing test before behavior changes.
3. Never commit `.env`, credentials, tokens, recovery keys, real messages,
   personal data or local databases. `.env.example` files are placeholders only.
4. Keep presentation dependent on `src/core/messaging` ports, not `matrix-js-sdk`
   or IndexedDB directly.
5. Do not duplicate Matrix E2EE, sync, key backup or encrypted-media primitives.
   No custom cryptography.
6. Preserve the approved UX and navigation. The UI is provisional; do not
   redesign without founder approval.
7. No telemetry, ads, engagement mechanics or remote code.
8. Do not claim an independent security audit.
9. Do not deploy, purchase infrastructure, configure DNS or modify the parent
   `kovina` repository without explicit approval.
10. Run `npm run check` before reporting completion.

## Current state

- `main` contains the real Matrix integration, encrypted media/voice,
  recovery restore, device/session controls, SAS verification UI, per-room mute,
  encrypted local storage, push gateway and PostgreSQL 17.12 config.
- 61 app tests + 2 gateway tests pass; production audit is clean.
- Outstanding: two-device SAS completion, real microphone/voice test, real push
  delivery, Docker Compose validation, full sign-out/switch automation.
- Local development uses PostgreSQL 17.12 `:55433`, Synapse `:8008`, push `:2586`,
  preview `:4173`. See `AGENTS.md` for startup/shutdown; never delete
  `infra/local/data/pg17`, `infra/local/homeserver.yaml`, signing keys or
  `.venv-synapse`.
