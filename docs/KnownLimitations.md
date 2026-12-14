# Known Limitations

## Current scaffold

- Simulated mode is the default. `VITE_MESSAGING_MODE=matrix` enables the real
  Matrix adapter; it never silently falls back to simulation.
- Real mode supports registration/login, sync, E2EE text, replies, reactions,
  edits, deletion, room invitations and recovery-key setup.
- Encrypted images/files/voice are implemented with the Matrix encrypted-file v2
  spec and WebCrypto. Real voice recording requires microphone permission and
  was not exercised here; the audio send path shares the verified attachment
  encryption implementation.
- Web Push gateway and pusher registration are implemented. Real push delivery
  was not validated because the automation browser cannot grant notification
  permission. iOS/Android delivery requires real devices and HTTPS.
- **SAS emoji verification is implemented** in the adapter and Settings UI.
  Cross-device completion was not observed in automation: the second browser
  device had not restored the account's cross-signing keys. Emoji/QR completion
  needs a retest with two devices that both hold the account's keys.
- Device listing, session revocation and per-conversation mute are implemented.
- Sign-out clears the session, encrypted timeline, outbox and media URLs; local
  account switching is supported through `/signin`. Automated validation of the
  full switch/cleanup sequence remains.
- Local session tokens, decrypted timeline and outbox are encrypted with a
  non-extractable per-profile AES-GCM key. This does not protect against XSS or a
  compromised browser profile; the Matrix SDK's Rust crypto store is managed by
  the SDK.
- Docker/Compose was not started here; Synapse 1.167 was validated against
  PostgreSQL 17.12 using the local fallback in [LocalMatrix.md](LocalMatrix.md).
- Installed-PWA storage persistence and iOS background behavior require physical
  devices and HTTPS.

## PWA platform limits (accepted for Family Alpha)

- No Background Sync/Periodic Sync/Background Fetch on iOS; messages sync while
  the app is open.
- iOS web push only works for a Home Screen–installed app, after a user gesture.
- Android push routes through FCM; iOS push routes through APNs.
- Notification payloads are generic; no sender or message content.
- Browser key storage is IndexedDB, not a hardware keystore. Origin isolation,
  CSP and device disk encryption are the protections.
- Browser storage is best-effort and may be evicted. The recovery key restores
  history; local offline history may be lost until then.
- `matrix-js-sdk` persists only the recent timeline; OpenMessage adds a bounded
  decrypted timeline cache.
- `matrix-js-sdk` does not provide a durable outbox; OpenMessage adds one.
- Initial authenticated bundle includes the SDK/WASM and is larger than a normal
  PWA. It is code-split and cached.
- Authenticated media is fetched through the SDK as blob URLs; raw `mxc://`
  images cannot attach auth headers in a browser.
- No native widgets, notification actions, calls or app-store distribution.
- No independent security audit. Do not claim one.
