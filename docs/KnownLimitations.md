# Known Limitations

## Current scaffold

- Simulated data only. No Matrix connection, encryption or delivery.
- Matrix adapter is lazy and not wired; `VITE_MESSAGING_MODE=matrix` falls back
  to simulated data with a console warning.
- Synapse/ntfy configuration is not runtime-validated here because Docker is
  unavailable in the authoring environment.
- Web push, installed-PWA storage persistence, key recovery and real-device
  background behavior require physical devices and HTTPS.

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
