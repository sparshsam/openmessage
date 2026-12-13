# Ecosystem Orientation

- **Kovina default branch:** `main`
- **Commit inspected:** `39670fda0ed13115f9e242555d88a9a4a1c2181c`
- **Standards:** v1.2.0 (manifest 1.2.0), inspected 2026-12-13
- **Parent repository modified:** no

## Applicable standards

Manifesto, Brand Guidelines, Design Playbook, Security & Privacy, Data Storage,
Navigation, Accessibility, Performance, App Icon, PWA, Project Structure,
Documentation, Testing, Release Process, Agent Governance.

## Product-specific interpretations

- Private messaging requires identity; it is a homeserver account, not a
  Kovina-wide account.
- The homeserver is canonical for message order and membership; the device is
  canonical for drafts, settings and local cache.
- E2EE deletion cannot guarantee erasure on a recipient device; the UI says so.
- APNs/FCM are unavoidable push transports; payloads are generic.
- Browser key storage is IndexedDB; no hardware-backed key attestation.
- Design exceptions: message surfaces, subtle motion, haptics, functional
  notifications.

## Gaps recorded for future standards work

No Kovina standard yet covers messaging protocols, multi-device key recovery,
push privacy, synchronization consistency or stateful server operations. This
repository documents those decisions locally in `docs/` and `docs/decisions/`.
