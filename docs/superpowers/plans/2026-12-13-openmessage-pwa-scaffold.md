# OpenMessage PWA Scaffold — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a local, public-release-ready OpenMessage repository with a polished, mobile-first PWA scaffold, simulated messaging, tests, CI, and reproducible Synapse/Caddy/ntfy configuration.

**Architecture:** Vite + React + TypeScript PWA. Presentation features depend on domain ports; a simulated adapter supplies synthetic data; a lazy Matrix adapter is isolated behind the same `MessagingPort`. Local persistence modules (outbox, timeline, settings) own IndexedDB. Synapse remains the client-agnostic homeserver.

**Tech Stack:** React 19, Vite 8, TypeScript, Tailwind CSS 4, vite-plugin-pwa/Workbox, Vitest + Testing Library, matrix-js-sdk (lazy adapter), Synapse 1.167 + PostgreSQL + Caddy + ntfy (config only this session).

**Spec:** Approved PWA architecture in the 2026-12-13 review and `docs/decisions/ADR-0001-pwa-architecture.md` (to be written in Task 1).

## Global Constraints

- MIT license; public repository target `sparshsam/openmessage`.
- No credentials, personal data, production data, or secrets committed.
- Do not create a remote repo, push, deploy, buy infrastructure, configure DNS, or modify `sparshsam/kovina`.
- Mobile-first; accessible (WCAG 2.1 AA intent, 44px targets); light and dark appearances designed independently.
- All simulated functionality must be visibly labeled.
- Kovina identity: Inter, Geist Mono, accent `#099019`, calm editorial restraint.
- Matrix/Synapse is the only messaging protocol; no custom crypto.
- Docker is unavailable in this environment: Synapse config is delivered but runtime validation is a blocker.

## Review Focus

- Sending while offline must preserve the message and show pending state, never silently drop it.
- Repeated sends/retries must not duplicate a message.
- Theme switching must not flash or lose scroll/state.
- The composer must remain usable with a keyboard open on a 390px viewport.
- Simulated mode must never be mistaken for live encrypted messaging.

---

### Task 1: Repository foundation

**Files:** Create `README.md`, `LICENSE`, `AGENTS.md`, `CLAUDE.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `SUPPORT.md`, `CODE_OF_CONDUCT.md`, `VERSIONING.md`, `.gitignore`, `.env.example`, `docs/decisions/ADR-0001-pwa-architecture.md`, `docs/EcosystemOrientation.md`.

- [x] Initialize git, create directories.
- [ ] Write governance and architecture documents.
- [ ] Commit: `chore: initialize OpenMessage repository`.

### Task 2: PWA scaffold and design tokens

**Files:** `package.json`, `tsconfig*.json`, `vite.config.ts`, `eslint.config.js`, `index.html`, `src/main.tsx`, `src/styles/tokens.css`, `src/styles/app.css`, `src/sw.ts`, `src/vite-env.d.ts`, `src/core/pwa/usePwa.ts`, icon source + generated icons.

- [ ] Install dependencies and lockfile.
- [ ] Generate provisional 1024 icon source and platform icons.
- [ ] Configure Vite PWA (injectManifest, shell precache, update prompt).
- [ ] Verify `npm run build` succeeds.
- [ ] Commit: `feat: add PWA scaffold and design tokens`.

### Task 3: Domain, simulation, persistence (TDD)

**Files:** `src/core/messaging/ports.ts`, `src/core/messaging/simulatedAdapter.ts`, `src/core/messaging/grouping.ts`, `src/core/messaging/delivery.ts`, `src/core/outbox/outboxStore.ts`, `src/core/timeline/timelineStore.ts`, `src/core/identity/invite.ts`, `src/core/matrix/matrixAdapter.ts`, tests under `src/**/__tests__`.

- [ ] Write failing tests for message grouping, delivery transitions, outbox idempotency, invite validation.
- [ ] Implement domain modules and simulated adapter.
- [ ] Add lazy matrix-js-sdk adapter behind `MessagingPort` (not active in simulated mode).
- [ ] Run tests; commit: `feat: add messaging domain and durable outbox`.

### Task 4: App shell and design system

**Files:** `src/App.tsx`, `src/components/*`, `src/core/design/*`, `src/features/shell/*`, tests.

- [ ] Build header, responsive navigation, theme controller, monograms, paper/ink surfaces.
- [ ] Test shell rendering, theme toggle, nav.
- [ ] Commit: `feat: add responsive app shell and design system`.

### Task 5: Onboarding

**Files:** `src/features/onboarding/*`, tests.

- [ ] Welcome, install guidance, invite token, profile, recovery key steps.
- [ ] Validate invite input and recovery-key acknowledgement.
- [ ] Test flow transitions.
- [ ] Commit: `feat: add invitation-only onboarding`.

### Task 6: Conversations, chat, composer

**Files:** `src/features/conversations/*`, `src/features/chat/*`, tests.

- [ ] Conversation list, group + DMs, search, unread treatment.
- [ ] Timeline grouping, replies, reactions, media/voice previews, delivery states.
- [ ] Composer with autosize, attachment menu, send, simulated offline queue.
- [ ] Test send, pending state, grouping.
- [ ] Commit: `feat: add conversations and interactive messaging`.

### Task 7: Settings, install, update

**Files:** `src/features/settings/*`, `src/features/install/*`, tests.

- [ ] Appearance, notifications, privacy, storage, recovery, install, about.
- [ ] PWA install prompt + iOS guidance; update prompt; simulated-mode banner.
- [ ] Test toggles and install state.
- [ ] Commit: `feat: add settings, install and update surfaces`.

### Task 8: Infrastructure configurations

**Files:** `infra/compose.dev.yaml`, `infra/compose.prod.yaml`, `infra/caddy/Caddyfile`, `infra/synapse/homeserver.yaml`, `infra/ntfy/server.yml`, `infra/.env.example`, `scripts/invite.mjs`, `scripts/backup.sh`, `scripts/restore.sh`, `docs/Deployment.md`, `docs/Recovery.md`, `docs/Infrastructure.md`.

- [ ] Synapse with federation off, registration tokens, authenticated media, rate limits.
- [ ] Caddy static PWA + `/_matrix` proxy + admin denial; ntfy push gateway.
- [ ] Invite token CLI; encrypted backup/restore scripts; health checks.
- [ ] Document first-boot irreversible identity settings.
- [ ] Commit: `feat: add reproducible Synapse and deployment configuration`.

### Task 9: Verification and review

**Files:** `.github/workflows/ci.yml`, `.github/workflows/codeql.yml`, `.github/dependabot.yml`, screenshots, `docs/Testing.md`.

- [ ] Run lint, typecheck, tests, build.
- [ ] Start preview; capture mobile and desktop screenshots.
- [ ] Run Lighthouse/accessibility check if available.
- [ ] Record results, blockers, approval decisions.
- [ ] Commit: `test: verify PWA scaffold and record review evidence`.
