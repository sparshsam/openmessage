<p align="center">
  <img src="public/icons/icon-192.png" width="88" height="88" alt="OpenMessage">
</p>

<h1 align="center">OpenMessage</h1>
<p align="center"><strong>Private, invitation-only messaging for the people who matter.</strong></p>
<p align="center">A mobile-first, installable PWA in the Kovina Open Collection.</p>

<p align="center">
  <a href="docs/Architecture.md">Architecture</a> ·
  <a href="docs/Development.md">Development</a> ·
  <a href="docs/Deployment.md">Deployment</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

---

## Preview

| Mobile · dark | Mobile · light | Desktop · dark |
|---|---|---|
| ![Mobile dark](assets/screenshots/chats-mobile-dark.png) | ![Mobile light](assets/screenshots/chats-mobile-light.png) | ![Desktop dark](assets/screenshots/home-desktop-dark.png) |

More screenshots are in [`assets/screenshots/`](assets/screenshots).

> **Status: v0.1.0.** Simulated mode is the default for UI development. Set
> `VITE_MESSAGING_MODE=matrix` and `VITE_MATRIX_HOMESERVER_URL` to use the real
> Matrix adapter: invitation-only registration, sign-in, E2EE text and encrypted
> attachments/voice, replies, reactions, edits, deletion, room invites, recovery
> setup/restore and Web Push pusher registration. SAS device verification and
> real-device push delivery remain. See [KnownLimitations.md](docs/KnownLimitations.md).

## What this is

OpenMessage is a private family messaging client built on Matrix and Synapse.
Membership is invitation-only. Message content is designed to be end-to-end
encrypted, with offline reading, queued composition, recovery keys and web push.

The Family Alpha is a **mobile-first PWA**: install it from the browser, open it
from the home screen, and use the same homeserver later from a native client if
the web constraints become unacceptable.

## Current scaffold

- Onboarding: install guidance, invitation token, profile, recovery key
- Conversations: family group and direct messages
- Chat: message grouping, replies, reactions, delivery states, media and voice previews
- Composer: offline queue, retry, simulated delivery
- Settings: appearance, notifications, privacy, storage, recovery, install
- Local persistence: IndexedDB outbox and timeline stores
- PWA: manifest, offline shell, update prompt, install prompt
- Infrastructure: Synapse + PostgreSQL + Caddy + Web Push gateway configuration
- CI: lint, typecheck, tests, build, CodeQL

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173
npm run check        # lint + typecheck + tests + build
npm run preview      # production PWA build at http://localhost:4173
```

`VITE_MESSAGING_MODE=simulated` is the default. The Matrix adapter is present but
inactive until a homeserver is configured.

## Structure

```
src/core/         domain, ports, Matrix adapter, storage, outbox, design tokens
src/features/     onboarding, conversations, chat, search, settings
src/components/   shared shell and primitives
src/sw.ts         service worker (shell precache + web push)
infra/            Synapse, PostgreSQL, Caddy and backup configuration
services/push/    Minimal Matrix Web Push gateway
docs/             architecture, design, threat model, deployment, recovery
```

## Security

No credentials, personal data or production messages belong in this repository.
See [SECURITY.md](SECURITY.md) and [docs/ThreatModel.md](docs/ThreatModel.md).

This project has not been independently security-audited. Do not describe it as
audited.

## License

This project is licensed under the [GNU General Public License v3.0 only](https://www.gnu.org/licenses/gpl-3.0.html) (GPL-3.0-only). See [LICENSE](LICENSE), [NOTICE](NOTICE), and [TRADEMARKS.md](TRADEMARKS.md).

Copyright © 2026–2027 Sparsh Sam.

Kovina, the Kovina wordmark, application icons, and official visual identities are trademarks and brand assets of Sparsh Sam, All Rights Reserved, and are not licensed under GPL-3.0-only. See [TRADEMARKS.md](TRADEMARKS.md).

---

<p align="center">
  <strong>Part of the Kovina Open Collection</strong><br>
  <em>Personal software. Forged to last.</em><br>
  <a href="https://github.com/sparshsam/openreader">OpenReader</a> · <a href="https://github.com/sparshsam/opensnap">OpenSnap</a> · <a href="https://github.com/sparshsam/opencalc">OpenCalc</a> · <a href="https://github.com/sparshsam/OpenConvert">OpenConvert</a> · <a href="https://github.com/sparshsam/opentime">OpenTime</a> · <a href="https://github.com/sparshsam/openresume">OpenResume</a><br>
  <a href="https://github.com/sparshsam/opendoodle">OpenDoodle</a> · <a href="https://github.com/sparshsam/openpalette">OpenPalette</a> · <a href="https://github.com/sparshsam/OpenTone">OpenTone</a> · <a href="https://github.com/sparshsam/openvibes">OpenVibes</a> · <a href="https://github.com/sparshsam/openjournal">OpenJournal</a> · <a href="https://github.com/sparshsam/openledger">OpenLedger</a><br>
  <a href="https://github.com/sparshsam/opensprout">OpenSprout</a> · <a href="https://github.com/sparshsam/opensend">OpenSend</a> · <a href="https://github.com/sparshsam/openmessage">OpenMessage</a> · <a href="https://github.com/sparshsam/openproof">OpenProof</a> · <a href="https://github.com/sparshsam/openscrabble">OpenScrabble</a> · <a href="https://github.com/sparshsam/openstudio">OpenStudio</a><br>
  <a href="https://kovina.org">Website</a> · <a href="https://github.com/sparshsam/kovina">Open Collection</a> · <a href="https://github.com/sparshsam/kovina/tree/main/standards">Standards</a><br>
  <em>Free. Open source. Built to last.</em>
</p>
