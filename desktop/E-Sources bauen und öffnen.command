#!/bin/bash
# A477 (F-80, Schritt 2): baut die Desktop-App auf diesem Mac und öffnet sie. Doppelklick genügt.
# Name und Kennung bleiben immer gleich, damit Daten und Anmeldungen beim Neubau erhalten bleiben (Entscheidung 7).
set -u
cd "$(dirname "$0")" || exit 1
ORDNER="$PWD"
NAME="E-Sources"
APP="$ORDNER/build/$NAME.app"
PROTOKOLL="$ORDNER/protokoll/bau.jsonl"
KENNUNG="io.github.schulzenrico.e-sources"
QUELLE="$ORDNER/e-sources"
FASSUNG="$(plutil -extract version raw "$QUELLE/package.json")"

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
  echo "E-Sources läuft noch. Bitte beende sie mit Cmd+Q, dann geht es hier von selbst weiter."
  sleep 3
done

echo "1 von 3: Electron laden (nur beim ersten Mal, rund 100 MB) …"
SOLL="$(plutil -extract devDependencies.electron raw package.json)"
if [ "$(cat node_modules/electron/dist/version 2>/dev/null | tr -d v)" != "$SOLL" ] || [ ! -d node_modules/electron/dist/Electron.app ]; then
  npm ci --no-audit --no-fund >"$ORDNER/protokoll/npm.log" 2>&1 || ende "npm ci, siehe protokoll/npm.log"
  node node_modules/electron/install.js >>"$ORDNER/protokoll/npm.log" 2>&1 || ende "Electron laden, siehe protokoll/npm.log"
fi
[ -d node_modules/electron/dist/Electron.app ] || ende "Electron.app fehlt nach dem Laden"

echo "2 von 3: App bauen …"
rm -rf "$APP"
ditto node_modules/electron/dist/Electron.app "$APP" || ende "Kopieren"
INHALT="$APP/Contents"
rm -f "$INHALT/Resources/default_app.asar"
ditto "$QUELLE" "$INHALT/Resources/app" || ende "Dateien der App kopieren"
# A489 (F-289): Wie die Befehle hinter „Automatisch ausfüllen › Kontakt …“ und „Kreditkarte …“ heißen, steht nur in macOS selbst. Hier wird nur gelesen.
printf '{"protokoll":"%s"}\n' "$ORDNER/protokoll" > "$INHALT/Resources/app/bau.json" # A492: wohin die Schritte einer Anmeldung kommen (ohne Name und Passwort)
BEFEHLE="$(osascript -l JavaScript -e 'ObjC.import("AppKit"); var t = ""; try { t = ObjC.unwrap($.NSApplication.performSelector("_methodDescription")) || ""; } catch (e) {} var n = t.match(/_handleInsertFrom[A-Za-z]+:/g) || []; ["Contacts", "Contact", "CreditCards", "CreditCard", "PaymentCards", "Cards", "Passwords"].forEach(function (x) { var s = "_handleInsertFrom" + x + "Command:"; if ($.NSApplication.instancesRespondToSelector(s)) n.push(s); }); n = n.filter(function (x, i) { return n.indexOf(x) === i; }); JSON.stringify({ kontakt: n.filter(function (x) { return /Contact/.test(x); })[0] || "", karte: n.filter(function (x) { return /Card/.test(x); })[0] || "", alle: n })' 2>>"$ORDNER/protokoll/befehle.log" || true)"
[ -n "$BEFEHLE" ] && printf '%s\n' "$BEFEHLE" | tee "$ORDNER/protokoll/befehle.json" > "$INHALT/Resources/app/befehle.json"
cp e-sources/symbol.icns "$INHALT/Resources/symbol.icns"
mv "$INHALT/MacOS/Electron" "$INHALT/MacOS/$NAME" || ende "Programm umbenennen"
setze() { plutil -replace "$1" -string "$2" "$INHALT/Info.plist" || ende "Info.plist $1"; }
setze CFBundleExecutable "$NAME"
setze CFBundleName "$NAME"
setze CFBundleDisplayName "$NAME"
setze CFBundleIdentifier "$KENNUNG"
setze CFBundleIconFile symbol.icns
setze CFBundleShortVersionString "$FASSUNG"
setze CFBundleVersion "$FASSUNG"
setze NSMicrophoneUsageDescription "E-Sources nimmt Sprachnotizen auf, wenn du das Mikrofon einschaltest."
setze NSDocumentsFolderUsageDescription "E-Sources legt jeden Tag eine Sicherung in „Dokumente/E-Sources Sicherungen“ ab."
setze NSCameraUsageDescription "ES-zen liest Barcodes und Fotos, wenn du die Kamera einschaltest."

echo "3 von 3: App für diesen Mac unterschreiben …"
# „-“ = ohne Apple-Konto, gilt nur auf diesem Mac. Nach jeder Änderung am Inhalt nötig, sonst startet sie nicht.
codesign --force --deep --preserve-metadata=entitlements,flags,runtime --sign - "$APP" >"$ORDNER/protokoll/codesign.log" 2>&1 || ende "Unterschreiben, siehe protokoll/codesign.log"
codesign --verify --deep --strict "$APP" >>"$ORDNER/protokoll/codesign.log" 2>&1 || ende "Prüfung der Unterschrift, siehe protokoll/codesign.log"
xattr -p com.apple.quarantine "$APP" >/dev/null 2>&1 && notiere "Quarantäne-Zeichen vorhanden"

# A483: Electron.app trägt das Datum 1.1.1980. Damit zeigt der Finder weiter sein gemerktes Symbol von Electron.
touch "$APP"

notiere "fertig"
open "$APP" || ende "Öffnen"
printf '\n%s\n' "Fertig, E-Sources öffnet sich. Dieses Fenster kannst du schließen."
