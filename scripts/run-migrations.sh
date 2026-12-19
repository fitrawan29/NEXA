#!/usr/bin/env bash
set -euo pipefail

DB_LABEL="${1:-DB}"
DB_URL="${2:-}"
MIGRATIONS_DIR="${3:-supabase/migrations}"

if [ -z "$DB_URL" ]; then
  echo "[$DB_LABEL] Secret DB URL kosong — dilewati."
  exit 0
fi

# Pastikan sslmode=require aktif untuk koneksi Supabase
if [[ "$DB_URL" != *"sslmode="* ]]; then
  if [[ "$DB_URL" == *"?"* ]]; then
    DB_URL="${DB_URL}&sslmode=require"
  else
    DB_URL="${DB_URL}?sslmode=require"
  fi
fi

echo "[$DB_LABEL] Memeriksa tabel pelacak migrasi (public.nexa_schema_migrations)..."
psql "$DB_URL" -v ON_ERROR_STOP=1 -q <<'SQL'
CREATE TABLE IF NOT EXISTS public.nexa_schema_migrations (
    filename TEXT PRIMARY KEY,
    checksum TEXT,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
SQL

if [ ! -d "$MIGRATIONS_DIR" ]; then
  echo "[$DB_LABEL] Folder $MIGRATIONS_DIR tidak ditemukan."
  exit 0
fi

shopt -s nullglob
FILES=("$MIGRATIONS_DIR"/*.sql)
shopt -u nullglob

if [ ${#FILES[@]} -eq 0 ]; then
  echo "[$DB_LABEL] Tidak ada file migrasi di $MIGRATIONS_DIR."
  exit 0
fi

# Urutkan file secara leksikografis
IFS=$'\n' SORTED_FILES=($(sort <<<"${FILES[*]}"))
unset IFS

APPLIED_COUNT=0
SKIPPED_COUNT=0

for FILE in "${SORTED_FILES[@]}"; do
  BASENAME="$(basename "$FILE")"
  CHECKSUM="$(sha256sum "$FILE" | awk '{print $1}')"

  EXISTS="$(psql "$DB_URL" -v ON_ERROR_STOP=1 -tAc "SELECT 1 FROM public.nexa_schema_migrations WHERE filename = '${BASENAME}' LIMIT 1;")"
  if [ "$EXISTS" = "1" ]; then
    echo "[$DB_LABEL] [SKIP] $BASENAME (sudah diterapkan)"
    SKIPPED_COUNT=$((SKIPPED_COUNT + 1))
    continue
  fi

  echo "[$DB_LABEL] [APPLY] Menjalankan $BASENAME ..."
  psql "$DB_URL" -v ON_ERROR_STOP=1 --single-transaction -f "$FILE"
  psql "$DB_URL" -v ON_ERROR_STOP=1 -q -c "INSERT INTO public.nexa_schema_migrations (filename, checksum) VALUES ('${BASENAME}', '${CHECKSUM}') ON CONFLICT (filename) DO NOTHING;"
  echo "[$DB_LABEL] [OK] $BASENAME selesai."
  APPLIED_COUNT=$((APPLIED_COUNT + 1))
done

echo "[$DB_LABEL] Ringkasan: ${APPLIED_COUNT} migrasi baru diterapkan, ${SKIPPED_COUNT} dilewati."
