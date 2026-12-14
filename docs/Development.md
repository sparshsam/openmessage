# Development

## Prerequisites

- Node.js 22 or newer (CI uses 24)
- npm 11+
- Docker + Compose for the Synapse environment (not required for the simulated PWA)

## Commands

```bash
npm install
npm run dev          # Vite at http://localhost:5173
npm run lint
npm run typecheck
npm run test
npm run build        # typecheck + production PWA
npm run preview      # production build at http://localhost:4173
npm run check        # all gates
npm run icons        # regenerate icons from assets/app-icon/icon-source.png
```

## Modes

`VITE_MESSAGING_MODE=simulated` is the default. The app uses synthetic
conversations and never sends network messages.

`VITE_MESSAGING_MODE=matrix` is reserved. The Matrix transport entry point is
`src/core/matrix/matrixClient.ts`; it is lazy-loaded and not wired into the app
until a homeserver is available for device validation. The app warns and falls
back to simulated mode.

## Environment

Copy `.env.example` to `.env.local` for local public client values. Never put
secrets in `VITE_*` variables. Infrastructure secrets belong in `infra/.env`.

## PWA testing

Service workers run from the production build:

```bash
npm run build
npm run preview
```

Open `http://localhost:4173`, install the app, then verify the manifest, offline
shell and update prompt. Web push requires HTTPS or localhost and, on iOS, a
Home Screen installation.

## Code layout

- `src/core/messaging/ports.ts` — the messaging interface features use.
- `src/core/messaging/simulatedAdapter.ts` — synthetic transport.
- `src/core/matrix/` — lazy Matrix SDK entry point.
- `src/core/outbox/`, `src/core/timeline/` — IndexedDB persistence.
- `src/core/settings/` — app state, theme and local settings.
- `src/features/` — onboarding, conversations, chat, search, settings, install.
- `src/components/` — shared primitives and shell.
- `src/sw.ts` — service worker precache + web push display.
- `infra/` — Synapse, PostgreSQL, Caddy and backups.
- `services/push/` — Web Push gateway.

## Rules

- Write the failing test before behavior changes.
- Keep features dependent on ports, not the Matrix SDK.
- Do not duplicate Matrix crypto, sync or key backup.
- Run `npm run check` before reporting completion.
