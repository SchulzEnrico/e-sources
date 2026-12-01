# Übergabe V238 → V239 E-Sources

Stand: 01.12.2026 · Chat V238 · Nächster Chat: **V239 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V239 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **NF-04**, **„Gebaut V238“**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen:** zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86` – **`ref {object: "file", id: "7d863bfe-be86"}`**, `payload {export: {format: "markdown"}}`, Ergebnis kommt als base64; Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf **neue** Kommentare (Stand V238: neueste vom 29.11., alle verarbeitet). Kennungen wie in V234 (`grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* V226_* V231_* V234_* | sort -u` – 28 Docs, V235–V238 ohne neues Doc). Abfrage je Doc `container {kind: project, id: <UUID>}`, `object: "utterance"`, **ohne `payload`**; parallel in Blöcken zu 9–10.
>
> **Nicht nach einem neuen Wunsch fragen.** Enrico schreibt ihn selbst in die Startnachricht.
>
> **Erstes Paket V239: NF-04 – übrige Gruppen** (Doc V231). Stand V238: **127 Gruppen** in `lang.test.ts` › `done`, offen **1332 Texte in 28 Gruppen**: Kanban-Rest KVIEW 43, TL 38, STATS 31, KANBAN_MORE 58, MATRIX 48, BOARD_TPL 51, BTN 39, REMIND 38, WATCH 32, FIELD 58, COMMENT 41; Cockpits NOTES_COCKPIT 55, TASKS 38, TASK_STAGE 27, RULES 74, RULE_SET 98, FEEDBACK 52, FEEDBACK_COCKPIT 40, FEEDBACK_CARD 99; Timer FOCUS_TIMER 41, TIMERS 55; sonst WELCOME 35, SEND 32, JACKPOT 31, DEV 41, INSPECT 66, TRANSFER_PICK 39, WHEEL_ORDER 32. Vor jeder Gruppe in der zugehörigen Komponente nach festen deutschen Texten suchen (z. B. `grep -nE "(>[^<{}]*[äöüÄÖÜß][^<{}]*<|['\`\"][^'\`\"]*[äöüÄÖÜß][^'\`\"]*['\`\"])" <Datei>` plus `title="…"`/`label: '…'`), die festen Texte nach `terms.ts` verschieben. Danach **Schritt 5** (Hilfe, Touren, Glossar, `placeText`/`arrangeText` in `focus.ts`). **In Kanban-Komponenten (V238 nicht geprüft):** KanbanSheet, CardChecklists, CardCover, CardMirrors, KanbanViews u. a. auf feste Texte durchsehen.
>
> **Werkzeuge (VM):** `$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17 (`cd $HOME && sed -n 11,17p mnt/Projects/e-sources/docs/uebergaben/V157_Uebergabe_E-Sources.md > setup.sh && bash setup.sh`), `run.sh` **im Vordergrund** mit `timeout 175` (dauert nur ~35 s). **Schnellprüfung (neu V238, 2 s):** `quick.sh` übersetzt nur `terms.en.ts` + `lang.ts` nach `$HOME/vt2/q` und kopiert die Skripte dorthin – damit `all.js`/`show.js`/`miss.js` nach jedem Einfügen ohne vollen Testlauf:
> ```
> cd $HOME/mnt/Projects/e-sources/web
> rm -rf $HOME/vt2/q; npx tsc --outDir $HOME/vt2/q --module commonjs --target es2020 --esModuleInterop --skipLibCheck --moduleResolution node src/workspace/terms.en.ts src/workspace/lang.ts 2>&1 | head -20
> cp $HOME/miss.js $HOME/all.js $HOME/show.js $HOME/vt2/q/
> ```
> Englische Funktionen ohne Typen schreiben – `EN: EnglishTerms` gibt die Parameter vor. Schlüssel mit Leerzeichen/Bindestrich in Anführungszeichen. **Feste Texte wandern nach `terms.ts` (Wortlaut unverändert), dann Englisch; fertige Gruppen in `lang.test.ts` unter `done`.** Vor dem Übersetzen eines `aria-label`/`title` prüfen, ob es gesucht wird – auch im **CSS**: `grep -rnE "\[(aria-label|title)[*^]?=" web/src`. **Achtung Schritt 5:** `Search.tsx` vergleicht `h.group === 'Begriffe'` (Datenwert der Hilfe) – beim Übersetzen der Hilfe-Gruppen auf eine Kennung umstellen.
>
> **Bei jeder neuen oder geänderten Funktion mitpflegen** (seit V234): Erklär-Katalog `explain.ts` + `EXPLAIN_TEXT.items` (DE **und** EN), feste Plätze statt Springen, Kopfleisten-Knöpfe Neumorph, „Projekt-Filter“ statt „Inside“.
>
> Sonst wie V237: Termin Fr 04.12. – bis dahin bleibt die deutsche App bei jedem Englisch-Schritt unverändert; F-116 (Doc V218) erst nach dem 04.12., F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage und Desktop-App nach dem 04.12.; F-253 Schritte 5–6 ab 07.12. Funktion vor Design; Enricos Daten nicht verändern (nur `?test=voll` bzw. `?test=slot`, nicht auf „Bericht“ klicken; Sprachwahl im Testmodus nur sessionStorage; `?lang=en|de` zum Prüfen). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**) und in `gpm.test.ts` Z. 761 die Zahl nachziehen, falls neue F-Punkte dazukamen; Handbuch mitführen; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. Accessibility mitdenken. Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen. Lange Texte in `device_bash` in Teilen schreiben.

