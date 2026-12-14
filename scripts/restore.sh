#!/usr/bin/env bash
# Restore PostgreSQL and Synapse data from a backup produced by backup.sh.
# Usage: ./scripts/restore.sh [YYYYMMDDTHHMMSSZ]
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${ENV_FILE:-$ROOT/infra/.env}"
BACKUP_DIR="${BACKUP_DIR:-$ROOT/backups}"
STAMP="${1:-}"
COMPOSE=(docker compose --env-file "$ENV_FILE" -f "$ROOT/infra/compose.prod.yaml")

if [[ -z "$STAMP" ]]; then
  echo "Available backups:"
  ls -1 "$BACKUP_DIR" | sed -n 's/.*-\([0-9TZ]*\)\..*/\1/p' | sort -u
  echo "Usage: $0 <stamp>"
  exit 1
fi

DB_FILE="$(ls "$BACKUP_DIR"/postgres-"$STAMP".sql.gz* 2>/dev/null | head -1 || true)"
DATA_FILE="$(ls "$BACKUP_DIR"/synapse-"$STAMP".tar.gz* 2>/dev/null | head -1 || true)"
[[ -n "$DB_FILE" ]] || { echo "Missing PostgreSQL backup for $STAMP"; exit 1; }
[[ -n "$DATA_FILE" ]] || { echo "Missing Synapse backup for $STAMP"; exit 1; }

WORK_DIR="$(mktemp -d)"
trap 'rm -rf "$WORK_DIR"' EXIT

for source in "$DB_FILE" "$DATA_FILE"; do
  if [[ "$source" == *.age ]]; then
    age -d -o "$WORK_DIR/$(basename "${source%.age}")" "$source"
  else
    cp "$source" "$WORK_DIR/"
  fi
done

echo "Stopping Synapse..."
"${COMPOSE[@]}" stop synapse

echo "Restoring PostgreSQL..."
gunzip -c "$WORK_DIR/postgres-$STAMP.sql.gz" \
  | "${COMPOSE[@]}" exec -T postgres psql -U synapse -d synapse

echo "Restoring Synapse data..."
docker run --rm \
  -v openmessage_synapse_data:/data \
  -v "$WORK_DIR":/backup:ro \
  alpine:3.22 sh -c "rm -rf /data/* && tar -xzf /backup/synapse-$STAMP.tar.gz -C /data"

echo "Starting Synapse..."
"${COMPOSE[@]}" start synapse
echo "Restore complete. Verify /health and a two-device login before reopening the family room."
