#!/usr/bin/env bash
# V338 (F-280, Doc P-03 V337 Option B): baut die eigene Kopie der Präsentation (Ordner praesentation/) nach
# dist/praesentation/. Läuft im Baulauf nach `npm run build` im Ordner web, mit denselben node_modules.
set -euo pipefail
VITE_PRAES=1 npx vite build praesentation
test -f dist/praesentation/index.html
echo "Präsentation aus web/praesentation/ gebaut"
