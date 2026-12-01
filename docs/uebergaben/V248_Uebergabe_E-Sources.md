# Übergabe V248 → V249 E-Sources

Stand: 01.12.2026 · Chat V248 · Nächster Chat: **V249 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V249 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **F-266** (Stand V248), **F-260**, **„Gebaut V248“**, **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V243_Uebergabe_E-Sources.md` (Doc V218 zuerst per `export`, dann alle per `query` ohne `payload`) – **30 Docs**: Kennungen wie V243 plus Doc V245 `2d141367-fad9-4ab4-aa3e-e97179821286` und Doc V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`. Stand V248: neueste Kommentare vom 29.11., alle verarbeitet; Doc V218 ohne Antwort.
>
> **Zuerst Enricos Rückmeldung zum Bericht einarbeiten** (Termin Fr 04.12. – der Bericht geht vor). Grundsatz (Enrico 20:45): **Jede Korrektur als allgemeine Regel bauen, nie für einen einzelnen Bericht** – „Kein Anwender wird da ne KI im Background haben“. Beim Aufteilen von Ansichten muss die Struktur erkennbar bleiben (20:54).
>
> **Dann F-260 Schritt 3** (Ziehen und Übernehmen zwischen den Seiten mit `projectCopy.ts`/`projectCopyForms.ts`: Vorgang/PSP-Zweig, Formularzeile, ganzes Formular/Kapiteltext, Steckbrief-Felder, Entscheidung, Kanban-Aufbau, Dokument, Einsatz, Layout; ohne Maus Alt/⌥+Umschalt+C „In anderes Projekt übernehmen …“ und ⋮ je Zeile, Meldung und Rückgängig am Ort; Bearbeiten-Sperre bei abgeschlossenen Projekten ZP8), danach **Schritt 4 Vergleichen** (Koppeln, Rad „Vergleich“). Neu V248: Knopf **„⧉︎ Vergleichen & Kopieren“** (`.pj__splitbtn`) öffnet die zweite Seite. **Nicht nach einem neuen Wunsch fragen.**
>
> **Bericht im Browser prüfen:** Test-Gerüst kompilieren (`run.sh`), dann `mkdir -p $HOME/rep && cp docs/uebergaben/V248_mk.js $HOME/rep/mk.js`, Messskript liegt als `web/public/_check/measure.js` (gitignore; Vorlage `docs/uebergaben/V248_measure.js`). Erzeugen: `cd web && for p in pj-cg pj-es; do NODE_PATH=$HOME/vt2/node_modules:$PWD/node_modules node $HOME/rep/mk.js $PWD/public/_check/$p.html $p; done` (mit QR-Codes und echten Logos aus `SAMPLE_PICS`). Im eingebauten Browser `http://localhost:2910/_check/pj-cg.html` – **Browser sichtbar (`browser.show()`) und Tab vorn**, sonst läuft Paged.js nicht; ColorGentlemen braucht **~45 s**: zweimal hintereinander `waitForFunction(dataset.paged==='fertig', 38000)`. Messen: `page.evaluate(() => window.esMeasure())` je Seite: Füllgrad, Überlauf, NURKOPF (Tabellenkopf allein), OHNEKOPF (nur echte Fortsetzungen zählen; `.kv`-Tabellen sind Fehlalarm), Überschrift unten (bei „Inhalt“ und Glossar Fehlalarm), schmale Spalten, `fit` (Sicherheitsnetz hat Schrift verkleinert). Übersicht aller Seiten: Stil `.pagedjs_pages{display:flex;flex-wrap:wrap;zoom:0.2}`. Nie `tabs.get`/`tabs.create` ohne Not (druckt die ganze Seite) – Tab-Variable behalten.
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17. `run.sh` mit `timeout 178`, `timeout_ms: 180000`; einzelne Dateien `TESTS="reportFit gpm"`. Im `KEEP_SCRIPT`-Text (Template-Literal) Backslashes doppelt schreiben (`\\s`) – sonst Syntaxfehler im Browser; Prüfung: `node -e "new Function(require(process.env.HOME+'/vt2/out/gpmReport.js').KEEP_SCRIPT)"`. **Löschen im Projektordner ist gesperrt.**
>
> **Browser App:** `?test=voll&lang=de`, 1440 × 900, Knöpfe „Beispiel „ColorGentlemen““ und „Live-Projekt E-Sources“, am Ende `setViewportSize(null)` und `localStorage.removeItem('es.projectSplit')`.
>
> Sonst wie V243/V247: F-116 (Doc V218) erst nach dem 04.12.; Funktion vor Design; Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 nachziehen (zurzeit 230 / 234); Handbuch mitführen; am Ende Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V248:** **1314** grün (**96** `*.test.ts`, neu `reportFit.test.ts`), `npx tsc --noEmit -p .` sauber.

## Was in V248 geschah

