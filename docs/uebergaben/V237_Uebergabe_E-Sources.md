# Übergabe V237 → V238 E-Sources

Stand: 01.12.2026 · Chat V237 · Nächster Chat: **V238 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V238 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **NF-04**, **„Gebaut V237“**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen:** zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86`, `export` markdown, Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf **neue** Kommentare (Stand V237: neueste vom 29.11., alle verarbeitet). Kennungen wie in V234 (`grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* V226_* V231_* V234_* | sort -u` – 28 Docs, V235–V237 ohne neues Doc). Abfrage je Doc `container {kind: project, id: <UUID>}`, `object: "utterance"`, **ohne `payload`**; parallel in Blöcken zu 9–10.
>
> **Nicht nach einem neuen Wunsch fragen.** Enrico schreibt ihn selbst in die Startnachricht.
>
> **Erstes Paket V238: NF-04 Schritt 4 – Project Desk** (Doc V231). Stand V237: **91 Gruppen** in `lang.test.ts` › `done`, offen **3715 Texte in 64 Gruppen**. Project Desk (Lücken): PROJECTS 166, PSP 89, GANTT 87, NET 33, RES 16, PROJECT_FIELD 17, PROJECT_KANBAN 10, FORMS 252, STEER 151, SCRUM 160, OUTLINE 89, LAYOUT 106, PAPER 75, DOC_SHEET 87, COVER_SHEET 17, CONTENTS 14, TERM_EXAMPLE 141, TIME 87, EXCHANGE 48, RESYNC 49, DECISION 155, PROJECT_FEEDBACK 84, WORKPAD 15, PERSON 43, PERSONS 77, FOCUS 60, MEDIA 28, EMPTY_PICK 24, SOURCE_MAP 9. Vorschlag: zuerst die sichtbaren Rahmen (PROJECTS, PSP, GANTT, NET, RES, PERSONS, WORKPAD, EMPTY_PICK), dann FORMS/STEER/SCRUM/DECISION, Zahlen in Formularen (`formKit.ts`, `cardFields.ts`, `decisions.ts` – `toLocaleString('de-DE')` → `uiLocale()`; **nicht** in `gpmReport.ts`/`gpmFigures.ts`/`sampleClosed.ts`, der ICB4-Bericht bleibt deutsch). Danach die übrigen Notizen-Gruppen (Kanban: KANBAN 63, CHECK 19, COVER 28, FIELD 58, VOTE 16, COL_LOOK 19, MIRROR 25, FILTER 24, COMMENT 41, KVIEW 43, TL 38, STATS 31, KANBAN_MORE 58, MATRIX 48, BOARD_TPL 51, BTN 39, REMIND 38, WATCH 32; Cockpits: NOTES_COCKPIT 55, TASKS 38, TASK_STAGE 27, RULES 74, RULE_SET 98, FEEDBACK 52, FEEDBACK_COCKPIT 40, FEEDBACK_CARD 99; Timer: FOCUS_TIMER 41, TIMERS 55; sonst WELCOME 35, SEND 32, JACKPOT 31, DEV 41, INSPECT 66, TRANSFER_PICK 39, WHEEL_ORDER 32) und Schritt 5 (Hilfe, Touren, Glossar, `placeText`/`arrangeText` in `focus.ts`).
>
> **Werkzeuge (VM):** `$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17 (`cd $HOME && sed -n 11,17p mnt/Projects/e-sources/docs/uebergaben/V157_Uebergabe_E-Sources.md > setup.sh && bash setup.sh`), `run.sh` **im Vordergrund** mit `timeout 175` (im Hintergrund wird er abgebrochen), dauert ~2 min. Skripte unten in `$HOME` anlegen und **nach jedem `run.sh` neu nach `vt2/out` kopieren** (`run.sh` löscht `out`). `all.js` zählt alle Lücken, `show.js <GRUPPE …>` zeigt fehlende Schlüssel mit deutschem Wortlaut, `ins.py terms.en.ts <datei>` fügt Blöcke `@@ GRUPPE` in vorhandene EN-Gruppen ein bzw. legt neue vor `  /** V236 (NF-04): Main Stage. */` an. **Feste Texte wandern nach `terms.ts` (Wortlaut unverändert), dann Englisch; fertige Gruppen in `lang.test.ts` unter `done`.** Vor dem Übersetzen eines `aria-label`/`title` prüfen, ob es gesucht wird – auch im **CSS**: `grep -rnE "\[(aria-label|title)[*^]?=" web/src` (Stand V237 nur noch `ProjectForms.tsx` mit `OVERFLOW_TEXT.viewHead`, sprachfest). **Achtung Schritt 5:** `Search.tsx` vergleicht `h.group === 'Begriffe'` (Datenwert der Hilfe) – beim Übersetzen der Hilfe-Gruppen auf eine Kennung umstellen.
>
> **Bei jeder neuen oder geänderten Funktion mitpflegen** (seit V234): Erklär-Katalog `explain.ts` + `EXPLAIN_TEXT.items` (DE **und** EN), feste Plätze statt Springen, Kopfleisten-Knöpfe Neumorph, „Projekt-Filter“ statt „Inside“.
>
> Sonst wie V236: Termin Fr 04.12. – bis dahin bleibt die deutsche App bei jedem Englisch-Schritt unverändert; F-116 (Doc V218) erst nach dem 04.12., F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage und Desktop-App nach dem 04.12.; F-253 Schritte 5–6 ab 07.12. Funktion vor Design; Enricos Daten nicht verändern (nur `?test=voll` bzw. `?test=slot`, nicht auf „Bericht“ klicken; Sprachwahl im Testmodus nur sessionStorage; `?lang=en|de` zum Prüfen). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**) und in `gpm.test.ts` Z. 761 die Zahl nachziehen, falls neue F-Punkte dazukamen; Handbuch mitführen; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. Accessibility mitdenken. Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen. Lange Texte in `device_bash` in Teilen schreiben.

