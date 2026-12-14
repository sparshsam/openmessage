# OpenMessage — Agent Operating Notes

> **Authoritative handoff for future agents.** Read this file first.
> `CLAUDE.md` holds only commands, boundaries and immediate rules.

## Product vision

OpenMessage is a private, invitation-only messaging application for a four-person
family network between Canada and India. It is part of the Kovina Open Collection
and is built to be owned, understood and kept.

**Tagline:** Private, invitation-only messaging for the people who matter.

The product is not competing with mass-market messengers. Success is four family
members choosing to use it consistently, with their conversations end-to-end
encrypted and their data portable.

## Kovina principles

- Personal software. Forged to last.
- Privacy by design; no ads, telemetry, engagement loops or public profiles.
- Local-first where practical; the network is a sync layer, not the owner of data.
- Open standards and portable data; no lock-in.
- Calm, editorial, accessible design; no dashboard aesthetics.
- Use boring, maintained technology. No custom cryptography.
- Documentation and tests are part of shipping.
- Never claim an independent security audit.

## Modularity philosophy

> Independent by design. Coherent by intention.

- Presentation (React features/components) depends on domain ports, never directly
  on `matrix-js-sdk` or IndexedDB.
- `src/core/matrix/` is the only Matrix SDK consumer and is dynamically imported.
- `src/core/timeline/`, `src/core/outbox/`, `src/core/storage/` own persistence.
- `src/core/identity/` owns identity validation independent of Matrix.
- `src/services`/`services/push` are infrastructure, not app runtime.
- No premature shared Kovina SDK, plugin framework or microservices.

Dependency direction: `features → domain/ports → adapters`.

## Current stack

- PWA: React 19, Vite 8, TypeScript, Tailwind CSS 4, React Router.
- PWA lifecycle: `vite-plugin-pwa` (injectManifest), Workbox, service worker.
- Messaging: `matrix-js-sdk` 45.2.0 + Rust/WASM crypto, Synapse 1.167.
- Storage: IndexedDB via `idb`; AES-GCM local encryption via WebCrypto.
- Database: PostgreSQL **17.12** (local embedded and Compose pin).
- Server: Caddy 2.11.9, Synapse 1.167.0, minimal Node Web Push gateway.
- Tests: Vitest + Testing Library; Node test runner for the push gateway.
- CI: GitHub Actions (lint, typecheck, tests, build) + CodeQL + Dependabot.

## Repository layout

```
src/
  core/        domain types/ports, Matrix adapter, storage, design, PWA/push
  features/    onboarding, auth/sign-in, conversations, chat, search, settings
  components/  shared shell, buttons, badges, modals
  sw.ts        service worker: shell cache + generic web push display
services/push/ minimal Matrix push gateway + VAPID + tests
infra/         Synapse/Postgres/Caddy Compose, Caddyfile, local dev harness
scripts/       invite CLI, backup/restore, healthcheck, Matrix validation
docs/          architecture, security audit, deployment, recovery, testing
```

## Commands

```bash
npm install
npm run dev            # simulated mode default
npm run check          # lint + typecheck + tests + build
npm run build          # production PWA
npm run preview        # serve dist
npm run test
npm run lint
npm run typecheck
npm run icons
cd services/push && npm test
```

Matrix-mode build (local):

```bash
VITE_MESSAGING_MODE=matrix \
VITE_MATRIX_HOMESERVER_URL=http://localhost:8008 \
VITE_PUSH_GATEWAY_URL=http://127.0.0.1:2586 \
VITE_WEB_PUSH_PUBLIC_KEY=<vapid-public> \
npm run build && npm run preview
```

## Implemented and validated

- Invitation-only native Synapse registration tokens through UIA; expiry,
  single-use and revocation; no public/guest registration.
- Sign-in, session resume, sign-out with local cleanup, account switching.
- Real-time Matrix sync; E2EE individual and group text.
- Replies, reactions, edit, delete/redaction with honest deletion limits.
- Encrypted-file v2 attachments (AES-256-CTR + SHA-256 ciphertext hash) and
  encrypted voice send/playback path; safe image MIME allowlist.
- Key backup, recovery-key setup and recovery restoration on a fresh browser.
- Device listing, revocation, SAS emoji verification request/UI; per-conversation
  mute through Matrix push rules.
- Durable offline outbox; pending messages preserved across sync/reload and
  flushed once on reconnect with transaction IDs.
- Local session/timeline/outbox encryption with a non-extractable AES-GCM key.
- Matrix→gateway push notify path; gateway health, endpoint validation,
  IP allowlist option, rate limit, payload/device caps.
- PostgreSQL 17.12 validation: registration, room creation and event send.
- Authorization audit: non-member reads/joins 403; federation 404/8448 closed;
  guest 403; expired/reused invitations 401; admin API denied at Caddy.
