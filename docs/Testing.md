# Testing

## Automated

| Layer | Coverage |
|---|---|
| Unit | Message grouping, delivery transitions, invite validation, theme, formatting |
| Persistence | Outbox idempotency/ordering/failure; timeline separation/chronology/upsert |
| Component | Composer send/offline/voice; onboarding validation and full flow; settings toggles |
| Build | TypeScript, ESLint, production PWA build |

Commands:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Not yet executable in this environment

- Synapse runtime and Matrix E2EE: Docker is unavailable. Configuration is
  present and YAML-rendered, but not started.
- Real-device web push, installed-PWA storage persistence, iOS background
  behavior, and key recovery: require physical devices and HTTPS.
- `matrix-js-sdk` E2EE round-trip: the SDK is installed and isolated behind a
  lazy adapter; it is not active in simulated mode.

## Device validation checklist (before Family Alpha)

1. Install on iOS Safari (Home Screen) and Android Chrome.
2. Register with a native Synapse token; verify room admission.
3. Send 1:1 and group messages; confirm E2EE and device verification.
4. Replace a device using the recovery key; confirm history restore.
5. Queue a message offline, kill the app, reopen online; confirm one delivery.
6. Web push with the app closed: generic notification, correct room on tap.
7. Storage persistence and eviction behavior; confirm recovery after eviction.
8. iOS no-background-sync expectation; Android background limits.
9. Cross-network test Canada ↔ India.
10. Accessibility: VoiceOver/TalkBack, 200% text, reduced motion, contrast.

## Honesty

Do not claim a test passed unless it was executed. Record environmental
limitations here and in the review report.

## Results — 2026-12-13

- `npm run check`: **exit 0** — ESLint clean, TypeScript clean, **43 tests in 10 files passing**, production PWA build passing.
- `npm audit --omit=dev`: **0 vulnerabilities**.
- Lighthouse (mobile, `/chats`): **Accessibility 100**, **Best Practices 100**,
  SEO 63 (intentional `noindex`), CLS 0.074. Remaining failed audits are the
  private-network crawl policy and `llms.txt` recommendation.
- Browser validation: send proceeded `Sending → Sent → Delivered → Read`;
  offline mode queued a message, preserved it across navigation, and flushed it
  to `Read` after reconnecting; sent messages survived a full reload through the
  IndexedDB timeline cache.
- Not executed: Synapse startup, Matrix E2EE, web push, real-device install,
  storage eviction, iOS background behavior. Docker is unavailable in the
  authoring environment; these are the next gate.
