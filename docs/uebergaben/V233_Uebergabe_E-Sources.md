# Übergabe V233 → V234 E-Sources

Stand: 01.12.2026 · Chat V233 · Nächster Chat: **V234 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V234 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **NF-04**, **„Gebaut V233“**, **„Gebaut V232“**, **F-253**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste wie in `V231_Uebergabe_E-Sources.md`, 56 Kennungen – Befehl dort; Abfrage je Doc `container {kind: project, id: <Kennung>}`, `object: "utterance"`, **ohne `payload`** – mit `payload: {}` lehnt das Werkzeug ab). **Zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare prüfen** (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86`, `export` markdown, Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf neue Kommentare (alle bisherigen Einträge sind vom 28./29.11.).
>
> **Nicht nach einem neuen Wunsch fragen.** Enrico schreibt ihn selbst in die Startnachricht.
>
> **Erstes Paket V234: NF-04 Schritt 3 weiter** (Doc V231): Desks, Notizen, Library. Fertig englisch: PAD, NOTE, DOCK, PAD_STAGE. Lücken zählen: `cp $HOME/miss.js $HOME/vt2/out/ && cd $HOME/vt2/out && NODE_PATH=$HOME/vt2/node_modules node miss.js FOOT_TEXT LIB_TEXT …` (Skript unten; `run.sh` vorher einmal laufen lassen). Vorschlag Reihenfolge: Library (LIB 15, BULK 33, LINK_CHECK 20, SOURCE_OPEN 9, SOURCE_SUGGEST 19, CATEGORY 26) → Portal (PORTAL_SHOW 49, RELOAD 8, ZOOM 19, OVERFLOW 13, STAGE 69, ARRANGE 14) → FOOT 52, SHEET 47, DRAFT 19, DUE 12, TAG 28, STAR 11 → Layouts (NOTES_LAYOUT 44, TASK_LAYOUT 44, DESK_LAYOUT 122, CASE 56) → INK, VOICE, AUDIO, NOTE_DOCS, DOC 176, KIT 175, Rest TERMS (97). **Feste Texte in Komponenten wandern nach `terms.ts` (deutscher Wortlaut unverändert), dann Englisch in `terms.en.ts`; fertige Gruppen in `lang.test.ts` unter `done` eintragen.** Danach Schritt 4 (Project Desk) und 5 (Hilfe, Touren, Glossar, Datum/Wochentag an der Uhr, `placeText`/`arrangeText` in `focus.ts`).
>
> **Wichtig beim Übersetzen:** (1) Kein Code darf Elemente über deutsche `aria-label` suchen – vor dem Übersetzen `grep -rnoE "\[aria-label[^]]*\]" web/src`; offen: `[aria-label="Adresse"]` (App.tsx 3241, tour.ts 76/797), `[aria-label="Portal-Optionen"]` (App.tsx 5919, tour.ts 487/621), `aria-label^="Neuen Slot anlegen"` (App.tsx 856), `aria-label^="Kopf der Ansicht"` (ProjectForms.tsx). (2) Kein Code darf Daten über übersetzte Namen finden; Datenwerte wie die Fokusfarben `'grün'` bleiben, nur das Wort kommt aus der Wortliste (`colorWord`). (3) Module, die `terms.ts` importieren, dürfen nicht von `terms.ts` importiert werden. (4) **Neu V233:** Jede Gruppe in `terms.en.ts` muss ein Objekt sein – Funktionen auf oberster Ebene von `terms.ts` (wie früher `sampleText`) lassen sich nicht überlegen und machen die englische Seite weiß; solche Texte in ein Objekt legen (Muster `SAMPLE_PROJECT_TEXT.of`). Der Test prüft das. (5) Nach jedem Schritt im **frischen Tab** auf `pageErrors()` prüfen; ist der Browser-Bereich ausgeblendet, laufen Seiten nicht weiter (Menüs öffnen nicht) – dann nur Fehler und Kopfleiste prüfen.
>
> Sonst wie V232: Termin Fr 04.12. – bis dahin bleibt die deutsche App bei jedem Schritt unverändert; F-116 (Doc V218) erst nach dem 04.12., F-207 Anteil im Heimat-Desk als Doc nach dem 04.12., iCloud-Ablage und Desktop-App nach dem 04.12.; F-253 Schritte 5–6 ab 07.12. Funktion vor Design; Enricos Daten nicht verändern (nur `?test=voll`, nicht auf „Bericht“ klicken; Sprachwahl im Testmodus nur sessionStorage); vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**); Handbuch mitführen; Dashboards wie V127; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. `xmlLite.ts` gehört MS Project, der Office-Leser heißt `officeXml.ts`. Gesamtkonzept Design und Accessibility mitdenken – alles auf einer Mitte. Enrico arbeitet auch an 27" und 49". Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen. Lange Texte in `device_bash` in Teilen schreiben (eine Eingabe hat eine Obergrenze).

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; in `run.sh` nur Z. 13–16). Tests V233: **1255** grün (**89** `*.test.ts`), `npx tsc --noEmit -p .` sauber. Lücken-Skript `$HOME/miss.js` (in der VM neu anlegen):

```
const DE = require('./terms.js'); const {EN} = require('./terms.en.js'); const {missingTexts} = require('./lang.js');
for (const g of process.argv.slice(2)) console.log(g, missingTexts(DE[g]||{}, EN[g]||{}).length);
```

## Was in V233 geschah

1. Doc V218 weiter ohne Antwort; alle 56 Docs ohne neue Kommentare (01.12. ~12:50). V231+V232 waren schon committet (`0cf7e27`).
2. Schritt 2 fertig: Knopf „Dieser Desk“, Fokusanzeige (neue Gruppe `FOCUS_SHOW_TEXT`, auch „Fokus dieses Desks“ und Dialog „Fokusanzeige anpassen“), Begrüßung (auch Tagesgruß in `welcome.ts`), Farbpipette, Abgleich, Inside-Menü, Rad „New“ mit allen Seiten, Uhr-Blatt, Beispielprojekte – deutsch unverändert, englisch vollständig.
3. Fehler behoben: `sampleText` (Funktion auf oberster Ebene) → `SAMPLE_PROJECT_TEXT.of`; sonst weiße Seite auf Englisch. Neuer Test.
4. Schritt 3 begonnen: PAD_TEXT, NOTE_TEXT, DOCK_TEXT, PAD_STAGE_TEXT englisch.
5. Handbuch Kap. 11 + V233, Lastenheft „Gebaut V233“ und NF-04, APP_VERSION V233, Live-Projekt V233 (222 F-Punkte, 174 fertig, 18 teilweise, 26 offen).

## Offen

- **V234:** Schritt 3 weiter (Liste oben), dann Schritte 4–5 aus Doc V231.
- Nach dem 04.12.: F-116 (Doc V218), F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage, Desktop-App.
- Ab 07.12.: F-253 Schritte 5–6, PDF-Leser mit Enricos Dateien, F-252 VoiceOver, F-230, F-209 Rest, F-189 Touch; F-200 Brücken-Skript nach der Testphase; F-251; Prüfung beider Sprachen.

## Prüfliste für Enrico (zusätzlich zu V77–V232, ab 07.12.)

- Auf English: Kopfleiste ganz englisch (Desk-Name, Inside-Menü, Desk wechseln, Uhr, Fokusanzeige, Rad „New“ mit allen Seiten, Launcher). Zahnrad › Fokusanzeige anpassen englisch. Begrüßung „Good morning/Hello/Good evening“. Ein Pad mit Notizblock: Reiter, Pad-Optionen, Dock, Main Stage englisch.
- Auf Deutsch: alles genau wie vorher (Fokusanzeige „grün/gelb …“ mit Komma, Begrüßung „Guten Tag“).

## Commit-Text V233 (e-sources)

**Summary:** `V233: NF-04 Englisch – Kopfleiste fertig, Pads und Notizen englisch`

**Description:**
```
- NF-04 Schritt 2 fertig: Knopf „Dieser Desk“, Inside-Menü, Desk wechseln, Uhr-Blatt, Rad „New“ mit allen Seiten, Begrüßung, Farbpipette, Abgleich (mit Tour) englisch
- Neue Gruppe FOCUS_SHOW_TEXT: Fokusanzeige, „Fokus dieses Desks“ und Dialog „Fokusanzeige anpassen“ aus focus.ts, Overview.tsx, FocusRule.tsx und App.tsx; Farbwerte bleiben Daten (colorWord)
- Feste Texte aus Greeting.tsx, welcome.ts, Sync.tsx und ColorPicker.tsx nach terms.ts, deutscher Wortlaut unverändert
- Fehler behoben: sampleText ließ sich nicht überlegen (weiße Seite auf Englisch) – jetzt SAMPLE_PROJECT_TEXT.of
- NF-04 Schritt 3 begonnen: Pads, Notizen, Dock und Main Stage im Pad englisch
- Tests: 28 fertige Gruppen ohne Lücken, jede englische Gruppe ist ein Objekt; 1255 grün
- Handbuch Kap. 11, Lastenheft NF-04 und „Gebaut V233“, Live-Projekt V233, Übergabe V233

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4dq8x6ZkUuYf2i2qG
```
