# OpenMessage — Agent Operating Notes

> Read `CLAUDE.md` for commands and repository rules. Read the Kovina standards
> before changing product behavior or design.

## Product

OpenMessage is a private, invitation-only family messaging PWA in the Kovina
Open Collection. It is independently usable. It does not require OpenMail,
OpenSend, OpenReader or any other Kovina app.

- Display name: `OpenMessage`
- Repository slug: `openmessage`
- Intended public home: `message.kovina.org`
- Family Alpha target: four members
- Current status: simulated scaffold; Matrix wiring pending validation

## Non-negotiables

- End-to-end encryption is a release requirement. Never add a plaintext message path.
- No custom cryptography. Delegate E2EE to `matrix-js-sdk` and its Rust/WASM crypto.
- No public registration. Invitations are native Synapse registration tokens.
- No advertising, telemetry or engagement mechanics.
- Simulated functionality must be visibly labelled.
- Do not commit secrets, real family content or personal data.
- Do not claim an independent security audit.

## Architecture

Presentation features depend on the `MessagingPort` interface. The simulated
adapter supplies synthetic data. The Matrix adapter is isolated in
`src/core/matrix/` and may only be imported lazily. Storage modules own
IndexedDB; features never open a database directly.

Dependency direction:

```
features → core/domain/ports → adapters (Matrix, storage, push, platform)
```

## Visual identity

Calm editorial craft: Inter, Geist Mono, Kovina green `#099019`, ink and paper
surfaces, generous spacing, typography-led hierarchy. Dark mode is the primary
design; light mode is independently designed. No gradients, no generic card
grids, no dashboard chrome. Motion is quiet and reduced-motion aware.

See `docs/DesignDirection.md` and the Kovina standards.

## Where things live

- `docs/Architecture.md` — modules, data flow, source of truth
- `docs/Modularity.md` — boundaries and dependency rules
- `docs/ThreatModel.md` — threats and mitigations
- `docs/Testing.md` — test strategy
- `docs/Deployment.md` — Synapse/Caddy/ntfy deployment
- `docs/Recovery.md` — backup and key recovery
- `infra/` — reproducible infrastructure configuration
