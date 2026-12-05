# Übergabe V282 → V283 E-Sources

Stand: 05.12.2026 · Chat V282 · Nächster Chat: **V283 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V283 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V282“**, **„Gebaut V281“** und **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V270_Uebergabe_E-Sources.md` – jetzt **32 Docs**: Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md` **plus neu Doc V282 `5a1a7853-2e38-4010-8ea0-2c33901dc692`** („Notizen verknüpfen (Recherche)“, https://claude.ai/artifact/C8L3kQnbY2Z38bSWcgdAMP – Kommentare **und** Spalte „Antwort Enrico“ lesen: `read` Knoten `49709289-ad07` mit `engine: "prose"`). Abfrage je Doc `query` mit `container: {kind: "project", id}`, `object: "utterance"`; Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1` – Inhalt lesen: Knoten `6b68f17f-6a96`, Spalte „Befund Enrico“. Feedback in E-Sources nur lesend prüfen wie V274 (`localhost`-Datei-Seite, `…feedback`).
>
> **Enrico 05.12.: Heute (Sa) und morgen (So) so viel wie möglich bauen; Testphase in Teilen morgen, ab Montag 07.12. weiter.** Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht. **„Du sollst so automatisiert laufen wie möglich“** (17:05): nicht fragen, wo es nicht nötig ist; den eingebauten Browser für Fokus-Prüfungen **selbst** mit `browser.show()` nach vorn holen (Enrico hat das ausdrücklich gewollt – ersetzt die alte Regel „`browser.show()` selbst ist nicht erlaubt“).
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback in E-Sources, Docs V272 und V282) einarbeiten – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. Steht in Doc V282 „io“ oder eine Antwort, **„Notizen verknüpfen“ nach Vorschlag (Option B, V1–V7) bauen** (Lastenheft-Punkt anlegen, F-268). **Danach (Funktion vor Design)** den Durchgang Recherche → Notiz → Dokument → Aufgabe am Bildschirm fortsetzen (siehe „Offen für V283“) und gefundene Fehler als allgemeine Regeln bauen. Neue Funktionen in den Erklär-Katalog. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge** wie V281: Test-Gerüst `sed -n 11,17p docs/uebergaben/V157_Uebergabe_E-Sources.md > $HOME/s.sh; bash $HOME/s.sh`, dann `sed -i 's/^npx tsc/timeout 178 npx tsc/' $HOME/vt2/run.sh` und die `KEEP`-Zeile aus V279; im Ordner `web` übersetzen mit `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js` (ca. 30 s, nur `src/workspace` – reine Rechnungen für Tests deshalb nach `workspace/`, z. B. `popPlan.ts`), Liste `ls src/workspace/*.test.ts | xargs -n1 basename | sed 's/.test.ts//' > $HOME/all.txt` (jetzt **127**), erste Hälfte `KEEP=1 TESTS="$(head -63 $HOME/all.txt | tr '\n' ' ')"`, zweite `tail -n +64`. Typprüfung geänderter Dateien einzeln: `npx tsc --noEmit --skipLibCheck --strict --target es2022 --moduleResolution node --jsx react-jsx --esModuleInterop --lib es2022,dom,dom.iterable <Dateien>` (Meldungen zu `import.meta.env` und `__BUILD_ID__` sind dabei normal). Dateien per `device_bash` mit Python-Ankern ändern (`assert s.count(old)==1`). **Neue Regeln im Code (V282):** (1) Fokus-Ersatz nie als `x?.focus() ?? y?.focus()` (focus() gibt nichts zurück) – immer `(x ?? y)?.focus()`; `v282.test.ts` sperrt das Muster. (2) Such-/Filterfelder: `placeholderFit.ts` (global in `main.tsx`). (3) Auswahlen an Chips (`.srcpick`): `popFit.ts` (global). (4) Portale werden auch per Tastatur-Fokus aktiv (`onFocusIn`). Prüfen nur auf `127.0.0.1` (Enricos Daten liegen auf `localhost`); Entscheidungs-Docs als PDF über `pandoc d.md -o d.docx && soffice --headless --convert-to pdf d.docx` nach `docs/Arbeitspakete/` (gitignore). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **231 / 235**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V282:** **1516** grün (**127** `*.test.ts`, neu `v282.test.ts` 10), Typen der geänderten Dateien sauber. Dateiformat unverändert (neu nur Gerätespeicher `esource.taskShow.v1`).

