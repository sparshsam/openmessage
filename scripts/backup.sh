#!/usr/bin/env bash
# Encrypted PostgreSQL + Synapse media backup with optional rclone upload.
# Usage: AGE_RECIPIENT=age1... RCLONE_REMOTE=remote:openmessage ./scripts/backup.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${ENV_FILE:-$ROOT/infra/.env}"
BACKUP_DIR="${BACKUP_DIR:-$ROOT/backups}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
COMPOSE=(docker compose --env-file "$ENV_FILE" -f "$ROOT/infra/compose.prod.yaml")

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

echo "Dumping PostgreSQL..."
"${COMPOSE[@]}" exec -T postgres pg_dump -U synapse -d synapse --clean --if-exists \
  | gzip > "$BACKUP_DIR/postgres-$STAMP.sql.gz"

echo "Archiving Synapse data..."
docker run --rm \
  -v openmessage_synapse_data:/data:ro \
  -v "$BACKUP_DIR":/backup \
  alpine:3.22 tar -czf "/backup/synapse-$STAMP.tar.gz" -C /data .

if [[ -n "${AGE_RECIPIENT:-}" ]]; then
  echo "Encrypting backups..."
  age -r "$AGE_RECIPIENT" -o "$BACKUP_DIR/postgres-$STAMP.sql.gz.age" "$BACKUP_DIR/postgres-$STAMP.sql.gz"
  age -r "$AGE_RECIPIENT" -o "$BACKUP_DIR/synapse-$STAMP.tar.gz.age" "$BACKUP_DIR/synapse-$STAMP.tar.gz"
  rm -f "$BACKUP_DIR/postgres-$STAMP.sql.gz" "$BACKUP_DIR/synapse-$STAMP.tar.gz"
fi

if [[ -n "${RCLONE_REMOTE:-}" ]]; then
  echo "Uploading to $RCLONE_REMOTE..."
  rclone copy "$BACKUP_DIR" "$RCLONE_REMOTE" --include "*$STAMP*" --immutable
fi

find "$BACKUP_DIR" -type f -mtime +30 -delete
echo "Backup complete: $STAMP"
