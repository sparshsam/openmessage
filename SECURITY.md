# Security Policy

OpenMessage is a private messaging client. Security reports are taken seriously.

## Reporting a vulnerability

Do **not** open a public issue. Use GitHub private vulnerability reporting on
`sparshsam/openmessage`, or contact the maintainer via
https://github.com/sparshsam.

Include the affected component, reproduction steps, impact, and any suggested
mitigation.

## Scope

In scope: the PWA client, service worker, storage modules, invite CLI, and the
Synapse/Caddy/ntfy configuration in this repository.

Out of scope: vulnerabilities in upstream Matrix/Synapse/ntfy dependencies
(report upstream; Dependabot tracks advisories), and attacks requiring full
local device access.

## Current status

This project has **not** been independently security-audited. Do not describe it
as audited. The current `0.1.x` scaffold is simulated and must not be used for
sensitive conversations.

## Handling secrets

Never commit `.env` files, tokens, recovery keys, database passwords, VAPID
private keys, or real messages. Development and production secrets are separate.