## Was in V282 geschah

1. **Docs geprüft:** alle 31 ohne neue Kommentare, „Befund Enrico“ leer, keine Feedback-Meldungen. **Online:** Bau V281 erfolgreich (Lauf #319).
2. **Offener Punkt V281:** Dokument „Verwerfen“ → Fokus auf „Rückgängig“, bleibt stehen – bestanden.
3. **Durchgang am Bildschirm, gebaut als allgemeine Regeln:** „Alle Aufgaben“ mit Rad **Fällig · Demnächst · Alle offen**, Filter filtert auch Aufgaben, „n weitere zeigen“; Fokus nach Esc auf der geschlossenen Notiz (Fehlermuster `?? focus()` überall gesperrt); „+“ am Portal → Fokus in den neuen Tab, × → Nachbar-Tab; neues Dokument an einer Notiz heißt wie die Notiz; Platzhalter ganz lesbar; „Ich“ statt „Ich (ich)“; „+ Quelle“: aktive Seite zuerst, Portal wird auch per Tastatur aktiv; Auswahl passt in ihren Behälter (kein seitliches Rollen der Notiz mehr).
4. **Entscheidungs-Doc V282 „Notizen verknüpfen (Recherche)“** angelegt (PDF `docs/Arbeitspakete/V282_Notizen_verknuepfen.pdf`) – wartet auf Enrico.
5. Handbuch 1, 5 + Änderungsverzeichnis, Erklär-Katalog `taskShow`/`taskMore`, Lastenheft „Gebaut V282“ und F-267, APP_VERSION V282, Live-Projekt V282 (235 F-Punkte, 187 fertig, 18 teilweise, 26 offen).

## Offen für V283

- **Doc V282** auswerten und bauen (s. o.).
- **Frage an Enrico (ohne Antwort so lassen):** Neuer Tab merkt sich die letzte Stellung von „Zeigen“ – soll „+“ immer mit der Adresszeile beginnen?
- Durchgang fortsetzen: Dokument aus dem Chip der Notiz öffnen und umbenennen; Notiz → Kanban-Karte/To-do („Aufgabe“), „Alle offen“ mit vielen Aufgaben („n weitere zeigen“, Fokus darauf); „Notizen zu dieser Seite“ im Portal-Kopf nach Verknüpfen über „+ Quelle“; Tooltip beim Tastatur-Fokus auf „+ Quelle“ deckt den eben angelegten Quellen-Chip zu (prüfen, ob er nach einer Aktion stehen bleiben muss).
- „Zuletzt geschlossen“ für Pads (F-24) und Kanban Strg+Enter – nur auf Wunsch; F-253 Schritt 6 ruht; Fragen aus V260/V267.

## Prüfliste für Enrico

Doc **„V272 – Start-Prüfliste Testphase E-Sources“** (17 Punkte), 18–43 aus V273–V281, dazu neu:

- 44. Task Desk: Rad an „Alle Aufgaben“ auf **Demnächst** und **Alle offen** drehen → passende Aufgaben, darunter „morgen · Sheet“ bzw. „ohne Termin · Sheet“; nach Neuladen bleibt die Stellung. Ins Filterfeld oben rechts tippen → auch die Aufgaben werden gefiltert; der graue Platzhalter ist ganz lesbar.
- 45. Notizblock: Notiz öffnen, in die Schreibfläche klicken, **Esc** → Notiz zu, Fokus auf **ihrem** Eintrag in der Liste.
- 46. Portal: **„+“** → Fokus im neuen Tab (Adresszeile oder Rad „Zeigen“); **×** an einem Tab → Fokus auf dem Nachbar-Tab.
- 47. Notiz „Details“ › „+ Dokument …“ › „Neues Text-Dokument“ → das Dokument heißt wie die Notiz.
- 48. „Zuständig“ ohne Profilnamen zeigt **„Ich“** (nicht „Ich (ich)“).
- 49. In ein Portal mit einer Seite klicken (oder per Tab hinein), dann in einer schmalen Notiz „+ Quelle“ → diese Seite steht oben; die Auswahl ragt nicht aus der Notiz, nichts rollt seitlich.
