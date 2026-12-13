# Recovery

## Two different recoveries

1. **User history:** the recovery key (Matrix key backup). The server cannot
   recover it. The admin cannot recover it.
2. **Server data:** encrypted PostgreSQL + Synapse media backups.

## User recovery

- During onboarding, the user saves the recovery key in a password manager or on
  paper.
- New device: sign in, restore the key backup with the recovery key, verify the
  device with another family device when possible.
- Lost recovery key: existing devices keep their local history; new devices
  cannot decrypt old messages. Document this before the family starts.
- Removed devices: revoke them in the Matrix client; membership changes rotate
  Megolm keys for future messages. Past copies remain on the removed device.

## Server recovery

```bash
# Back up
AGE_RECIPIENT=age1… ./scripts/backup.sh

# Restore a specific stamp
./scripts/restore.sh 20261213T120000Z
```

The restore script stops Synapse, restores PostgreSQL and the data volume, and
starts Synapse. Verify:

- `http://localhost:8008/health` returns OK
- `/_matrix/client/versions` responds through Caddy
- two devices can log in; the family room loads
- a new message is delivered

## Targets and drills

- Proposed RPO: 24 hours (daily backup).
- Proposed RTO: 1 hour for a four-person deployment.
- Run a restore drill monthly. A backup that has never been restored is not a
  backup.
- Keep at least one offsite encrypted copy. Rotate the encryption key on
  compromise.

## Irreversible settings

`MATRIX_SERVER_NAME` cannot change after accounts exist. If it must change, it
is a migration project, not a config edit. Document the choice before first boot.
