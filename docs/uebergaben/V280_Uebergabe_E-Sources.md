# Übergabe V280 → V281 E-Sources

Stand: 05.12.2026 · Chat V280 · Nächster Chat: **V281 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V281 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V280“**, **„Gebaut V279“** und **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V270_Uebergabe_E-Sources.md` (**31 Docs**, Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md`; Abfrage je Doc `query` mit `container: {kind: "project", id}`, `object: "utterance"`; Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1` – Inhalt lesen: `read` Projekt → `read` Datei `2dd52cc0-ae6a` → `read` Knoten `6b68f17f-6a96` mit `engine: "prose"`, Spalte „Befund Enrico“). Feedback in E-Sources nur lesend prüfen wie V274 (`localhost`-Datei-Seite, `…feedback`).
>
> **Testphase läuft ab 07.12.2026** (Weiterbildung). Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback in E-Sources, Doc V272) einarbeiten – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** die offenen Punkte unten. Neue Funktionen in den Erklär-Katalog. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge** wie V278 (Test-Gerüst: `sed -n 11,17p docs/uebergaben/V157_Uebergabe_E-Sources.md > $HOME/s.sh; bash $HOME/s.sh`, dann `sed -i 's/^npx tsc/timeout 178 npx tsc/' $HOME/vt2/run.sh`). **Seit V279:** (1) Ganze Reihe in zwei Hälften ohne zweites Übersetzen: in `run.sh` die Zeilen `rm -rf` und `npx tsc` mit `[ -n "$KEEP" ] ||` versehen (`sed -i 's/^rm -rf \$HOME\/vt2\/out/[ -n "$KEEP" ] || rm -rf $HOME\/vt2\/out/; s/^timeout 178 npx tsc/[ -n "$KEEP" ] || timeout 178 npx tsc/' $HOME/vt2/run.sh`); Liste `ls src/workspace/*.test.ts | xargs -n1 basename | sed 's/.test.ts//' > $HOME/all.txt`; erste Hälfte `TESTS="$(head -62 $HOME/all.txt | tr '\n' ' ')"`, zweite `KEEP=1 TESTS="$(tail -n +63 …)"`. (2) Leisten-Verhalten ohne sichtbaren Browser prüfbar: `setViewportSize({width:760,height:900})` macht die Werkzeugleiste knapp; im Seitenskript `await import('/src/components/Overflow.tsx')` und `focusShown(el)` aufrufen, dann `is-ovf-open` der Leiste und `document.activeElement` lesen. (3) Neue Regel im Code: **Fokus in eine Leiste immer über `focusShown`** (Test `v279.test.ts` sucht bloßes `.focus()` auf Reiter/Leisten in `App.tsx` und `components/*.tsx`).
>
> **Neu V280:** In Menüs mit Seiten nur `go(...)` aus `MenuPages` benutzen – es merkt sich den Auslöser, Zurück/Esc landet dort (Test `v280.test.ts`). Fokus-Prüfungen im eingebauten Browser: nach Enricos Cmd+Shift+B einmal per `tab.click` auf eine leere Stelle im Pad klicken (vorher `tab.screenshot()`), dann ist `document.hasFocus()` true. Sonst wie V278: GitHub-Läufe im eingebauten Browser lesen (`https://github.com/SchulzEnrico/e-sources/actions`); Fokus-Prüfungen: erst `document.hasFocus()` – nur wenn false, zeigt Enrico den Browser (Cmd+Shift+B), danach einmal auf eine leere Stelle klicken; Enricos Daten nicht verändern (Prüfen auf `127.0.0.1`); vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **231 / 235**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V280:** **1502** grün (**125** `*.test.ts`, neu `v280.test.ts` 1), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert.

## Was in V280 geschah

1. **Docs geprüft:** alle 31 ohne neue Kommentare (neueste weiter vom 28./29.11.), Start-Prüfliste V272 – „Befund Enrico“ in allen 17 Zeilen leer; keine Feedback-Meldungen. **Online:** Bau V279 erfolgreich (Lauf #317, 1 min 25 s).
2. **Keine Rückmeldung von Enrico** in diesem Chat.
3. **Offener Punkt aus V279 geprüft – Prüfliste 41 bei sichtbarem Browser:** Pad-Reiter mit Entf schließen → Fokus sichtbar auf dem nächsten Reiter; Rad „New“ hinter „»“ › Seite › Esc → Kopfleiste klappt auf, Fokus auf „New“; „Platz wählen …“ → Lageplan; „Neue Notiz“ im schmalen Pad → Schreibfläche. Alles in Ordnung.
4. **Dabei gefunden und als allgemeine Regel gebaut – „Zurück landet beim Auslöser“:** Esc aus dem Lageplan setzte den Fokus auf „‹ Zurück“ statt auf „Platz wählen …“. Jetzt merkt sich `MenuPages` (`PanelFrame.tsx`) den Auslöser jeder Seite; Zurück/←/Esc fokussiert ihn – in allen 22 Menüs mit Seiten. Im Browser geprüft.
5. Handbuch 5 + Änderungsverzeichnis, Lastenheft „Gebaut V280“ und F-267, APP_VERSION V280, Live-Projekt V280 (235 F-Punkte, 187 fertig, 18 teilweise, 26 offen).

## Offen für V281

- Nach „Verwerfen“ einer neuen Notiz im Pad steht der Fokus auf dem ersten Bedienelement des leeren Sheets (Rad „Art“), die Meldung „Neue Notiz verworfen · Rückgängig“ unten im Pad. Prüfen, ob der Fokus wie bei „Pad schließen“ (V278 (4)) auf „Rückgängig“ gehört – dann als Regel für alle Verwerfen-Meldungen.
- „Zuletzt geschlossen“ (Liste, F-24) kennt nur Portale und Tabs – nur falls Enrico Pads auch später zurückholen will (`Closed` um `kind: 'pad'`, ändert das Dateiformat).
- Nach Kanban **Strg+Enter** Fokus auf „Karte hinzufügen“ – so lassen, außer Enrico wünscht anderes.
- F-253 Schritt 6 (ruht), Punkte aus V260/V267 (Fragen an Enrico: Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“; Amiga-Signalrot; erledigte Karten auf dunklem Silber).

## Prüfliste für Enrico

Doc **„V272 – Start-Prüfliste Testphase E-Sources“** (17 Punkte), 18–41 aus V273–V279, dazu neu:

- 42. Rad „New“ › „Pad“ › „Platz wählen …“, dann Esc → der Fokus steht auf „Platz wählen …“; noch einmal Esc → auf „Pad ›“. Gleich im Zahnrad: eine Seite öffnen, Esc → der Fokus steht auf dem Eintrag, mit dem du sie geöffnet hast.