**Tests V238:** **1268** grün (**91** `*.test.ts`), `npx tsc --noEmit -p .` sauber.

Skripte (in `$HOME`):

```
// miss.js – Lücken je Gruppe zählen
const DE = require('./terms.js'); const {EN} = require('./terms.en.js'); const {missingTexts} = require('./lang.js');
for (const g of process.argv.slice(2)) console.log(g, missingTexts(DE[g]||{}, EN[g]||{}).length);
// all.js – alle Gruppen mit Lücken
const plain=(v)=>v&&typeof v==='object'&&!Array.isArray(v); let t=0; const out=[];
for (const g of Object.keys(DE)) { const v=DE[g]; if(!plain(v)) continue; const n=missingTexts(v, EN[g]||{}).length; if(n){out.push(`${g} ${n}`); t+=n;} }
console.log(out.join(' | ')); console.log('Gruppen', out.length, 'Texte', t);
// show.js – fehlende Schlüssel mit deutschem Text
const get=(o,p)=>p.split('.').reduce((a,k)=>a==null?a:a[k],o);
for (const g of process.argv.slice(2)) for (const p of missingTexts(DE[g]||{}, EN[g]||{})) { const v=get(DE[g],p); console.log(`${g}.${p} = ${typeof v==='function'?v.toString().slice(0,300):JSON.stringify(v).slice(0,300)}`); }
```

(Die drei Dateien beginnen jeweils mit der ersten Zeile von `miss.js`.) `ins.py`:

```
import sys, re
p=sys.argv[1]; src=open(sys.argv[2]).read(); s=open(p).read()
anchor="  /** V236 (NF-04): Main Stage. */"
blocks=re.split(r'^@@ (\w+)\n', src, flags=re.M)[1:]
for g, body in zip(blocks[0::2], blocks[1::2]):
    m=re.search(r'^  '+g+r': \{\n', s, flags=re.M)
    if m: s=s[:m.end()]+body+s[m.end():]; print('ergänzt', g)
    else: s=s.replace(anchor, f"  {g}: {{\n{body}  }},\n"+anchor,1); print('neu', g)
open(p,'w').write(s)
```

## Was in V238 geschah

1. **Docs geprüft:** Doc V218 weiter ohne Antwort (Spalte „Antwort Enrico“ leer, keine Kommentare), alle übrigen 27 Docs ohne neue Kommentare (neueste vom 29.11.).
2. **NF-04 Schritt 4 – Project Desk ganz englisch:** zuerst die Rahmen PROJECTS, PSP (= WBS), GANTT, NET (ES/EF/LS/LF), RES, PERSONS, WORKPAD, EMPTY_PICK; dann FORMS (252 Texte), STEER (Risiken/Änderungen), SCRUM, DECISION (Nutzwertanalyse); danach PROJECT_FIELD, PROJECT_KANBAN, COVER_SHEET, CONTENTS, SOURCE_MAP, MEDIA, PERSON, FOCUS, TIME, EXCHANGE, RESYNC, PROJECT_FEEDBACK, OUTLINE, LAYOUT, PAPER, DOC_SHEET und TERM_EXAMPLE (141 Begriffs-Beispiele).
3. **Kanban-Grundlagen englisch:** KANBAN, CHECK, COVER, VOTE, COL_LOOK, MIRROR, FILTER.
4. **Feste Texte nach `terms.ts`** (Wortlaut unverändert): Monatsnamen und „KW n“ der Gantt-Zeitachse (`GANTT_TEXT.months`, `weekTick`), „Entf“ am Löschen-Knopf im Steckbrief (`PROJECTS_TEXT.delKey`), „Rückgängig“ beim leeren Sheet (`EMPTY_PICK_TEXT.undo`), „ (läuft)“ am Sprint (`FORMS_TEXT.runningTag`), Farbfeld im Layout (`LAYOUT_TEXT.pickColor`).
5. **Zahlen in Formularen in der Sprache:** `fmtNumber` mit `loc` (Bericht ruft ohne und bleibt deutsch), Anzeige und Eingabe in ProjectForms, Entscheidungen, Kartenfelder, Kapazität im Personen-Cockpit. Vorgänger auf Englisch als FS/SS/FF/SF eingebbar (Parser konnte das schon); die Spalte zeigt weiter EA/AA/EE/AE.
6. APP_VERSION V238, Handbuch Kap. 11 + Änderungsverzeichnis, Lastenheft NF-04 und „Gebaut V238“, Live-Projekt V238 (226 F-Punkte, 178 fertig, 18 teilweise, 26 offen), `gpm.test.ts` unverändert. **127 Gruppen** lückenlos (vorher 91). Kein Browser-Test (Regel: getestet wird, wenn alles steht).

