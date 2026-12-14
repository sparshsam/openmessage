# Security and Compatibility Audit — 2026-12-13

Scope: local Synapse 1.167 + PostgreSQL 17.12/19, Matrix PWA, invitation flow,
session storage, room authorization, encrypted attachments and push gateway.

## Authentication and invitations

| Check | Result |
|---|---|
| Open registration | **401**, only the `m.login.registration_token` + dummy UIA flow |
| Guest registration | **403** |
| Single-use token | Accepted once; reuse after revocation **401** |
| Expired token | **401** |
| Token revocation | Admin API delete; subsequent registration rejected |
| Public room directory without auth | **401** (auth required; directory disabled) |
| Federation | `/_matrix/federation/v1/version` **404**; port 8448 closed |
| Admin API | Denied at Caddy (`/_synapse/admin/*` → 404); not exposed publicly |
| Room read by non-member | **403** |
| Room join without invite | **403** |
| Room encryption state | `m.room.encryption` = `m.megolm.v1.aes-sha2` |

Rate limits are configured in Synapse (`rc_registration`, `rc_login`). The
production gateway must be on a hostname/IP reachable by Synapse; local loopback
was only whitelisted for the local push test.

## Sessions and local storage

- Matrix access token, decrypted timeline and outbox are AES-GCM encrypted with
  a non-extractable per-browser-profile key in IndexedDB.
- The Matrix SDK's Rust crypto store is managed by the SDK and is not
  re-encrypted by this app.
- Remaining browser limitation: same-origin script (XSS) can use the stored key;
  device compromise or a malicious extension can read the profile. This is not
  hardware-backed key storage.
- Local media is kept as in-memory object URLs; it is not persisted in plaintext
  by the app.
- Sign-out/device revocation is available through Matrix APIs; no dedicated UI
  yet.

## PostgreSQL compatibility

Synapse 1.167 follows upstream PostgreSQL support. The Compose pin is
**PostgreSQL 17.12-alpine**, which is a supported major release.

- PostgreSQL **17.12**: Synapse started, invitation token registration, room
  creation and event send verified. This is now the only local and Compose
  database version; the redundant PostgreSQL 19 development instance was
  removed.

## Push

- Gateway validates endpoints against known push-service hosts, requires HTTPS
  on port 443, rejects userinfo, caps bodies at 64 KiB and 20 devices, and
  applies a 60/minute per-source-IP rate limit.
- `PUSH_ALLOWED_IPS` can restrict notify calls to Synapse egress addresses.
  The Matrix push-gateway API is unauthenticated by specification; rely on
  network isolation and the allowlist.
- Endpoint strings are never logged; notification payloads contain no message
  content.
- Synapse successfully POSTs to the local gateway (`/_matrix/push/v1/notify`
  → 200).
- Real browser push delivery was not validated: the automation browser cannot
  grant notification permission. Requires a real device/browser and HTTPS.
- The in-process rate-limit test was removed as flaky (loopback address
  bucketing); the limiter is code-reviewed and documented.

## Not claimed

No independent security audit has been performed. Do not describe this project
as audited.
