#!/usr/bin/env bash
# A353 (F-282): baut ES-zen (Ordner es-zen/) nach dist/es-zen/. Läuft im Baulauf nach `npm run build` im Ordner web,
# mit denselben node_modules.
set -euo pipefail
npx tsc --noEmit -p es-zen
npx vite build es-zen
test -f dist/es-zen/index.html
test -f dist/es-zen/sw.js
echo "ES-zen aus web/es-zen/ gebaut"
