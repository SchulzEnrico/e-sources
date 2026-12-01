# Übergabe V239 → V240 E-Sources

Stand: 01.12.2026 · Chat V239 · Nächster Chat: **V240 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V240 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **NF-04**, **„Gebaut V239“**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen:** zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86` – **`ref {object: "file", id: "7d863bfe-be86"}`**, `container {kind: project, id: <Slug>}`, `payload {export: {format: "markdown"}}`, Ergebnis kommt als base64; Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf **neue** Kommentare (Stand V239: neueste vom 29.11., alle verarbeitet). Kennungen wie in V234 (`grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* V226_* V231_* V234_* | sort -u` – 28 Docs, V235–V239 ohne neues Doc). Abfrage je Doc `container {kind: project, id: <UUID>}`, `object: "utterance"`, **ohne `payload`**; parallel in Blöcken zu 9–10.
>
> **Nicht nach einem neuen Wunsch fragen.** Enrico schreibt ihn selbst in die Startnachricht.
>
> **Erstes Paket V240: NF-04 Schritt 4b – Textlisten außerhalb von `terms.ts`** (die englische Liste erreicht nur `terms.ts`). Alle 155 Gruppen in `terms.ts` sind lückenlos (`all.js` → 0). Finden: `grep -rnE "^export const [A-Z_]+(_TEXT|_LABELS?|_NAMES?) *(:[^=]*)?= *\{" --include=*.ts* web/src | grep -v terms` und `grep -rnE "^export const [A-Z_]+: Record<[^>]*, string> = \{" --include=*.ts* web/src | grep -v terms`. Kandidaten: `SOURCE_LINK_TEXT` (noteSources.ts → SourceChips), `MOBILE_TEXT` (MobileGate.tsx), `ARBZG_TEXT`/`STAMP_LABEL` (timeSheet.ts), `ABBREV_TEXT`/`ABBREV_BASE` (abbrevs.ts), `PIC_TEXT` (termPics.ts), `FILE_LABELS` (feedback.ts), `COL_STATE_NAME`/`COL_SORT_NAME`/`TODO_ORDER_NAME` (sheets.ts), `VIEW_BASE` (notes.ts), `SCRUM_EVENT_NAME` (scrumEvents.ts), `ENTRY_KIND` (projectSearch.ts), `LABEL_COLOR_DE` (trello.ts – Import, eher Daten), die `*_LABEL`-Tabellen in `formKit.ts` (Z. 55–92). **Vorsicht:** `formKit`-Beschriftungen und `GPM_CHAPTERS` speisen auch den **ICB4-Bericht, der deutsch bleibt** – vor dem Verschieben mit `grep -rn <NAME> web/src` die Verwendung prüfen und Anzeige (terms.ts, übersetzt) vom Bericht (feste deutsche Liste) trennen. Muster wie V239 `QUAD_NAME`: Werte nach `terms.ts` in die passende Gruppe, am alten Ort `export const X = GRUPPE.x;` (Überlagerung ändert verschachtelte Objekte an Ort und Stelle, daher bleibt der Verweis gültig). Prüfen, ob ein Wert irgendwo **verglichen oder gespeichert** wird (wie `contrastGrade` = „zu gering“ → Kennung bleiben lassen, nur Anzeige über `INSPECT_TEXT.gradeName`). Dann **feste Texte in Komponenten**: `App.tsx` (~39 Meldungen/Tooltips, `grep -nE "(>[^<{}]*[äöüÄÖÜß][^<{}]*<|['\`\"][^'\`\"]*[äöüÄÖÜß][^'\`\"]*['\`\"])" web/src/App.tsx`), `docSave.ts` (4), `SourceChips.tsx` (4), `Closed.tsx` (Schließen-Knopf), `Colors.tsx` (Tour-Knopf, Schließen), `RuleKit.tsx` (Z. 468 „fällig“, Z. 536 „Auslöser“), `SortOwn.tsx` (Z. 98 „für“). Auch Texte **ohne Umlaut** suchen (z. B. `aria-label="Profil …"`, `title="…"` mit festen Wörtern). Danach **Schritt 5** (Hilfe, Touren, Glossar, `GLOSS_TEXT` in Help.tsx, `QUESTION_TEXT` in help.ts, `placeText`/`arrangeText` in `focus.ts`; feste Texte in Help.tsx 7, Tour.tsx 2).
>
> **Werkzeuge (VM):** `$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17 (`cd $HOME && sed -n 11,17p mnt/Projects/e-sources/docs/uebergaben/V157_Uebergabe_E-Sources.md > setup.sh && bash setup.sh`), `run.sh` **im Vordergrund** mit `timeout 175` (~35 s). **Schnellprüfung (2 s):** `quick.sh` (unten) übersetzt nur `terms.en.ts` + `lang.ts` nach `$HOME/vt2/q`, kopiert die Skripte und ruft `all.js`. Englische Funktionen ohne Typen schreiben – `EN: EnglishTerms` gibt die Parameter vor; **innere Hilfsfunktionen in einer EN-Funktion brauchen Typen** (sonst TS7006, z. B. `const n = (k: number, one: string, many: string)`). In terms.en.ts gibt es `qe(s)` für “…”-Anführung, `n1`, `en1`, `daysE`. Schlüssel mit Leerzeichen/Bindestrich/leer in Anführungszeichen. **Achtung beim Anhängen an eine Gruppe in terms.ts:** manche Gruppen enden mit `} as const;` statt `};` – nicht blind das nächste `\n};` suchen (V239: landete erst in COCKPIT_TEXT). **Feste Texte wandern nach `terms.ts` (Wortlaut unverändert), dann Englisch.** Vor dem Übersetzen eines `aria-label`/`title` prüfen, ob es gesucht wird – auch im **CSS**: `grep -rnE "\[(aria-label|title)[*^]?=" web/src`. **Achtung Schritt 5:** `Search.tsx` vergleicht `h.group === 'Begriffe'` (Datenwert der Hilfe) – beim Übersetzen der Hilfe-Gruppen auf eine Kennung umstellen.
>
> **Bei jeder neuen oder geänderten Funktion mitpflegen** (seit V234): Erklär-Katalog `explain.ts` + `EXPLAIN_TEXT.items` (DE **und** EN), feste Plätze statt Springen, Kopfleisten-Knöpfe Neumorph, „Projekt-Filter“ statt „Inside“.
>
> Sonst wie V238: Termin Fr 04.12. – bis dahin bleibt die deutsche App bei jedem Englisch-Schritt unverändert; F-116 (Doc V218) erst nach dem 04.12., F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage und Desktop-App nach dem 04.12.; F-253 Schritte 5–6 ab 07.12. Funktion vor Design; Enricos Daten nicht verändern (nur `?test=voll` bzw. `?test=slot`, nicht auf „Bericht“ klicken; Sprachwahl im Testmodus nur sessionStorage; `?lang=en|de` zum Prüfen). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**) und in `gpm.test.ts` Z. 761 die Zahl nachziehen, falls neue F-Punkte dazukamen; Handbuch mitführen; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. Accessibility mitdenken. Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen. Lange Texte in `device_bash` in Teilen schreiben.

