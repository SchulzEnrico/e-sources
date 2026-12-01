# Übergabe V246 → V247 E-Sources

Stand: 01.12.2026 · Chat V246 · Nächster Chat: **V247 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V247 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **F-265**, **F-266**, **F-260** (Stand V246), **„Gebaut V246“**, **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V243_Uebergabe_E-Sources.md` (Doc V218 zuerst per `export`, dann alle per `query` ohne `payload`) – **29 Docs**: Kennungen wie V243 plus Doc V245 `2d141367-fad9-4ab4-aa3e-e97179821286`. Stand V246: neueste Kommentare vom 29.11., alle verarbeitet; Doc V218 ohne Antwort.
>
> **Erstes Paket V247 (Bericht vor dem Termin Fr 04.12.):** (1) **F-265 Kopf- und Fußzeile anpassbar** – Grundsatzfrage, also zuerst **Entscheidungs-Doc** an der Seite (Optionen, z. B. je Projekt drei Felder oben/unten mit Platzhaltern wie {Projektnummer}, {Projekt}, {Vorlage}, {Stand}, {Version}, {Seite}; Ort: Layout-Vorlage oder Formular „0 Deckblatt“; Logo-Platz; Spalte „Antwort Enrico“), PDF nach `docs/Arbeitspakete/`, nach Antwort bauen. Heute fest in `gpmReport.ts` `reportHtml` (`@page`), anpassbar nur `printNo`, `printPage`, `printLogo`. (2) **F-266 Rest:** Auslastungsdiagramm im Bericht (Legende aller ~240 Arbeitspakete – z. B. nur Arbeitspakete mit Stunden im Zeitraum oder nach Teilaufgabe zusammengefasst) und Organigramm größer. Danach den **ganzen Bericht** noch einmal Seite für Seite ansehen (Enrico: „Guck dir das gesamte Dokument an“). (3) **F-260 Schritt 2** (zweite Seite im Project Desk, je Seite Projektwahl, Rad „Ansicht“ und **eigene Suchleiste**), dann Schritt 3 Ziehen/Übernehmen mit den Funktionen aus `projectCopy.ts`/`projectCopyForms.ts`, Schritt 4 Vergleichen. **Nicht nach einem neuen Wunsch fragen.**
>
> **Bericht im Browser prüfen** (der Blob aus „Bericht“ öffnet im eingebauten Browser nicht): Skript `$HOME/rep/mk.js` wie unten anlegen, Test-Gerüst kompilieren (`run.sh` legt `$HOME/vt2/out` an), dann `cd web && NODE_PATH=$HOME/vt2/node_modules:$PWD/node_modules node $HOME/rep/mk.js $PWD/public/_check/report.html` – der Ordner `web/public/_check/` ist gitignore. Im Browser `http://localhost:2910/_check/report.html` (Paged.js läuft nur, wenn der Browser sichtbar ist – `browser.show()`; Seiten `.pagedjs_page`). Überlauf je Seite messen (Element rechts/unten über Seitenrand minus Rand) und verkleinert ansehen (`.pagedjs_pages { display:flex; flex-wrap:wrap; zoom:.36 }`).
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17. `run.sh` mit `timeout 178`, `timeout_ms: 180000`; einzelne Dateien `TESTS="projectCopyForms gpm"`. PDF eines Docs: Markdown → `pandoc x.md -o x.docx` → `soffice --headless --convert-to pdf x.docx`. **Löschen im Projektordner ist gesperrt.**
>
> **Browser:** eingebauter Browser, `?test=voll&lang=de`, 1440 × 900, am Ende `setViewportSize(null)`. Begrüßung erst schließen (fängt den Fokus). Project Desk: Rad „Arbeitsweise dieses Desks“ auf „Projects“, Knopf „Live-Projekt E-Sources“, Rad „Ansicht des gewählten Projekts“ auf „Formulare“; der Knopf „Bericht“ (`button.pjf__report`) liegt im Überlauf-Menü.
>
> Sonst wie V243: F-116 (Doc V218) erst nach dem 04.12.; Funktion vor Design; Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 nachziehen (zurzeit 230 / 234); Handbuch mitführen; am Ende Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V246:** **1300** grün (**94** `*.test.ts`, neu `projectCopyForms.test.ts`), `npx tsc --noEmit -p .` sauber.

**Skript `$HOME/rep/mk.js`:**

```
const out = process.env.HOME + '/vt2/out/';
const W = require(out + 'workspace.js'), Lv = require(out + 'liveProject.js'), Rp = require(out + 'gpmReport.js');
const ws = Lv.refreshLiveProject(W.defaultWorkspace(), Date.parse('2026-12-01T18:00:00Z'));
const html = Rp.reportHtml(ws, 'pj-es', { day: '2026-12-01', version: 'V246', paged: process.argv[3] === 'flat' ? undefined : '/node_modules/pagedjs/dist/paged.polyfill.js' });
require('fs').writeFileSync(process.argv[2], html);
console.log('ok', html.length);
```

