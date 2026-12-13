# Requirements

Source of truth: the product owner's 2026-12-13 brief. This file records only
what is confirmed and what is deferred.

## Family Alpha scope

- Invitation-only four-member family network between Canada and India.
- Native Synapse registration tokens; no public registration.
- E2EE individual and family-group messaging.
- Text, images, video, documents, voice messages.
- Replies, reactions, editing, deletion with honest limits, read receipts,
  local search, mute, attachment controls.
- Offline reading and composition; durable outbox; delivery states.
- Web push with generic payloads; configurable notification privacy.
- Device registration/revocation; recovery key and documented recovery.
- Calm, accessible, mobile-first PWA with desktop responsiveness.
- Self-hostable Synapse/Caddy/push gateway; encrypted backups; documented recovery.

## Confirmed constraints

- No advertising, telemetry, engagement mechanics or public profiles.
- No custom cryptography; no agent access to message content by default.
- Simulated functionality is labelled.
- No app-store or native client in this phase.
- No remote repository, deployment, DNS change or paid infrastructure without
  approval.

## Deferred

Voice/video calls, public communities, stories/status, bots, AI conversation
features, business messaging, payments, cross-app Kovina accounts, federation,
plugins, P2P fallback transports, native clients, app-store distribution.