**Tests V237:** **1268** grün (**91** `*.test.ts`), `npx tsc --noEmit -p .` sauber.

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

## Was in V237 geschah

1. **Docs geprüft:** Doc V218 weiter ohne Antwort (Spalte „Antwort Enrico“ leer), alle übrigen 27 Docs ohne neue Kommentare (neueste vom 29.11.).
2. **Selektoren sprachunabhängig:** `App.tsx` suchte `button[aria-label^="Neuen Slot anlegen"]` – traf ohnehin nichts (der Knopf hat nur `title`); jetzt Klasse `tb-newslot`. **Neu entdeckt:** `App.css` hing die Neumorph-Form an deutsche `aria-label`s (`'Einstellungen'`, `^='Desk wechseln'`, `^='Vollbild'`) – auf Englisch wären Zahnrad, Desk wechseln und Vollbild im Pad aus der Reihe gefallen. Jetzt `.tb-gear`, `.tb-switchdesk` (neue Klasse am Menü), `button.pad__full`.
3. **Cockpit-Radar englisch:** neue Gruppe `RADAR_TEXT` mit allen festen Texten aus `Overview.tsx` (Kopf, Tour, Schließen, Karte je Desk, Slot-Liste mit Werkzeugen, Verschieben-Liste, Ansagen, Hilfe-Absatz) und den Holen-Ansagen aus App.tsx; `DESK_NAME_TEXT` (windows.ts, leere Desk-Ansicht).
4. **Suche englisch:** `SEARCH_ROW_TEXT` (Search.tsx), dazu SEARCH, PROJECT_SEARCH, WEB, DESK_GONE.
5. **DOC, KIT, TERMS englisch** (Schritt 3 fertig): Dokumente, Regel-Baukasten mit englischen Satzbausteinen (`qe`, `daysE`, `plusE`, `WDAYS_EN` oben in terms.en.ts), Spur-Kennung „Rule …“/„Button …“ über `KIT_TEXT.ruleWord/buttonWord`; alle Tooltip-Begriffe. Kleine Reste: GLOSS_TIP, RULER, F6, TRANSFER, SLOT_FILE, NOTES_TREE, DESK_MODE, VIEW, PHONE_PAD, SOLO_PICK, MORE, SAMPLE, LAYOUT_UNDO, TRELLO_EXTRAS.
6. **Datum in der Sprache (Schritt 5 vorgezogen):** Uhr und Kalender, Erinnerungen, Regel-Termine, Kanban-Kalender und -Zeitleiste, Stundenzettel, Datei-Stand nutzen `uiLocale()`.
7. APP_VERSION V237, Handbuch Kap. 11 + Änderungsverzeichnis, Lastenheft NF-04 und „Gebaut V237“, Live-Projekt V237 (226 F-Punkte, 178 fertig, 18 teilweise, 26 offen), `gpm.test.ts` unverändert. Kein Browser-Test (Regel: getestet wird, wenn alles steht).

