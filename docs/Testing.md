# Testing

## Automated

| Layer | Coverage |
|---|---|
| Unit | Message grouping, delivery transitions, invite validation, theme, formatting |
| Persistence | Outbox idempotency/ordering/failure; timeline separation/chronology/upsert |
| Component | Composer send/offline/voice; onboarding validation and full flow; settings toggles |
| Build | TypeScript, ESLint, production PWA build |

Commands:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Not yet executable in this environment

- Synapse runtime and Matrix E2EE: Docker is unavailable. Configuration is
  present and YAML-rendered, but not started.
- Real-device web push, installed-PWA storage persistence, iOS background
  behavior, and key recovery: require physical devices and HTTPS.
- `matrix-js-sdk` E2EE round-trip: the SDK is installed and isolated behind a
  lazy adapter; it is not active in simulated mode.

## Device validation checklist (before Family Alpha)

1. Install on iOS Safari (Home Screen) and Android Chrome.
2. Register with a native Synapse token; verify room admission.
3. Send 1:1 and group messages; confirm E2EE and device verification.
4. Replace a device using the recovery key; confirm history restore.
5. Queue a message offline, kill the app, reopen online; confirm one delivery.
6. Web push with the app closed: generic notification, correct room on tap.
7. Storage persistence and eviction behavior; confirm recovery after eviction.
8. iOS no-background-sync expectation; Android background limits.
9. Cross-network test Canada ↔ India.
10. Accessibility: VoiceOver/TalkBack, 200% text, reduced motion, contrast.

## Honesty

Do not claim a test passed unless it was executed. Record environmental
limitations here and in the review report.

## Results — 2026-12-13

### Automated

- `npm run check`: **exit 0** — ESLint clean, TypeScript clean, **61 app tests in 15 files passing**, production PWA build passing.
- Push gateway: `npm test` in `services/push` — **2 tests passing** (health, invalid-endpoint rejection).
- `npm audit --omit=dev`: **0 vulnerabilities**.
- Lighthouse (mobile, `/chats`, simulated mode): **Accessibility 100**, **Best Practices 100**, SEO 63 (intentional `noindex`), CLS 0.074.
- Lighthouse (mobile, real encrypted room): **Accessibility 100**, **Best Practices 100**, SEO 63 (intentional `noindex`).
- Lighthouse (mobile, onboarding): **Accessibility 100**, **Best Practices 100**.
- Added regression tests for white-on-green interaction tokens (base, hover,
  active, focus) in both themes.
- Added Matrix encrypted-file v2 round-trip and tamper-rejection tests, plus
  encrypted local storage round-trip/tamper tests.

### Real Synapse + PostgreSQL validation

Executed against Synapse 1.167.0 with PostgreSQL 17.12:

- Single-use registration token redemption succeeded through the full UIA
  (`m.login.registration_token` + `m.login.dummy`).
- Token reuse was rejected after revocation.
- A private room with `m.room.encryption` was created.
- The first message was stored on the server as `m.room.encrypted` with
  `m.megolm.v1.aes-sha2`; the server has no plaintext.
- A second client sent an encrypted message; the first client decrypted it.
- A third PWA client joined, could not decrypt pre-membership history (correct),
  and its new encrypted message decrypted on the first client.
- Replies, reactions, edits and deletions round-tripped through Matrix events.
- Recovery setup created secret storage, cross-signing and a recovery key; the
  settings surface recognizes that recovery is already configured.
- Offline queueing: a message queued while offline survived a full reload,
  flushed on reconnect, and reached `Delivered` without duplication.
- Existing-account sign-in and recovery restoration: a fresh browser context
  signed in with username/passphrase, restored the key backup with the recovery
  key, and decrypted old text and encrypted media.
- Encrypted attachment: a PNG was encrypted client-side, uploaded, stored as an
  encrypted event, downloaded, decrypted and rendered on the same and a restored
  device.
- PostgreSQL 17.12: Synapse 1.167 started, accepted an invitation token,
  created a room and sent an event. The redundant PostgreSQL 19 instance was
  removed.
- Authorization audit: open registration 401 (token flow), guest registration
  403, public directory requires auth, federation endpoint 404 / 8448 closed,
  non-member room read and join both 403, expired token 401.
- Web Push gateway: `/health` and invalid-endpoint rejection pass; Synapse POSTs
  to the gateway and receives 200. Real browser push delivery was not validated
  because the automation browser cannot grant notification permission.

### Not executed

- Docker/Compose startup (Docker is not installed; `sudo` requires a password).
- Encrypted media and voice upload (no high-level encrypted-upload helper in
  `matrix-js-sdk`; do not add custom crypto).
- Web push delivery (requires HTTPS, VAPID keys, and the push gateway).
- SAS device verification and recovery-key restore on a second device.
- Real-device install, storage eviction, iOS background behavior.
