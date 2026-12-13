# Release Acceptance

## v0.1.0 scaffold review gate

- [ ] `npm run check` passes (lint, typecheck, tests, build).
- [ ] Mobile and desktop previews reviewed in dark and light mode.
- [ ] Onboarding, conversations, chat, composer, search and settings work.
- [ ] Simulated mode is visibly labelled everywhere it matters.
- [ ] No secrets, personal data or real messages in the repository.
- [ ] Synapse/Caddy/push gateway configuration is present and documented.
- [ ] Known limitations and unexecuted validation are stated honestly.

## Family Alpha gate (later, Matrix active)

- [ ] Four members join through native Synapse tokens and room admission.
- [ ] Unauthorized registration and room access are blocked.
- [ ] E2EE 1:1 and group messages work across Canada ↔ India.
- [ ] Offline read/compose and durable outbox survive reload and restart.
- [ ] Web push works on installed iOS Safari and Android Chrome.
- [ ] Device replacement with the recovery key restores history.
- [ ] Server restore drill meets the documented RTO/RPO.
- [ ] Accessibility passes on real screen readers; reduced motion respected.
- [ ] No audit claim; limitations published.