## Was in V246 geschah

1. **Docs geprüft:** Doc V218 weiter ohne Antwort, alle übrigen 28 Docs ohne neue Kommentare.
2. **F-263 Favicons in der Slotmaschine:** im Testmodus luden alle Symbole (auch auf den drehenden Walzen); Ursache bei echten Seiten: viele haben kein `/favicon.ico` (ChatGPT, Gmail, Outlook, Notion, Enpal, GitHub Pages, Hanse College). Neu `display.ts` `faviconUrls` (Ersatz-Kette ohne fremden Dienst: `/favicon.ico` → `/apple-touch-icon.png` → Hauptdomain bei Unterseiten), `SiteIcon` geht die Kette weiter, Slotmaschine lädt sofort (`eager`). Gmail zeigt jetzt das Google-Symbol. Hilfe DE/EN, Handbuch.
3. **F-260 Schritt 1 fertig:** `workspace/projectCopyForms.ts` (`copyRows`, `undoRows`, `copyForm`, `appendBrief`, `restoreKeys`, `copyDecision`, `moveTasks`, `projectFrom`, `compareRows`, `canCopyRows`, `LIST_OF`, `NOTE_SOURCES`), `Project.copied` mit `parseCopied` in `gpm.ts`, `parseItem`/`ItemOf` exportiert, `branchIds` in `projectCopy.ts`; Test `projectCopyForms.test.ts` (3).
4. **F-265, F-266 neu** (Enrico 19:27, 19:35). **F-266** nach Durchsicht aller Seiten gebaut: Hochformat unter Paged.js, Spaltenbreiten nach Inhalt (`colWidths`, `tableOf` – Breite an jeder Zelle), Balkenplan in Teilen (`ganttPages`, `GanttPart`), PSP in Seiten (`pspSheetPages`), Steckbrief auf einer Seite (`.charterbox`). Live-Projekt: 53 statt 99 Seiten, kein Überlauf. Rest: Auslastungsdiagramm, Organigramm. **F-265** offen.
5. APP_VERSION V246, Handbuch (Seitensymbole, Projektbericht auf Papier, Änderungsverzeichnis), Lastenheft, Live-Projekt V246 (234 F-Punkte, 183 fertig, 20 teilweise, 27 offen), `gpm.test.ts` 230.

## Offen

- **V247:** F-265 (Doc), F-266 Rest, ganzer Bericht noch einmal; dann F-260 Schritt 2–4; Erklär-Katalog Gantt/PSP, Library, Cockpit.
- **Frage an Enrico (aus V243):** Spruch „Bereit, wenn du es bist.“ – Original auf „Ready when you are.“ ändern? Nur mit seinem Ja.
- Nach dem 04.12. / ab 07.12. wie V243.

## Prüfliste für Enrico (zusätzlich zu V77–V245, ab 07.12.)

- **Slotmaschine:** Symbole von Gmail/Google-Diensten erscheinen; Seiten ganz ohne festes Symbol (ChatGPT, Notion) zeigen den farbigen Buchstaben.
- **Projektbericht (E-Sources):** keine Tabelle läuft aus dem Bild; Spalten passen zum Inhalt; Balkenplan in Teilen lesbar; PSP auf mehreren Seiten; Steckbrief auf einer Seite; Zielhierarchie ganz im Bild.

## Commit-Text V246 (e-sources)

**Summary:** `V246: Projektbericht lesbar ohne Überlauf (F-266), Kopier-Logik für Formulare, Steckbrief und Entscheidungen (F-260), Seitensymbole mit Ersatz-Kette (F-263)`

**Description:**
```
- F-266 (Enrico): Projektbericht über alle Seiten geprüft – breite Formulare unter Paged.js hochkant statt abgeschnitten, Spaltenbreiten nach Inhalt, Balkenplan in Teilen zu 50 Vorgängen, PSP auf Seiten mit höchstens 5 Spalten, Steckbrief auf einer Seite (Live-Projekt 53 statt 99 Seiten)
- F-265 (Enrico): Kopf- und Fußzeile anpassbar – aufgenommen, Entscheidungs-Doc folgt
- F-260 Schritt 1 fertig: projectCopyForms.ts – Formularzeilen, ganze Formulare und Kapiteltexte, Steckbrief anhängen, Entscheidung ohne Bewertungen, Verschieben, Neues Projekt aus Quelle, Vergleich; Herkunft Project.copied; Test projectCopyForms.test.ts
- F-263 (Enrico): Seitensymbole mit Ersatz-Kette ohne fremden Dienst (Apple-Symbol, Hauptdomain), Slotmaschine lädt sofort
- Docs geprüft (V218 ohne Antwort, keine neuen Kommentare)
- Tests: 1300 grün (94 Dateien), tsc sauber
- Handbuch, Lastenheft F-260, F-263, F-265, F-266 und „Gebaut V246“, APP_VERSION V246, Live-Projekt V246, Übergabe V246

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q6hxUwATJdi8eXWFof
```
