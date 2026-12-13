# Modularity

> Independent by design. Coherent by intention.

Modularity is a foundational principle, not an abstraction contest. The goal is
ownership, replaceability and long-term maintenance.

## Dimensions

| Dimension | Rule |
|---|---|
| Product | OpenMessage is independently usable. No OpenMail/OpenSend/OpenReader dependency. |
| Functional | Onboarding, identity, conversations, messaging, attachments, voice, notifications, search, sync, storage, crypto, settings, recovery, administration are conceptual boundaries. |
| Architectural | Presentation → domain → adapters. The UI never imports the Matrix SDK or opens IndexedDB directly. |
| Design | Tokens and primitives are shared within the app; no generic dashboard kit. |
| Ecosystem | No universal Kovina SDK or runtime. Extract shared libraries only after genuine reuse. |

## Dependency rules

- `src/features/*` may import `src/core/*` and `src/components/*`.
- `src/core/messaging/ports.ts` defines the interface features use.
- `src/core/matrix/*` is the only Matrix SDK consumer and is imported lazily.
- `src/core/timeline`, `src/core/outbox`, `src/core/settings` own persistence.
- `src/core/design` owns tokens, theme and typography.
- Crypto-sensitive operations are exposed through small, documented interfaces.
- No circular imports. No feature-to-feature imports for shared behavior; move the
  behavior into a core module.

## When to extract

Extract only when at least two real consumers exist, the interface is stable, and
versioning can be maintained. Do not build a plugin system, a shared design
package for other Kovina apps, or a microservice without an approved need.