## Offen

- **V239:** NF-04 übrige 28 Gruppen (Liste oben), dann Schritt 5.
- Erklär-Katalog Bereich für Bereich erweitern (Cockpit, Notizen-Inhalt, Kanban, Project-Desk-Ansichten, Zahnrad-Menü, New › Doc).
- Beobachtet in V235: Rad „New – Inhalt“ stand auf „Doc“, Enter öffnete die Seite „Task“ (nach Pfeiltasten) – prüfen.
- Später überlegen: Vorgänger-Spalte im Gantt auf Englisch als FS/SS/FF/SF anzeigen (`predText` in `gantt.ts` – aber Bericht bleibt deutsch, also nur in der Anzeige).
- F-258 später möglich: Vorlagen (Brief, Kostenliste), Ablage in iCloud.
- Nach dem 04.12.: F-116 (Doc V218), F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage, Desktop-App.
- Ab 07.12.: F-253 Schritte 5–6, PDF-Leser mit Enricos Dateien, F-252 VoiceOver, F-230, F-209 Rest, F-189 Touch; F-200 Brücken-Skript nach der Testphase; F-251; Prüfung beider Sprachen.

## Prüfliste für Enrico (zusätzlich zu V77–V237, ab 07.12.)

- Auf English (`?test=voll&lang=en`): Project Desk – Projektliste, Steckbrief (Project charter), Ansichten-Rad (Contents, Profile, Forms, WBS, Gantt, Network, Kanban, Resources, Risks, Changes, Decisions, Reports, Layout, Backlog); Gantt mit Monaten „Jan … Dec“ und „Wk 49“, Basisplan, Vorgänger „5SS+2“ eintippen; Netzplan-Legende (ES/EF/LS/LF); Formulare blättern, Grafiken, Eisenhower; Risiken-Matrix; Backlog mit Sprint starten/abschließen, Burndown; Nutzwertanalyse Schritt für Schritt; Personen-Cockpit, Projektfokus, Stundenzettel, Stechuhr; Export-Auswahl; Gliederung, Layout-Vorlage, Deckblatt. Zahlen: Budget „12,500 €“, Eingabe „2.5“ in einem Zahlenfeld.
- Auf English: Kanban-Spaltenmenü, WIP-Limit, Checklisten, Titelbild, Abstimmen, Spaltenfarbe/Einklappen, Spiegeln, Filter.
- Auf Deutsch: alles genau wie vorher (Gantt „Mär“, „KW 49“, Zahlen „12.500 €“, Eingabe „2,5“), Bericht unverändert deutsch.

## Commit-Text V238 (e-sources)

**Summary:** `V238: NF-04 Project Desk, Formulare mit Zahlen und Kanban-Grundlagen englisch`

**Description:**
```
- NF-04 Schritt 4 fertig: ganzer Project Desk englisch – Projekte, PSP (WBS), Gantt, Netzplan, Ressourcen, Personen, Formulare, Risiken/Änderungen, Scrum, Entscheidungen, Meldungen, Gliederung, Layout, Deckblatt, Inhalt, Projektsuche, Austausch/Abgleich, Medien, Zeit/Stechuhr, Projektfokus
- Englisch auch: Begriffs-Beispiele (TERM_EXAMPLE) und Kanban-Grundlagen (Spalten, Checklisten, Titelbild, Abstimmen, Spaltenfarbe, Spiegel, Filter) – 127 Gruppen ohne Lücken
- Feste Texte nach terms.ts (deutscher Wortlaut unverändert): Monate und KW der Gantt-Zeitachse, Entf-Tooltip, Rückgängig beim leeren Sheet, „(läuft)“ am Sprint, Farbfeld im Layout
- Zahlen in Formularen, Entscheidungen, Kartenfeldern und Kapazität in der gewählten Sprache (fmtNumber mit loc); ICB4-Bericht bleibt deutsch
- Docs geprüft (V218 ohne Antwort, keine neuen Kommentare)
- Tests: 1268 grün (91 Dateien), tsc sauber
- Handbuch Kap. 11, Lastenheft NF-04 und „Gebaut V238“, APP_VERSION V238, Live-Projekt V238, Übergabe V238

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4nbErMtD14nbqLacV
```
