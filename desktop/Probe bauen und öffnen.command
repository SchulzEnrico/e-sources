#!/bin/bash
# A476 (F-80, Schritt 1): baut die Probe der Desktop-App auf diesem Mac und öffnet sie. Doppelklick genügt.
set -u
cd "$(dirname "$0")" || exit 1
ORDNER="$PWD"
NAME="E-Sources Probe"
APP="$ORDNER/build/$NAME.app"
PROTOKOLL="$ORDNER/protokoll/protokoll.jsonl"
KENNUNG="io.github.schulzenrico.e-sources.probe"

mkdir -p build protokoll
notiere() { printf '{"zeit":"%s","was":"bau","schritt":"%s"}\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$1" >> "$PROTOKOLL"; }
ende() { notiere "Abbruch: $1"; printf '\n%s\n%s\n' "Das hat nicht geklappt: $1" "Claude findet den Grund im Protokoll. Du kannst das Fenster schließen."; exit 1; }

# Node finden, auch wenn das Terminal den Pfad nicht kennt
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:$HOME/.homebrew/bin"
if ! command -v npm >/dev/null; then
  for n in "$HOME"/.nvm/versions/node/*/bin; do [ -x "$n/npm" ] && export PATH="$n:$PATH"; done
fi
command -v npm >/dev/null || ende "Node.js wurde nicht gefunden"

while pgrep -f "$APP/Contents/MacOS/" >/dev/null; do
  echo "Die Probe läuft noch. Bitte beende sie mit Cmd+Q, dann geht es hier von selbst weiter."
  sleep 3
done

echo "1 von 3: Electron laden (nur beim ersten Mal, rund 100 MB) …"
npm ci --no-audit --no-fund >"$ORDNER/protokoll/npm.log" 2>&1 || ende "npm ci, siehe protokoll/npm.log"
node node_modules/electron/install.js >>"$ORDNER/protokoll/npm.log" 2>&1 || ende "Electron laden, siehe protokoll/npm.log"
[ -d node_modules/electron/dist/Electron.app ] || ende "Electron.app fehlt nach dem Laden"

echo "2 von 3: App bauen …"
rm -rf "$APP"
ditto node_modules/electron/dist/Electron.app "$APP" || ende "Kopieren"
INHALT="$APP/Contents"
rm -f "$INHALT/Resources/default_app.asar"
ditto app "$INHALT/Resources/app" || ende "Dateien der App kopieren"
printf '{"protokoll":"%s"}\n' "$PROTOKOLL" > "$INHALT/Resources/app/bau.json"
cp app/symbol.icns "$INHALT/Resources/symbol.icns"
mv "$INHALT/MacOS/Electron" "$INHALT/MacOS/$NAME" || ende "Programm umbenennen"
setze() { plutil -replace "$1" -string "$2" "$INHALT/Info.plist" || ende "Info.plist $1"; }
setze CFBundleExecutable "$NAME"
setze CFBundleName "$NAME"
setze CFBundleDisplayName "$NAME"
setze CFBundleIdentifier "$KENNUNG"
setze CFBundleIconFile symbol.icns
setze CFBundleShortVersionString 0.1.0
setze CFBundleVersion 0.1.0

echo "3 von 3: App für diesen Mac unterschreiben …"
# „-“ = ohne Apple-Konto, gilt nur auf diesem Mac. Nach jeder Änderung am Inhalt nötig, sonst startet sie nicht.
codesign --force --deep --preserve-metadata=entitlements,flags,runtime --sign - "$APP" >"$ORDNER/protokoll/codesign.log" 2>&1 || ende "Unterschreiben, siehe protokoll/codesign.log"
codesign --verify --deep --strict "$APP" >>"$ORDNER/protokoll/codesign.log" 2>&1 || ende "Prüfung der Unterschrift, siehe protokoll/codesign.log"
xattr -p com.apple.quarantine "$APP" >/dev/null 2>&1 && notiere "Quarantäne-Zeichen vorhanden"

notiere "fertig"
open "$APP" || ende "Öffnen"
printf '\n%s\n' "Fertig, die Probe öffnet sich. Dieses Fenster kannst du schließen."
