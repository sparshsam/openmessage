# Threat Model

The scaffold is simulated. These are the release constraints for the Matrix
implementation.

| Threat | Mitigation | Residual |
|---|---|---|
| Unauthorized registration | `registration_requires_token`; no public signup; rate limits | Token leakage before redemption creates an account but not room access |
| Invitation abuse | Single-use, expiry, revocation; admin room invite | Admin must verify the person out of band |
| Account takeover | Strong passphrase, session/device revocation, admin-assisted reset | Weak user passphrase |
| Compromised device | Device lock, disk encryption, key backup, device revocation | Browser storage is not hardware-backed |
| Compromised server | E2EE, minimal metadata, encrypted backups, hardened host | Metadata and ciphertext exposed |
| Malicious admin | Admin cannot decrypt content; single owner-admin; audit | Admin can control accounts/devices and see metadata |
| Message interception | TLS 1.3 via Caddy; HSTS | Endpoint compromise |
| Attachment interception | Client-side encrypted media; authenticated media; blob URLs | Cached plaintext on device |
| Metadata exposure | Minimize presence/typing; generic push; retention limits | Server sees who/when/room |
| Notification privacy | Generic payload; no content in push | APNs/FCM see endpoint/timing |
| Key loss | Forced recovery-key setup; verification; docs | User loses recovery key and history |
| Device replacement | Encrypted key backup + cross-signing verification | Recovery UX failure |
| Backup compromise | age/Restic encryption; separate key; restricted access | Key management error |
| Dependency vulnerability | Lockfile, Dependabot, CodeQL, SBOM, prompt updates | Zero-day |
| Local storage access | Origin isolation, CSP, device disk encryption | XSS or device compromise |
| Malicious attachment | Type/size validation, no auto-open, sandboxed preview | Client media parser bug |
| Removed member | Megolm key rotation on membership change | Past copies remain |
| Storage eviction | `storage.persist()`, server canonical copy, recovery key | Offline history loss until restore |

## Administrator visibility

- **Can:** manage invitations, accounts, devices, sessions and room membership;
  see metadata such as user IDs, room membership, timestamps, device names, IPs
  and message sizes.
- **Cannot:** read message content or attachments, recover a user's recovery key,
  decrypt key backups, or guarantee deletion on a recipient's device.

## Encryption map

| Data | In transit | On device | On server | E2EE |
|---|---|---|---|---|
| Messages | TLS | IndexedDB cache | Ciphertext | Yes (Matrix) |
| Attachments | TLS | Bounded cache | Ciphertext | Yes |
| Device private keys | Never sent | IndexedDB crypto store | Never | N/A |
| Key backup | TLS | Recovery key user-held | Encrypted blob | Yes |
| Room/membership metadata | TLS | Local | Plaintext | No |
| Push payload | TLS | N/A | Event ID/room/counts | Content-free |
