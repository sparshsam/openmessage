# ADR-0001: Mobile-first PWA for the Family Alpha

- **Status:** Accepted for implementation, subject to real-device validation
- **Date:** 2026-12-13
- **Decision owners:** Sparsh Sam (product/architecture)

## Context

The Family Alpha needs invitation-only, end-to-end encrypted messaging between
four people across Canada and India. Native apps and app-store distribution are
deferred. Matrix + Synapse remain the preferred protocol and homeserver.

## Decision

Ship OpenMessage as a **mobile-first, installable PWA**:

- Vite + React + TypeScript, Tailwind CSS, `vite-plugin-pwa`/Workbox.
- `matrix-js-sdk` with Rust crypto via `@matrix-org/matrix-sdk-crypto-wasm`.
- IndexedDB for the Matrix sync store, a bounded decrypted timeline cache, and a
  durable outgoing outbox.
- Synapse 1.167 + PostgreSQL + Caddy + ntfy on one VPS; federation disabled.
- Native Synapse registration tokens for invitations; no custom invite service.
- Web Push via ntfy (or a minimal Sygnal-compatible relay if ntfy's topic bridge
  cannot accept the PWA subscription).

## Consequences

### Accepted

- No reliable background sync on iOS; messages sync when the app is open.
- iOS push requires installation via Safari "Add to Home Screen".
- Notification payloads are generic; no message content.
- Browser key storage is IndexedDB, not a hardware keystore.
- Local storage is best-effort; recovery key is mandatory.
- `matrix-js-sdk` does not provide a durable outbox; this repo implements one.
- The initial authenticated bundle is larger than a normal PWA; the SDK/WASM is
  code-split and cached.

### Mitigations

- Forced recovery-key setup and verification in onboarding.
- Durable outbox with transaction IDs and explicit failed state.
- Strict CSP, no third-party scripts, no remote code.
- `navigator.storage.persist()` request; local data treated as cache.
- Real-device validation gate before feature expansion.

## Rejected alternatives

- **Flutter/native now:** deferred by product decision; the homeserver remains
  client-agnostic.
- **Custom invitation service:** native Synapse registration tokens are simpler
  and already support single-use, expiry and revocation.
- **PWA without Matrix:** would require inventing E2EE and multi-device recovery.
- **Element Web fork:** not OpenMessage's product identity or maintenance path.
