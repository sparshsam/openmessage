# Architecture

## Shape

```
Presentation (features, components)
        │
        ▼
Domain ports (MessagingPort, StoragePort, PushPort, ClockPort)
        │
        ├── Simulated adapter (current scaffold)
        ├── Matrix adapter (lazy; matrix-js-sdk + Rust/WASM crypto)
        ├── IndexedDB stores (timeline, outbox, settings)
        └── PWA adapters (service worker, web push, install)
```

The PWA is a modular monolith. The homeserver is external and
client-agnostic. There is no custom invitation service and no application API
between clients and Synapse beyond standard Matrix endpoints.

## Source of truth

| Data | Source of truth | Local behavior | Sync |
|---|---|---|---|
| Message events | Synapse event log | Decrypted cache | Matrix sync; outbox for sends |
| Membership | Synapse rooms | Cached | Matrix state events |
| Device keys | Device + encrypted key backup | IndexedDB crypto store | Key backup/SSS |
| Settings | Device | localStorage/IndexedDB | Not synced |
| Drafts/outbox | Device | IndexedDB | Sent when online |
| Attachments | Ciphertext on server | Bounded local cache | On demand |
| Search index | Device | IndexedDB/local index | Never uploaded |
| Recovery key | User | Password manager/print | Only encrypted backup on server |

## Invitations

1. Admin runs `scripts/invite.mjs`.
2. Script calls `POST /_synapse/admin/v1/registration_tokens/new` with
   `uses_allowed: 1` and `expiry_time`.
3. The link is `https://message.kovina.org/join/<token>`.
4. The PWA registers with the standard `m.login.registration_token` UIA stage.
5. An admin invites the account to the family room with a native Matrix invite
   (or approves a knock).
6. Revocation uses the Synapse admin API. A leaked, unredeemed token cannot read
   history; a redeemed account still needs room admission.

## Offline model

- `IndexedDBStore` persists the Matrix sync snapshot and recent live timeline.
- `TimelineStore` persists a bounded decrypted history for offline reading and
  search. It is a cache, not the canonical record.
- `OutboxStore` writes a message before send, assigns a transaction ID, retries
  with backoff, deduplicates by transaction ID, and exposes failed state.
- The outbox flushes on app open, `online`, visibility change and successful
  sync. No background flush is assumed.

## Security boundaries

- `matrix-js-sdk` owns E2EE, device keys, cross-signing, key backup and
  decryption. This repository must not implement cryptographic primitives.
- The Matrix adapter is the only module that talks to the homeserver.
- The service worker only precaches same-origin static assets and displays web
  push notifications. It does not perform Matrix sync or decrypt messages.
- The admin API is never exposed publicly; Caddy denies `/_synapse/admin`.
- Local data is protected by origin isolation, CSP, device disk encryption and
  the user's device lock. It is not hardware-backed.

## Real transport

`MatrixMessagingAdapter` is active when `VITE_MESSAGING_MODE=matrix`. It performs
UIA token registration, sign-in, sync, E2EE text, encrypted-file v2 attachments,
replies, reactions, edits, redaction, room invitations and recovery restore.
Session tokens, decrypted timeline rows and outbox bodies are AES-GCM encrypted
with a non-extractable per-profile browser key. Media is decrypted to in-memory
object URLs rather than persisted in plaintext.

Web Push uses `services/push`: a minimal Matrix push-gateway endpoint that sends
generic Web Push notifications to the subscription stored in the Matrix pusher
data. Caddy exposes it at `PUSH_GATEWAY_DOMAIN`.

## Future native clients

A native client can use the same Synapse, registration tokens, rooms, E2EE and
key backups. PWA-specific modules are isolated; no server-side OpenMessage
protocol is introduced.
