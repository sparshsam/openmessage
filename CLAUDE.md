# OpenMessage — Agent Instructions

This project follows the Kovina ecosystem standards:
https://github.com/sparshsam/kovina/tree/main/standards

## Commands

```bash
npm run dev          # Vite dev server
npm run build        # typecheck + production PWA build
npm run preview      # serve production build
npm run lint         # ESLint
npm run typecheck    # TypeScript project check
npm run test         # Vitest
npm run check        # all gates
npm run icons        # regenerate PWA icons from assets/app-icon/icon-source.png
```

## Rules

1. Feature branches only. Do not commit directly to `main`. No force push.
2. Every behavior change gets a test that failed first.
3. Never commit `.env`, credentials, tokens, real messages or personal data.
4. Keep the simulated adapter's data synthetic and visibly labelled.
5. Do not add a dependency that duplicates `matrix-js-sdk` crypto, sync or storage.
6. Do not add telemetry, analytics, advertising or remote code.
7. Run `npm run check` before reporting completion.
8. Do not modify the parent `kovina` repository.
9. Do not create a remote, push, deploy or provision infrastructure without approval.
10. Report blockers and unexecuted validation honestly.

## Architecture boundaries

- `src/core/messaging/ports.ts` — the only interface features use for messaging.
- `src/core/matrix/` — Matrix adapter; lazy import only.
- `src/core/outbox/`, `src/core/timeline/` — IndexedDB persistence.
- `src/core/design/` — tokens and theme.
- `src/features/` — presentation and feature state.
- `src/sw.ts` — service worker: shell precache, web push display.

## Current validation state

- PWA shell, simulated flows, tests and build are executable locally.
- Docker is unavailable in the authoring environment, so Synapse was not run.
- Web push, real-device install, E2EE and background behavior require validation
  on physical iOS/Android devices with a running homeserver.
