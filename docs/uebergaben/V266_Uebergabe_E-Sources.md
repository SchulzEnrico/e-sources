# Übergabe V266 → V267 E-Sources

Stand: 05.12.2026 · Chat V266 · Nächster Chat: **V267 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V267 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V266“**, **„Gebaut V265“**, **F-116** (✓, Prüfung Enrico offen), **F-253** (nächster Bau: Schritt 5), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V263_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie in `V253_Uebergabe_E-Sources.md` plus Doc V245 `2d141367-fad9-4ab4-aa3e-e97179821286` und Doc V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`). Stand V266 (geprüft 05.12.): neueste Kommentare weiter vom 28./29.11. (Docs 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33), alle verarbeitet; die übrigen 25 ohne Kommentare.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt. Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1) mit dem Kontrast-Messer. Enrico: **„wir bauen nach deinen Vorschlägen“** – Vorschläge ohne Rückfrage umsetzen.
>
> **Danach:** Reste unten („Offen“), dann **F-253 Schritt 5** (Report-Blätter und Verzeichnisse nach der Gliederung: R7 fehlende Kapitel, R8 Spalten je Blatt aus der Vorlage, R9 Risiken 5.1–5.3 aus denselben Daten, R10 Kapitel/Untertitel/„Tabelle n“/Verzeichnisse), danach Schritt 6. Funktion vor Design. Neue Oberflächen gleich in allen 15 Darstellungen messen; neue Funktionen bekommen ihren **Erklär-Katalog-Eintrag** (`explain.ts`, DE/EN). **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178` vor `npx tsc`, `timeout_ms: 180000`; Summe `grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. Der Test-Ersatz kennt **kein `expect.any`**. **Löschen im Projektordner ist gesperrt.** Dateien direkt per `device_bash` (Python-Anker) schreiben.
>
> **Browser (eingebauter Browser):** wie V265. `messAlle(sels)` als `p.evaluate` mit Import `/scripts/kontrastMesser.js?v=…`, 15 Darstellungen, Schlüssel je Fehler „Selektor › Text Wert“, am Ende `darstellung('dark')`. Space anlegen: Suche (Meta+K) „Spaces und Cases“ › `dialog.cases` › Textfeld „Neuer Space“ „Geschäftlich“ + Enter. Rad „Arbeitsweise dieses Desks“: Home = Notes & Docs, +1 = Tasks. Karte auf Space stellen: Kartentitel klicken › Knopf „Space: …“ › `getByText('Geschäftlich · Arbeit').last()`. Pad: „Pad-Optionen“ › Menüpunkt „Space“ › `menuitemcheckbox` „Geschäftlich · Arbeit“. Feierabend: Alt+Shift+F. **Änderungen an `terms*.ts`/`App.tsx` laden die Seite neu – Testdaten weg.** Erklär-Katalog prüfen: `import('/src/workspace/explain.ts')` und `explainFor(el)`.
>
> Sonst wie V265: Enricos Daten nicht verändern (Dokumente im Testmodus landen in seinem echten IndexedDB-Speicher – daher „Space: …“ im Dokument-Dialog noch nicht gemessen); vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V266:** **1408** grün (**110** `*.test.ts`, `afterWork.test.ts` jetzt 21), `npx tsc --noEmit -p .` sauber. **Dateiformat 19** (unverändert).

## Was in V266 geschah

1. **Docs geprüft** (05.12.): alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico.
2. **Feierabend – Positionen und Zähler als allgemeine Regel:** `AW.shownWs` filtert auch Karten-Ids in Sheets und Spalten. `AW.mapShown` (in `dispatchShown`) übersetzt Aktionen aus gefilterten Ansichten: Stellen über `fullIndex` (`padMoveSheet`, `padRestoreSheet`, `cardMove`, `sheetAdd`, `cardCopy`, `sheetShift`), `colMoveAll`/`colToSheet` nur für sichtbare Karten, `sheetRestore` behält ruhende Karten (`mergeView`), `padClose` eines Pads mit ruhenden Sheets → nur sichtbare schließen. `keepHidden` holt Karten zurück (`reinsert`: hinter den nächsten noch vorhandenen Vorgänger). `Pd.restorePad` legt Sheets in ein noch bestehendes Pad zurück.
3. **Mehr ausgeblendet:** Meldungen ruhender Projekte, Personen nur mit Bezug zu ruhenden Projekten/Karten (nie „ich“); Stechuhr liest `wsShown`.
4. **„Als Vorlage“ ohne Layout:** Meldung am Ort mit „„Layout …“ zuordnen und speichern“; Rückgängig nimmt beides zurück. Texte `noLayoutsHere`, `assignSave` (DE/EN).
5. **Allgemeine Regel beim Prüfen:** `.aw-deskhint` auch im Task Desk sichtbar (Ausnahme in der Versteck-Regel von `.area.is-tasks`), über den Desk-Ebenen (z 12), im Task Desk unten mittig – vorher lag er unsichtbar unter der Task-Fläche.
6. **Erklär-Katalog (F-256):** `afterWorkWheel`, `afterWorkPortal`, `afterWorkDesk`, `caseTemplates`, `caseTemplateSave` (DE/EN); `viewWheel` schließt `.tb-awwheel` aus.
7. APP_VERSION V266, Handbuch Kap. 2, 10 + Änderungsverzeichnis, Lastenheft „Gebaut V266“, Live-Projekt V266 (234 F-Punkte, 187 fertig, 17 teilweise, 26 offen).
8. **Gemessen ohne Befund in allen 15 Darstellungen:** Meldung „… zuordnen und speichern“, Feierabend-Hinweis auf leerem Task Desk. **Im Browser geprüft:** Kanban-Zähler im Feierabend (2 statt 3), „Alle verschieben“ im Feierabend (ruhende Karte bleibt in „Offen“), Hinweis Task Desk, Erklär-Zuordnung des Rads „Arbeit“.

## Offen für V267

- **F-116 Rest:** „Space: …“ im Dokument-Dialog nicht gemessen (Testdokument würde in Enricos echtem Gerätespeicher landen – nur mit anschließendem Löschen); Task-Desk-Hinweis hat kein „Neues Pad“ (Notes & Docs schon) – prüfen, ob „Neues Aufgaben-Sheet“ dort passt.
- **Aus V260 weiter offen:** `ktag--plain` in erledigter Karte nur per Regel; Panel-eigene Akzentfarbe (`PanelFrame` tint) rechnet `--muted-chip`/`--accent-ink-chip` nicht neu.
- **Noch nicht gemessen:** Stechuhr bei laufender Zeit, Kalender in Wochenansicht, Notizen mit Erinnerung/Quelle/Dokument am Chip, andere Akzentfarben als Silber.
- **Fragen an Enrico (nur mit seiner Antwort):** Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“ ändern?; Amiga-Signalrot fast weiß (`#fff2ef`) – reicht das?; erledigte Karten auf dunklem Silber – so lassen?

## Prüfliste für Enrico (zusätzlich zu V77–V265, ab 07.12.)

- **Feierabend im Kanban:** eine Karte im Kartenfenster auf „Space: Geschäftlich“ stellen, Alt/⌥+Umschalt+F – die Spalte zählt sie nicht mehr; „Alle verschieben“ nimmt nur die sichtbaren mit; zurück zur Arbeit steht die Karte noch an ihrem Platz.
- **Pad mit gemischten Sheets:** ein Sheet auf „Geschäftlich“, Feierabend, Pad schließen – „Rückgängig“ legt das sichtbare Sheet zurück; bei „Arbeit“ ist alles wieder im Pad.
- **Leerer Task Desk im Feierabend:** Hinweis „Feierabend“ unten mittig mit „Jetzt arbeiten“.
- **„Als Vorlage“** an einem Case ohne Layout: Angebot „„Layout 1“ zuordnen und speichern“ – danach steht die Vorlage unter „Case-Vorlagen“.
- **Erklär-Modus** (Alt/⌥+?): Rad „Arbeit“, ruhendes Portal, „Case-Vorlagen“ und „Als Vorlage“ erklären sich.
