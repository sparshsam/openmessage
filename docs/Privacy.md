# Privacy

## Current scaffold

The simulated build collects nothing. It has no analytics, telemetry, ads or
network message transport. Synthetic conversations live in the browser and are
clearly labelled.

## Intended Matrix build

- Message content and attachments are end-to-end encrypted; the homeserver and
  its operator cannot read them.
- The homeserver can see metadata: user IDs, display names, room membership,
  timestamps, device names, IP addresses, message sizes, read receipts and
  typing indicators (subject to settings).
- Push payloads are generic (`event_id_only`); APNs and FCM see the device
  endpoint and delivery timing, not message content.
- No contact-book upload, no phone-number identity, no public directory, no
  advertising, no engagement metrics.
- Local settings and cached messages live on the device. Browser storage is not
  hardware-backed and may be evicted.
- The administrator can manage accounts/devices but cannot decrypt messages or
  recover a user's recovery key.
- A privacy policy and store/data-safety declarations must be published before
  the Family Alpha. This document is not legal advice.
