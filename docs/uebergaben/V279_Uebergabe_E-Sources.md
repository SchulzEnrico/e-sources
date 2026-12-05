# Übergabe V279 → V280 E-Sources

Stand: 05.12.2026 · Chat V279 · Nächster Chat: **V280 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V280 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V279“**, **„Gebaut V278“** und **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V270_Uebergabe_E-Sources.md` (**31 Docs**, Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md`; Abfrage je Doc `query` mit `container: {kind: "project", id}`, `object: "utterance"`; Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1` – Inhalt lesen: `read` Projekt → `read` Datei `2dd52cc0-ae6a` → `read` Knoten `6b68f17f-6a96` mit `engine: "prose"`, Spalte „Befund Enrico“). Feedback in E-Sources nur lesend prüfen wie V274 (`localhost`-Datei-Seite, `…feedback`).
>
> **Testphase läuft ab 07.12.2026** (Weiterbildung). Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback in E-Sources, Doc V272) einarbeiten – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** die offenen Punkte unten. Neue Funktionen in den Erklär-Katalog. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge** wie V278 (Test-Gerüst: `sed -n 11,17p docs/uebergaben/V157_Uebergabe_E-Sources.md > $HOME/s.sh; bash $HOME/s.sh`, dann `sed -i 's/^npx tsc/timeout 178 npx tsc/' $HOME/vt2/run.sh`). **Neu V279:** (1) Ganze Reihe in zwei Hälften ohne zweites Übersetzen: in `run.sh` die Zeilen `rm -rf` und `npx tsc` mit `[ -n "$KEEP" ] ||` versehen (`sed -i 's/^rm -rf \$HOME\/vt2\/out/[ -n "$KEEP" ] || rm -rf $HOME\/vt2\/out/; s/^timeout 178 npx tsc/[ -n "$KEEP" ] || timeout 178 npx tsc/' $HOME/vt2/run.sh`); Liste `ls src/workspace/*.test.ts | xargs -n1 basename | sed 's/.test.ts//' > $HOME/all.txt`; erste Hälfte `TESTS="$(head -62 $HOME/all.txt | tr '\n' ' ')"`, zweite `KEEP=1 TESTS="$(tail -n +63 …)"`. (2) Leisten-Verhalten ohne sichtbaren Browser prüfbar: `setViewportSize({width:760,height:900})` macht die Werkzeugleiste knapp; im Seitenskript `await import('/src/components/Overflow.tsx')` und `focusShown(el)` aufrufen, dann `is-ovf-open` der Leiste und `document.activeElement` lesen. (3) Neue Regel im Code: **Fokus in eine Leiste immer über `focusShown`** (Test `v279.test.ts` sucht bloßes `.focus()` auf Reiter/Leisten in `App.tsx` und `components/*.tsx`).
>
> Sonst wie V278: GitHub-Läufe im eingebauten Browser lesen (`https://github.com/SchulzEnrico/e-sources/actions`); Fokus-Prüfungen: erst `document.hasFocus()` – nur wenn false, zeigt Enrico den Browser (Cmd+Shift+B), danach einmal auf eine leere Stelle klicken; Enricos Daten nicht verändern (Prüfen auf `127.0.0.1`); vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **231 / 235**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V279:** **1501** grün (**124** `*.test.ts`, neu `v279.test.ts` 2), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert.

## Was in V279 geschah

1. **Docs geprüft:** alle 31 ohne neue Kommentare (neueste weiter vom 28./29.11.), Start-Prüfliste V272 – „Befund Enrico“ in allen 17 Zeilen leer; keine Feedback-Meldungen. **Online:** Bau V278 erfolgreich (Lauf #316, 1 min 27 s).
2. **Keine Rückmeldung von Enrico** in diesem Chat.
3. **Offener Punkt aus V278 gebaut – Regel „Was eine Aktion öffnet, ist sichtbar“ für jeden Fokus in Leisten:** neue Hilfe `focusShown` (`Overflow.tsx`): klappt eine knappe Leiste nur auf, wenn das Ziel dort verborgen ist; sichtbare Ziele (aktiver Reiter) bleiben ohne Aufklappen. Umgestellt: `focusPadHead` und weitere Stellen in `App.tsx` (Pad-Kopf, Dock-Reiter, Portal-Reiter, Rad „New“/Zahnrad, Kanban-Reiter), alle Reiter-Fokusse in `Pad.tsx`, `PanelFrame.tsx` (Reiter per Tastatur, Platzwahl, Prüf-Knopf), `WorkPad.tsx`, `EmptyPick.tsx`, `ProjectCockpit.tsx`. Tour klappte schon selbst auf. Im Browser geprüft (knappe Werkzeugleiste): verborgenes Rad „New“ → Leiste auf, Fokus darauf; sichtbare Uhr → Leiste bleibt zu.
4. Handbuch 5 + Änderungsverzeichnis, Lastenheft „Gebaut V279“ und F-267, APP_VERSION V279, Live-Projekt V279 (235 F-Punkte, 187 fertig, 18 teilweise, 26 offen).

## Offen für V280

- „Zuletzt geschlossen“ (Liste, F-24) kennt nur Portale und Tabs; Pads nur über die 6-s-Meldung bzw. Alt+Z darin. Nur falls Enrico Pads auch später zurückholen will: `Closed` (`types.ts`) um `kind: 'pad'` erweitern – ändert das Dateiformat.
- Fokus-Wege mit `focusShown` einmal bei **sichtbarem** Browser durchspielen (schmales Pad, mehrere Reiter: Reiter schließen, Notiz öffnen, „Platz wählen …“) – siehe Prüfliste 41.
- Nach Kanban **Strg+Enter** Fokus auf „Karte hinzufügen“ – so lassen, außer Enrico wünscht anderes.
- F-253 Schritt 6 (ruht), Punkte aus V260/V267 (Fragen an Enrico: Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“; Amiga-Signalrot; erledigte Karten auf dunklem Silber).

## Prüfliste für Enrico

Doc **„V272 – Start-Prüfliste Testphase E-Sources“** (17 Punkte), 18–40 aus V273–V278, dazu neu:

- 41. Fenster schmal ziehen, sodass oben „»“ erscheint und das Rad „New“ dahinter steckt; eine Rückfrage (z. B. Slots) mit Esc schließen → die Leiste klappt auf, der Fokus steht sichtbar auf „New“. Im schmalen Pad mit vielen Reitern einen Reiter schließen → der Fokus steht sichtbar auf dem nächsten Reiter.