**Tests V239:** **1268** grün (**91** `*.test.ts`), `npx tsc --noEmit -p .` sauber.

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

`quick.sh` (in `$HOME`):

```
cd $HOME/mnt/Projects/e-sources/web
rm -rf $HOME/vt2/q; npx tsc --outDir $HOME/vt2/q --module commonjs --target es2020 --esModuleInterop --skipLibCheck --moduleResolution node src/workspace/terms.en.ts src/workspace/lang.ts 2>&1 | head -20
cp $HOME/miss.js $HOME/all.js $HOME/show.js $HOME/vt2/q/
cd $HOME/vt2/q && node all.js
```

In `show.js` seit V239 `String(JSON.stringify(v))` statt `JSON.stringify(v)` (sonst Absturz bei `undefined`).

## Was in V239 geschah

1. **Docs geprüft:** Doc V218 weiter ohne Antwort (Spalte „Antwort Enrico“ leer, keine Kommentare), alle übrigen 27 Docs ohne neue Kommentare (neueste vom 29.11.).
2. **Kanban-Komponenten durchgesehen:** KanbanSheet, CardChecklists, CardCover, CardMirrors, CardFields, CardComments, CardButtons, KanbanMore, KanbanStats, KanbanTags, KanbanTimeline, KanbanViews, BoardTemplates, ProjectKanban. Feste Texte nach `terms.ts`: `KANBAN_TEXT.cardRole/cardRoleLifted`, `KVIEW_TEXT.openRow`, `TL_TEXT.openName`.
3. **NF-04 – alle übrigen 28 Gruppen englisch (1332 Texte):** Kanban-Rest KVIEW, TL, STATS, KANBAN_MORE, MATRIX, BOARD_TPL, BTN, REMIND, WATCH, FIELD, COMMENT; Cockpits NOTES_COCKPIT, TASKS, TASK_STAGE, RULES, RULE_SET, FEEDBACK, FEEDBACK_COCKPIT, FEEDBACK_CARD; Timer FOCUS_TIMER, TIMERS; WELCOME, SEND, JACKPOT, DEV, INSPECT, TRANSFER_PICK, WHEEL_ORDER. **155 Gruppen** in `lang.test.ts` › `done`, keine Lücke mehr in `terms.ts`.
4. **Weitere feste Texte nach `terms.ts`** (Wortlaut unverändert): Eisenhower-Felder `MATRIX_TEXT.quadName/quadHint` (vorher in `sheets.ts`, dort jetzt Verweis; englisch „do · schedule · delegate · set aside“), Werkzeug-Beschriftungen im Notizen-Cockpit (`NOTES_COCKPIT_TEXT.toolOf/dockOf/closePadOf/closeSheetOf/renameOf`), Schließen-Knöpfe in TaskStage, FeedbackQuick, TransferPick, Profile, SlotMachine (`closeEsc`/`closeLabel`), Datum im Erinnerungs-Chip (`REMIND_TEXT.dayDate`, englisch „Thu 27/11“), Kontraststufe im Untersuchen-Slot (`INSPECT_TEXT.gradeName`; die Kennung „zu gering“ aus `inspect.ts` bleibt, Test unverändert).
5. **Fund:** rund 40 Textlisten liegen außerhalb von `terms.ts` und werden nie überlagert (Liste in der Startanweisung und im Lastenheft „Gebaut V239“). Dazu ~60 feste Texte, vor allem in `App.tsx`.
6. APP_VERSION V239, Handbuch Kap. 11 + Änderungsverzeichnis, Lastenheft NF-04 und „Gebaut V239“, Live-Projekt V239 (226 F-Punkte, 178 fertig, 18 teilweise, 26 offen), `gpm.test.ts` unverändert. Kein Browser-Test (Regel: getestet wird, wenn alles steht).

