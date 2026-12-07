#!/usr/bin/env bash
# V337 (F-280, Doc P-02 V336): baut die eingefrorene Präsentationsfassung nach dist/praesentation/.
# Läuft im Baulauf nach `npm run build` im Ordner web. Der Stand steht in praesentation.ref.
set -euo pipefail
REF=$(grep -v '^#' praesentation.ref | tr -d '[:space:]')
SRC=$PWD
if [ -n "$REF" ] && [ "$REF" != "HEAD" ]; then
  rm -rf /tmp/praes
  git worktree add --detach /tmp/praes "$REF"
  SRC=/tmp/praes/web
  (cd "$SRC" && npm ci --no-audit --no-fund)
fi
(cd "$SRC" && VITE_PRAES=1 npx vite build --base=/e-sources/praesentation/ --outDir /tmp/praes-dist --emptyOutDir)
rm -rf dist/praesentation
cp -r /tmp/praes-dist dist/praesentation
echo "Präsentationsfassung aus ${REF:-HEAD} gebaut"
