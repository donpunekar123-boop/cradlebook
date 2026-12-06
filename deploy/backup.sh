#!/usr/bin/env bash
# Back up the database and the private uploads together, from the host running
# compose.prod.yml. Writes backups/<timestamp>/{db.dump,uploads.tar.gz}.
#   deploy/backup.sh
# If AGE_RECIPIENT is set (an `age` public key), both files are encrypted and the
# plain copies removed, so the backup can go to any cloud drive.
set -euo pipefail
cd "$(dirname "$0")/.."
compose=(docker compose -f compose.prod.yml)
stamp=$(date -u +%Y%m%d-%H%M%S)
out="backups/$stamp"
mkdir -p "$out"
chmod 700 backups "$out"

"${compose[@]}" exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' >"$out/db.dump"
"${compose[@]}" run --rm --no-deps -T --entrypoint tar app -C /data -czf - uploads >"$out/uploads.tar.gz"

if [[ -n "${AGE_RECIPIENT:-}" ]]; then
  for f in db.dump uploads.tar.gz; do
    age -r "$AGE_RECIPIENT" -o "$out/$f.age" "$out/$f" && rm "$out/$f"
  done
fi
chmod 600 "$out"/*
echo "Backup written to $out"
ls -l "$out"
