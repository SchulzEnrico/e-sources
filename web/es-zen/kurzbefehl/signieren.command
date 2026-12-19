#!/bin/bash
# A394: signiert den Kurzbefehl „ES-zen Werte“ (Doppelklick im Finder genügt) und legt ihn nach public/ – von dort kommt er online aufs iPhone.
cd "$(dirname "$0")" || exit 1
if shortcuts sign --mode anyone --input "ES-zen Werte unsigniert.shortcut" --output "../public/ES-zen-Werte.shortcut"; then
  echo; echo "Fertig: public/ES-zen-Werte.shortcut ist signiert. Dieses Fenster kann zu."; open -R "../public/ES-zen-Werte.shortcut"
else
  echo; echo "Signieren hat nicht geklappt – bitte Claude ein Bildschirmfoto von diesem Fenster schicken."
fi