## Offen

- **V240:** NF-04 Schritt 4b (Textlisten außerhalb `terms.ts`, feste Texte in App.tsx & Co.), dann Schritt 5 (Hilfe, Touren, Glossar).
- Erklär-Katalog Bereich für Bereich erweitern (Cockpit, Notizen-Inhalt, Kanban, Project-Desk-Ansichten, Zahnrad-Menü, New › Doc).
- Beobachtet in V235: Rad „New – Inhalt“ stand auf „Doc“, Enter öffnete die Seite „Task“ (nach Pfeiltasten) – prüfen.
- Später überlegen: Vorgänger-Spalte im Gantt auf Englisch als FS/SS/FF/SF anzeigen (`predText` in `gantt.ts` – Bericht bleibt deutsch, also nur in der Anzeige).
- Trail-Einträge von Regeln (`ruleBy` = „Regel W1 · …“) werden in der Sprache des Moments gespeichert – bewusst so gelassen (wie ein Autorname).
- F-258 später möglich: Vorlagen (Brief, Kostenliste), Ablage in iCloud.
- Nach dem 04.12.: F-116 (Doc V218), F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage, Desktop-App.
- Ab 07.12.: F-253 Schritte 5–6, PDF-Leser mit Enricos Dateien, F-252 VoiceOver, F-230, F-209 Rest, F-189 Touch; F-200 Brücken-Skript nach der Testphase; F-251; Prüfung beider Sprachen.

