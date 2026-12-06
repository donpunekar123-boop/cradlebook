#!/usr/bin/env bash
# Restore a backup made by deploy/backup.sh into a running compose.prod.yml stack.
# REPLACES the current database and uploads.
#   deploy/restore.sh backups/<timestamp>
# Decrypt first if the backup was encrypted:  age -d -i key.txt -o db.dump db.dump.age
set -euo pipefail
cd "$(dirname "$0")/.."
dir=${1:?usage: deploy/restore.sh backups/<timestamp>}
[[ -f "$dir/db.dump" && -f "$dir/uploads.tar.gz" ]] || { echo "Need $dir/db.dump and $dir/uploads.tar.gz"; exit 1; }
compose=(docker compose -f compose.prod.yml)

read -r -p "This replaces the current data with $dir. Type 'restore' to continue: " ok
[[ "$ok" == "restore" ]] || { echo "Cancelled"; exit 1; }

"${compose[@]}" stop app
"${compose[@]}" exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner' <"$dir/db.dump"
# Unpack into a staging folder first; the live files are swapped out only after
# the archive extracted cleanly, so a damaged backup never leaves an empty volume.
"${compose[@]}" run --rm --no-deps -T --user root --entrypoint sh app -c '
  set -e
  mkdir -p /tmp/restore && tar -C /tmp/restore -xzf -
  test -d /tmp/restore/uploads
  # Keep the current files on the volume, in a hidden folder the app never reads.
  prev=/data/uploads/.before-restore-$(date -u +%Y%m%d-%H%M%S)
  mkdir -p "$prev"
  for f in /data/uploads/*; do [ -e "$f" ] && mv "$f" "$prev/"; done
  for f in /tmp/restore/uploads/*; do [ -e "$f" ] && mv "$f" /data/uploads/; done
  chown -R node:node /data/uploads && chmod 700 /data/uploads
  echo "Previous files kept on the volume in $prev; delete that folder once you are happy."
' <"$dir/uploads.tar.gz"
"${compose[@]}" start app
echo "Restored from $dir"