1. **Docs geprüft:** Doc V218 ohne Antwort, alle übrigen 29 Docs ohne neue Kommentare.
2. **Bericht ColorGentlemen (Enrico 20:35, Bilder):** alle vier Befunde als allgemeine Regeln behoben – Spaltenbreiten in pt nach längstem Wort (`fitTable`, `TABLE_BOX`), zu breite Tabellen als Teiltabellen mit Fortsetzung (Chancen/Risiken, Stakeholderanalyse), Sicherheitsnetz `esFit` im Browser, Tabellenkopf auf Folgeseiten (`HEAD_REPEAT`), Überschrift + QR + Kopf + erste Zeile zusammen (`esKeep`), MTA (`mtaClip`, `mtaLabelIdx`, Legende), Earned Value (`evClip`, gleicher Fehler wie MTA gefunden), PSP gleichmäßig (6 → 3 + 3) mit Pfeil und „Teil n: … bis …“ (Enrico 20:54).
3. **Durchsicht:** ColorGentlemen 147 Seiten, Live-Projekt 67 Seiten (vorher 56; Tabellen mit Mindestbreiten sind länger, dafür lesbar) – kein Überlauf, keine Buchstaben-Umbrüche, kein Tabellenkopf allein, keine verwaiste Überschrift, Kopf auf jeder Folgeseite. Leere Spalten bekommen nur ihre Mindestbreite.
4. **Enrico 21:01:** Projektlogo in voller Breite, mindestens so hoch wie die Schrift (`ProjectLogo`, `.pjlogo--img`); Knopf „⧉︎ Vergleichen & Kopieren“ neben dem Rad „Ansicht“ (DE + EN).
5. APP_VERSION V248, Handbuch Kap. 7 + Änderungsverzeichnis, Lastenheft F-266, „Gebaut V248“, Live-Projekt V248 (234 F-Punkte, 185 fertig, 19 teilweise, 26 offen).

## Offen

- **Enrico:** Rückmeldung zum Bericht (beide Projekte neu öffnen); Frage nach dem Browser beim PDF-Sichern.
- **Beobachtung (nicht geändert):** Organigramm ColorGentlemen und Zielhierarchie sind breit und darum klein (lesbar, viel Weißraum darunter). Möglich: Legende unter die Grafik statt daneben (+20 %). Drehen bringt hochkant nur ~20 %.
- **V249:** F-260 Schritt 3–4; Hilfe, Erklär-Katalog (F-256) und Tour für Rad „Seiten“, Knopf „Vergleichen & Kopieren“, zweite Seite, Kopf-/Fußzeilen-Felder.
- **Frage an Enrico (aus V243):** Spruch „Bereit, wenn du es bist.“ – nur mit seinem Ja.

## Prüfliste für Enrico (zusätzlich zu V77–V247, ab 07.12.)

- **Bericht (beide Projekte):** keine Spalte bricht Buchstabe für Buchstabe; „Chancen und Risiken“ als zwei Teiltabellen mit „Fortsetzung“; Tabellenkopf nie allein am Seitenende und auf jeder Folgeseite wiederholt; MTA und Earned Value nur bis Projektende, Beschriftungen lesbar; PSP zwei gleich große Teile mit Pfeil und Hinweis auf den anderen Teil.
- **Projektansicht:** Logo neben dem Namen gut erkennbar; Knopf „⧉︎ Vergleichen & Kopieren“ öffnet die zweite Seite.

## Commit-Text V248 (e-sources)

**Summary:** `V248: Projektbericht passt sich selbst an – Spalten, Teiltabellen, Kopf auf Folgeseiten, MTA/EV/PSP (F-266); Knopf „Vergleichen & Kopieren“, größeres Logo`

**Description:**
```
- F-266 (Enrico 20:35, 20:45, 20:54 – Bericht ColorGentlemen): Spaltenbreiten in pt nach längstem Wort, zu breite Tabellen als Teiltabellen mit Fortsetzung (Code/Bezeichnung in jedem Teil), leere Spalten schmal, Umbruch nach „/“, Sicherheitsnetz esFit im Browser, Tabellenkopf auf jeder Folgeseite (HEAD_REPEAT), Überschrift + QR-Code + Kopf + erste Zeile zusammen
- MTA und Earned Value: Achsen bis Projektende (mtaClip, evClip), Beschriftungen ohne Überlappung, Legende voll; PSP gleichmäßig geteilt mit Pfeil und Hinweis auf die anderen Teile
- Geprüft im Browser mit QR-Codes und Logo: ColorGentlemen 147 Seiten, Live-Projekt 67 Seiten
- Projektansicht: Knopf „Vergleichen & Kopieren“ öffnet die zweite Seite (F-260), Logo in voller Breite und größer
- Docs geprüft (V218 ohne Antwort, keine neuen Kommentare)
- Tests: 1314 grün (96 Dateien, neu reportFit.test.ts), tsc sauber
- Handbuch, Lastenheft F-266 und „Gebaut V248“, APP_VERSION V248, Live-Projekt V248, Übergabe V248 (mit mk.js und measure.js)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q5r2smmS9PQrzGKYfh
```