## Offen

- **V238:** NF-04 Schritt 4 (Project Desk), dann übrige Gruppen und Schritt 5 (Liste oben).
- Erklär-Katalog Bereich für Bereich erweitern (Cockpit, Notizen-Inhalt, Kanban, Project-Desk-Ansichten, Zahnrad-Menü, New › Doc).
- Beobachtet in V235: Rad „New – Inhalt“ stand auf „Doc“, Enter öffnete die Seite „Task“ (nach Pfeiltasten) – prüfen.
- F-258 später möglich: Vorlagen (Brief, Kostenliste), Ablage in iCloud.
- Nach dem 04.12.: F-116 (Doc V218), F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage, Desktop-App.
- Ab 07.12.: F-253 Schritte 5–6, PDF-Leser mit Enricos Dateien, F-252 VoiceOver, F-230, F-209 Rest, F-189 Touch; F-200 Brücken-Skript nach der Testphase; F-251; Prüfung beider Sprachen.

## Prüfliste für Enrico (zusätzlich zu V77–V236, ab 07.12.)

- Auf English (`?test=voll&lang=en`): Cockpit „Portals“ ganz englisch (Kopf, „This desk · …“, „Bring all here“, Slot-Liste mit Werkzeugen, „Move … to …“, Ansagen beim Holen/Schließen); Suche (Platzhalter „Search …“, Treffer „Library → active portal“, „Cannot be embedded – opens outside (Launcher)“, Funktionen mit „↵ run · ⇧↵ help“); ein Word- und ein Excel-Dokument öffnen und bearbeiten (Knöpfe, Räder, Meldungen); Kanban › Automatisierung (Regel-Sätze „When a card enters the column …“); Tooltips der Kopfleiste; Uhr: Wochentag und Datum englisch („Tuesday 1 December“), Kalender englisch.
- Auf English: Zahnrad-Knopf, Desk wechseln und Vollbild im Pad behalten ihre runde Neumorph-Form.
- Auf Deutsch: alles genau wie vorher (Cockpit, Suche, Dokumente, Regeln, Uhr „Dienstag, 1. Dezember“).

## Commit-Text V237 (e-sources)

**Summary:** `V237: NF-04 Cockpit-Radar, Suche, Dokumente, Regel-Baukasten und Begriffe englisch`

**Description:**
```
- NF-04 Schritt 3 fertig: Cockpit-Radar (RADAR_TEXT aus Overview.tsx), Desk-Namen (DESK_NAME_TEXT aus windows.ts/App.tsx) und Suche (SEARCH_ROW_TEXT aus Search.tsx) – feste Texte nach terms.ts, deutscher Wortlaut unverändert
- Englisch: Cockpit, Suche, Projekt-Treffer, Dokumente (DOC), Regel-Baukasten (KIT) mit englischen Regel-Sätzen, alle Tooltip-Begriffe (TERMS), Slot als Datei, Note-Desk-Ansagen, Beispielprojekt u. a. – 91 Gruppen ohne Lücken
- Selektoren sprachunabhängig: Fokus nach neuem Slot (.tb-newslot); CSS der Kopfleisten-Knöpfe hing an deutschen aria-labels – jetzt .tb-gear, .tb-switchdesk, .pad__full
- Spur-Kennung „Regel …“/„Knopf …“ über KIT_TEXT, Meldung nach Regel-Lauf erkennt beide Sprachen
- Datum an Uhr, Kalender, Erinnerungen, Stundenzettel und Kanban-Zeitleiste in der gewählten Sprache (uiLocale)
- Docs geprüft (V218 ohne Antwort, keine neuen Kommentare)
- Tests: 1268 grün (91 Dateien), tsc sauber
- Handbuch Kap. 11, Lastenheft NF-04 und „Gebaut V237“, APP_VERSION V237, Live-Projekt V237, Übergabe V237

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4yq9s5J6kdUGyihji
```
