# Changelog

All notable changes to OpenMessage are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/) and [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Local repository foundation, governance files and architecture decision records.
- Mobile-first PWA scaffold with independent light and dark appearances.
- Simulated messaging domain: conversations, family group, replies, reactions,
  delivery states, media and voice previews, durable outbox.
- Invitation-only onboarding with simulated token redemption and recovery key.
- Settings, install guidance, update prompt and local search.
- Reproducible Synapse, PostgreSQL, Caddy and ntfy configuration.
- CI, CodeQL, Dependabot and test suites.

## [0.1.0] — 2026-12-13

Initial scaffold plus real Matrix mode.

### Added
- Shared `Button` component and interaction tokens; white primary-button text
  with accessible hover/focus/pressed green states in both themes.
- Matrix adapter: UIA registration with native Synapse tokens, login, sync, room
  invitations, E2EE text, replies, reactions, edit, delete and offline outbox.
- Recovery setup with secret storage, cross-signing and a one-time recovery key.
- Local Synapse 1.167 + PostgreSQL 19 validation path without Docker.

### Added after the first milestone
- Matrix encrypted-file v2 attachments and voice recording/sending.
- Existing-account sign-in and recovery-key restoration.
- Encrypted local session, timeline and outbox storage with a non-extractable
  browser key.
- Offline local pending messages preserved across sync/reload and flushed once.
- Read receipts, typing indicators, media auto-download and notification toggles
  wired to behavior.
- Minimal Web Push gateway and Matrix pusher registration.
- PostgreSQL 17.12 and 19 validation; authorization and invitation audit.

### Known gaps
- SAS device verification and real-device push delivery remain.
