#!/usr/bin/env bash
# V351 (Bestellung P03 14:35 / Freigabe P04 16:45): holt die Schrittbilder der Vortragsfolien aus dem
# Weiterbildungsordner (Besitzer: Präsentations-Chat P) nach src/assets/folien/. Aufruf im Ordner web/praesentation,
# auf Enricos Mac bzw. im Gerät (dort liegt der Ordner unter $HOME/mnt/WB Key Account Manager).
# Neue Bilder von P (gleiche Namen) → Skript erneut laufen lassen, Folienplan in src/workspace/folien.ts prüfen (Schrittzahl).
set -euo pipefail
SRC="${1:-}"
for c in "$SRC" "$HOME/Desktop/WB Key Account Manager" "$HOME/mnt/WB Key Account Manager"; do
  [ -n "$c" ] && [ -d "$c/07_Praesentationen/M01_CRM_Referat_Kundenfeedback/Folienbilder_fuer_Anwendung" ] && { SRC="$c"; break; }
done
DIR="$SRC/07_Praesentationen/M01_CRM_Referat_Kundenfeedback/Folienbilder_fuer_Anwendung"
test -d "$DIR"
mkdir -p src/assets/folien
cp "$DIR"/Folie_*.png "$DIR"/Reserve_R*.png src/assets/folien/
ls src/assets/folien | wc -l
