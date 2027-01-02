# Dependencies and Licensing

## Application license

OpenMessage is **GPL-3.0-only** licensed. The app is a PWA using Apache-2.0 client
libraries; it does not link AGPL client code. Synapse and the push gateway are separate
network services, not distributed as part of the app binary.

## Primary dependencies

| Dependency | Purpose | License |
|---|---|---|
| React / React DOM | UI | MIT |
| Vite / Vitest | build/test | MIT |
| Tailwind CSS | styling | MIT |
| React Router | routing | MIT |
| matrix-js-sdk | Matrix transport/E2EE (lazy, not active) | Apache-2.0 |
| @matrix-org/matrix-sdk-crypto-wasm | Rust crypto/WASM | Apache-2.0 |
| idb | IndexedDB wrapper | ISC |
| lucide-react | icons | ISC |
| @fontsource-variable/inter, geist-mono | local fonts | OFL-1.1 |

## Infrastructure

| Component | License |
|---|---|
| Synapse | AGPL-3.0-or-later (or Element commercial) |
| web-push (gateway) | MIT |
| Caddy | Apache-2.0 |
| PostgreSQL | PostgreSQL License |

## Policy

- No dependency may duplicate Matrix E2EE, sync, key backup or storage.
- No telemetry, analytics, advertising or remote-code dependencies.
- Lockfile committed; Dependabot enabled; `npm audit --omit=dev` reviewed.
- Add a dependency only with a clear purpose and license compatibility.
- Regenerate a third-party notice/SBOM before a public release.
