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

### Known gaps
- Encrypted media/voice, web push, SAS verification and recovery restore remain.