## Prüfliste für Enrico (zusätzlich zu V77–V238, ab 07.12.)

- Auf English (`?test=voll&lang=en`): Kanban-Ansichten Table/Calendar/Timeline/Key figures (Kalender „Wk 49“, Wochentage „Mon … Sun“), Karte aus Vorlage, Copy …, Archive, Custom fields (Fields (n)), Kommentare und Spur, Buttons (Taste B, Umschalt+B), Watch und Glocke „News“, Board-Vorlagen; Eisenhower-Matrix (Felder do/schedule/delegate/set aside, Bin, „Take from to-do list …“); Erinnerung setzen (Chip „Thu 3/12, 9:00“); Cockpit „Notes“ und „Tasks“, Task Desk mit Main Stage; Cockpit › Rules (alle Gruppen, Wenn … dann …); Feedback (Alt/⌥+F), Feedback-Cockpit und -Karte; Fokus-Timer, All timers (Alt/⌥+R), Countdown, Shared timer; Profil › Greeting; Slot machine (Alt/⌥+J); Developer mode mit Inspect (Kontrast „too low“); „To another device …“; ⋮ an einem Rad (Order and assignment).
- Auf Deutsch: alles genau wie vorher (Matrix „erledigen · planen · delegieren · ablegen“, Erinnerungs-Chip „Do 3.12., 9:00“, Kontrast „zu gering“).

## Commit-Text V239 (e-sources)

**Summary:** `V239: NF-04 alle Gruppen englisch – Kanban-Rest, Cockpits, Regeln, Feedback, Timer`

**Description:**
```
- NF-04: die übrigen 28 Gruppen englisch (1332 Texte) – Kanban-Ansichten, Kartenvorlagen, Archiv, eigene Felder, Kommentare, Knöpfe, Beobachten, Board-Vorlagen, Eisenhower-Matrix, Erinnerungen, Cockpits Notizen und Aufgaben, Task Stage, Regeln, Feedback (Meldung, Cockpit, Karte), Fokus-Timer und Timer, Begrüßung, Senden, Slotmaschine, Entwickler-Modus mit Untersuchen, Geräte-Auswahl, Rad-Menü – 155 Gruppen in terms.ts ohne Lücken
- Feste Texte nach terms.ts (deutscher Wortlaut unverändert): Rollen der Kanban-Karte, Tooltips in Tabelle und Zeitleiste, Eisenhower-Felder (vorher sheets.ts), Werkzeuge im Notizen-Cockpit, Schließen-Knöpfe (Task Stage, Feedback, Geräte-Auswahl, Profil, Slotmaschine), Datum im Erinnerungs-Chip, Anzeige der Kontraststufe
- Gefunden für V240: Textlisten außerhalb von terms.ts und feste Texte in App.tsx
- Docs geprüft (V218 ohne Antwort, keine neuen Kommentare)
- Tests: 1268 grün (91 Dateien), tsc sauber
- Handbuch Kap. 11, Lastenheft NF-04 und „Gebaut V239“, APP_VERSION V239, Live-Projekt V239, Übergabe V239

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q3FDa1E7DsFgjcFfnT
```