- Accessibility: main landmarks; Lighthouse 100 on onboarding and encrypted room.
- 61 app tests, 2 push gateway tests, 0 production audit vulnerabilities.

## Outstanding and unvalidated

- **SAS completion across two devices** with both holding the account’s
  cross-signing keys was not observed in automation; implementation exists.
- Real voice recording/playback on physical devices (no microphone here).
- Real browser push delivery (needs notification permission, HTTPS, real device).
- Full logout → account switch → storage cleanup automated sequence.
- Docker Compose startup; Docker is not installed in this environment.
- iOS/Android installed-PWA behavior, storage eviction, background limits.
- No independent security audit.

## Security notes

- E2EE via Matrix Olm/Megolm; no custom crypto. Encrypted attachments follow the
  Matrix v2 spec using WebCrypto.
- Session token, decrypted timeline and outbox are AES-GCM encrypted with a
  non-extractable per-profile key. Same-origin XSS or a compromised profile can
  still use that key; the Matrix SDK crypto store is SDK-managed.
- Admin can manage accounts/devices but cannot decrypt messages.
- Push payloads are generic; no message content. Endpoint strings are not logged.
- Server metadata remains visible to the homeserver operator.
- Never commit real family data, tokens, recovery keys or secrets.

## UX status

The founder approved the current UX direction: ink/paper palette, seal send
button, editorial typography, mobile-first conversations and calm Settings.
**The UI is provisional** and will receive a separate design refinement. Do not
redesign or change navigation/layout without founder approval.

## Deployment strategy (not executed)

- PWA served by Caddy on a VPS; **no Vercel requirement**.
- Public host: `message.kovina.org`; push gateway: `gateway.message.kovina.org`;
  both through Cloudflare DNS. Use DNS-only initially for Matrix WebSockets and
  uploads.
- One VPS: Synapse 1.167 + PostgreSQL 17.12 + Caddy 2.11.9 + push gateway.
- Federation disabled; registration token only; admin API denied at Caddy.
- Encrypted backups to R2/B2; restore drill; VAPID keypair; HTTPS.
- Docker/Compose is the reproducible target; see `docs/DockerWSL.md`.
- No DNS, infrastructure purchase or deployment has been performed.

## Reproducible local startup/shutdown

Persistent local data lives in ignored paths (`infra/local/data/pg17`,
`infra/local/homeserver.yaml`, signing key, `.venv-synapse`, media). Never delete
these during shutdown.

```bash
# Start PostgreSQL 17.12 (port 55433)
cd infra/local
LOCAL_PG_PASSWORD='<local-db-password>' node postgres.mjs &

# Start Synapse (port 8008) — config is local/ignored
cd ../..
.venv-synapse/bin/python -m synapse.app.homeserver \
  --config-path infra/local/homeserver.yaml &

# Start the push gateway (port 2586)
cd services/push
VAPID_PUBLIC_KEY=<public> VAPID_PRIVATE_KEY=<private> node server.mjs &
cd ../..

# Build and serve the PWA (port 4173)
VITE_MESSAGING_MODE=matrix VITE_MATRIX_HOMESERVER_URL=http://localhost:8008 \
VITE_PUSH_GATEWAY_URL=http://127.0.0.1:2586 \
VITE_WEB_PUSH_PUBLIC_KEY=<public> npm run build && npm run preview
```

```bash
# Safe shutdown: stop processes, keep data
for port in 4173 2586 8008; do
  pid=$(ss -ltnp "sport = :$port" 2>/dev/null | sed -n 's/.*pid=\([0-9]*\).*/\1/p' | head -1)
  [ -n "$pid" ] && kill "$pid"
done
pgrep -f '[n]ode postgres.mjs' | xargs -r kill   # embedded PostgreSQL handles SIGTERM
```

`infra/local/homeserver.yaml` and `.venv-synapse` are intentionally untracked.
Recreate the Synapse config with the commands in `docs/LocalMatrix.md` on a fresh
clone; VAPID keys are local secrets and must be regenerated, not committed.

## Next session priorities

1. Complete outstanding functional/security validation (SAS on two restored
   devices, voice on real hardware, push delivery, full sign-out/switch).
2. Refine UI with the founder; UI is approved but provisional.
3. Validate Docker Compose and production readiness.
4. Select infrastructure and deploy.
5. Connect `message.kovina.org` through Cloudflare.
6. Begin private Family Alpha.

## Session state (2026-12-13)

Branch `main` contains the merged PWA, real Matrix transport, encrypted media,
recovery, device controls, push gateway, PostgreSQL 17.12 standardization and
audits. No production release was published. Docker and public deployment remain
pending founder approval.
