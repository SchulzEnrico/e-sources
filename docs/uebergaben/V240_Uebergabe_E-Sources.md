# Übergabe V240 → V241 E-Sources

Stand: 01.12.2026 · Chat V240 · Nächster Chat: **V241 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V241 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **NF-04**, **„Gebaut V240“**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen:** zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86` – Werkzeug **`export`** mit `container {kind: project, id: <Slug>}`, `file: "7d863bfe-be86"`, `format: "markdown"`, Ergebnis kommt als base64; Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf **neue** Kommentare (Stand V240: neueste vom 29.11., alle verarbeitet). Kennungen wie in V234 (`grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* V226_* V231_* V234_* | sort -u` – 28 Docs, V235–V240 ohne neues Doc). Abfrage je Doc mit `query`: `container {kind: project, id: <UUID>}`, `object: "utterance"`, **ohne `payload`**; parallel in Blöcken zu 9–10.
>
> **Nicht nach einem neuen Wunsch fragen.** Enrico schreibt ihn selbst in die Startnachricht.
>
> **Erstes Paket V241: NF-04 Schritt 5 – Hilfe, Touren, Glossar** (Doc V231). Stand V240: **167 Gruppen** in `terms.ts` lückenlos (`all.js` → 0), Schritt 4b fertig. Offen in Schritt 5: `help.ts` (~184 feste Texte, darunter `QUESTION_TEXT` Z. ~378), `tour.ts` (~161, Touren-Schritte), `Help.tsx` (`GLOSS_TEXT` Z. 26 + 7 feste Texte), `Tour.tsx` (2, u. a. „Nicht mehr automatisch anzeigen“), `focus.ts` (`placeText`/`arrangeText`, 4). Muster wie V240: Texte wortgleich nach `terms.ts` (neue Gruppe je Bereich, z. B. `HELP_TEXT`, `TOUR_TEXT`), am alten Ort Verweis, dann Englisch in `terms.en.ts`, Gruppe in `lang.test.ts` › `done`. Bei großen Datenlisten (Hilfe-Einträge, Touren-Schritte) lohnt das Wörterbuch-Muster aus V240 (`formWords.en.ts` + `FORM_WORDS.tr`, Schlüssel = deutscher Wortlaut, Test „steht im Wörterbuch“) statt Hunderte Schlüssel zu verschieben. **Achtung:** `Search.tsx` vergleicht `h.group === 'Begriffe'` (Datenwert der Hilfe) – beim Übersetzen der Hilfe-Gruppen auf eine Kennung umstellen; Touren-Schlüssel `TOUR_KEY` sind Speicher-Kennungen (nicht übersetzen).
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17 – **nicht** per `sed … > setup.sh && bash setup.sh` ausführen (die Freigabe hat das in V240 abgelehnt), sondern die zwei Befehle direkt: `mkdir -p $HOME/vt2/node_modules/vitest && cp …/docs/uebergaben/vitest-ersatz.js $HOME/vt2/node_modules/vitest/index.js` und `run.sh` mit `cat > $HOME/vt2/run.sh <<'EOS' … EOS` anlegen. `run.sh` **im Vordergrund** mit `timeout 175` (~35 s); einzelne Datei: `TESTS=lang`. Schnellprüfung `quick.sh` und Skripte `miss.js`/`all.js`/`show.js`/`ins.py` wie unten. Englische Funktionen ohne Typen schreiben (`EN: EnglishTerms` gibt die Parameter vor); innere Hilfsfunktionen brauchen Typen. In terms.en.ts gibt es `qe(s)` (“…”), `n1`, `en1`, `daysE`. Manche Gruppen in terms.ts enden mit `} as const;`. Neue Gruppen in terms.ts **vor** der Zeile `// NF-04 (Doc V231): englische Wortliste über die deutsche legen` einfügen. Typen anderer Module darf terms.ts nicht importieren (Blatt-Modul) – Record-Typen ausschreiben. **Löschen im Projektordner ist gesperrt** (rm → „Operation not permitted“); Hilfsdateien außerhalb von `mnt/` anlegen (z. B. `$HOME`, `/tmp`). Die Restdatei `docs/Arbeitspakete/_v240_tmp.txt` (gitignore) kann Enrico löschen.
>
> **Bei jeder neuen oder geänderten Funktion mitpflegen** (seit V234): Erklär-Katalog `explain.ts` + `EXPLAIN_TEXT.items` (DE **und** EN), feste Plätze statt Springen, Kopfleisten-Knöpfe Neumorph, „Projekt-Filter“ statt „Inside“.
>
> Sonst wie V239: Termin Fr 04.12. – bis dahin bleibt die deutsche App bei jedem Englisch-Schritt unverändert; F-116 (Doc V218) erst nach dem 04.12., F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage und Desktop-App nach dem 04.12.; F-253 Schritte 5–6 ab 07.12. Funktion vor Design; Enricos Daten nicht verändern (nur `?test=voll` bzw. `?test=slot`, nicht auf „Bericht“ klicken; Sprachwahl im Testmodus nur sessionStorage; `?lang=en|de` zum Prüfen). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**) und in `gpm.test.ts` Z. 761 die Zahl nachziehen, falls neue F-Punkte dazukamen; Handbuch mitführen; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. Accessibility mitdenken. Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen. Lange Texte in `device_bash` in Teilen schreiben.

**Tests V240:** **1271** grün (**91** `*.test.ts`), `npx tsc --noEmit -p .` sauber.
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

## Was in V240 geschah

1. **Docs geprüft:** Doc V218 weiter ohne Antwort (Spalte „Antwort Enrico“ leer, keine Kommentare), alle übrigen 27 Docs ohne neue Kommentare (neueste vom 29.11.). Hinweis: Die erste Startnachricht war noch die für V239 – V239 war schon committet und gepusht; Enrico schickte dann die V240-Startnachricht.
2. **NF-04 Schritt 4b – Textlisten nach `terms.ts`** (Wortlaut unverändert, alter Ort verweist): `SOURCE_LINK_TEXT`, `MOBILE_TEXT`, `ARBZG_TEXT`, `STAMP_LABEL`, `PIC_TEXT`, `SHEET_NAME_TEXT` (colState, colSort, todoOrder, viewBase, scrumEvent), `ENTRY_KIND_TEXT`, `ABBREV_TEXT` (Titel/Leertext des Abkürzungsverzeichnisses bleiben als `ABBREV_REPORT` im Bericht deutsch), `FEEDBACK_LABEL_TEXT` (Oberflächen-Kopie von `FILE_LABELS`; `kindName(raw, k, names)` mit drittem Parameter). `hasDefaultName` erkennt deutsche und englische Sheet-Standardnamen (`VIEW_BASE_DE` in notes.ts).
3. **Feste Texte:** `APP_TEXT` (~80 aus App.tsx), `FIXED_TEXT` (SourceChips, RuleKit, Colors, Closed, SortOwn, Ruler, NotesCockpit, Search, Profile, UpdateNotice, Design, Inspector; closed.ts, cycle.ts, focusLoad.ts, picker.ts-Farbnamen, Fehler in docEdit.ts/transfer.ts). Suche ohne Umlaut (`title=`/`aria-label=`/`placeholder=` und Textknoten) ebenfalls durchgesehen.
4. **Formular-Beschriftungen** über Wörterbuch `web/src/workspace/formWords.en.ts` (`FORM_EN`, `trForm`): 548 Texte aus formKit (Felder, Hilfen, Auswahl, Formular- und Vorlagennamen), 37 Kapitel der ICB4-/Methoden-Vorlagen, 78 Gedankenstützen. `FORM_WORDS.tr` in terms.ts (deutsch = unverändert). `columnsOf(p, form, withHidden, de)` – **gpmReport ruft mit `de = true`**, Bericht bleibt deutsch. `Fk.shownField`/`Fk.shownName` für Steckbrief-Ergänzungen, Deckblatt, Formularkopf, Blättern, Kapitel-Rad, Vorlagen-Rad, Inhalt (contents.ts), Gedankenstützen. Eigene Felder/Vorlagen bleiben. Neue Tests in `lang.test.ts` (Wörterbuch vollständig, zusammengesetzte Texte, Bericht deutsch).
5. **Such-Lasche** (Enrico 16:56–17:06): Ende nur leicht rund – erst 2 px, dann 5 px, endgültig **3,5 px**; die allgemeine Knopf-Regel der Kopfleiste (999px) war stärker, daher in `:root .toolbar .search-tab button.search-tab__tag.search-tab__tag`; Naht (`::after`) `border-radius: inherit`.
6. APP_VERSION V240, Handbuch Kap. 11 + Änderungsverzeichnis, Lastenheft NF-04 und „Gebaut V240“, Live-Projekt V240 (226 F-Punkte, 178 fertig, 18 teilweise, 26 offen), `gpm.test.ts` unverändert. **167 Gruppen** lückenlos.

## Offen

- **V241:** NF-04 Schritt 5 (Hilfe, Touren, Glossar, `focus.ts`).
- Bleiben bewusst deutsch (Daten): Beispielprojekte (`sampleProject`, `sampleClosed`, `liveProjectData`), Beispiel-Entscheidungen in `decisions.ts` und deren Markdown-Export, Etiketten-/Akzentfarbnamen (`tags.ts`, `profile.ts`), Feiertage, Board-Vorlagen-Spalten, Gerätenamen (`dev.ts`, `transfer.ts` deviceName), Lesezeichen-Vorschläge, `BOOKMARK_NAME`, `problemSheet` (Feedback-Blatt, auch im Bericht), Titel von Maßnahmen/Änderungen (`risks.ts`), Gliederungs-Editor zeigt Vorlagennamen als Daten. Später prüfen, ob davon etwas in der Oberfläche übersetzt werden soll.
- Gantt-Vorgänger auf Englisch als FS/SS/FF/SF anzeigen (`predText` in `gantt.ts`, nur Anzeige).
- Erklär-Katalog Bereich für Bereich erweitern; Beobachtung V235 (Rad „New – Inhalt“ auf „Doc“, Enter öffnete „Task“) prüfen.
- Nach dem 04.12.: F-116 (Doc V218), F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage, Desktop-App. Ab 07.12.: F-253 Schritte 5–6, PDF-Leser, F-252 VoiceOver, F-230, F-209 Rest, F-189 Touch, F-200, F-251, Prüfung beider Sprachen.

## Prüfliste für Enrico (zusätzlich zu V77–V239, ab 07.12.)

- Such-Lasche: Ende mit leicht runden Ecken (3,5 px), Naht läuft mit.
- Auf English (`?test=voll&lang=en`): Portal ziehen (Hinweise „Insert at this position“, „swap with …“), Stack voll, Adjust-Leiste und Ansagen, Desks sammeln/verteilen, Zuletzt geschlossen, Lineal-Knöpfe, Quellen an einer Notiz (Chips, „+ Source“, Auswahl), Abkürzungs-Tooltips, Rückmeldung im Projekt (Feldnamen, Zustand, Schweregrad), Project Desk: Steckbrief-Felder, Auswahl (Vorgehensmodell „classic/agile/hybrid“), Formularköpfe, Kapitel-Rad, Vorlagen-Rad, Inhalt, Gedankenstützen an ICB4-Blättern; Kanban-Spaltenzustand und Sortierung; Farbnamen der Pipette.
- Auf Deutsch: alles wie vorher; **Bericht** (Drucken/PDF) mit deutschen Feldnamen, auch wenn die Oberfläche englisch ist.

## Commit-Text V240 (e-sources)

**Summary:** `V240: NF-04 Textlisten, feste Texte und Formular-Beschriftungen englisch, Such-Lasche leicht rund`

**Description:**
```
- NF-04 Schritt 4b fertig: Textlisten außerhalb von terms.ts verschoben (Quellen an Notizen, Smartphone-Hinweis, Arbeitszeitgesetz, Stechuhr, Bild-Erklärungen, Sheet-Namen, Registerarten, Abkürzungen, Rückmeldungen) – deutscher Wortlaut unverändert
- Feste Texte englisch: rund 80 Meldungen und Tooltips aus App.tsx (APP_TEXT) und Texte aus Komponenten und Modulen (FIXED_TEXT: Quellen, Regel-Baukasten, Lineal, Zuletzt geschlossen, Farbnamen, Datei-Fehler)
- Formular-Beschriftungen englisch über Wörterbuch formWords.en.ts: 548 Felder, Hilfen, Auswahlwerte, Formular- und Vorlagennamen, ICB4-/Methoden-Kapitel und 78 Gedankenstützen; ICB4-Bericht bleibt deutsch (columnsOf mit de = true)
- Bericht bleibt deutsch: Abkürzungsverzeichnis-Titel, Feedback-Beschriftungen der Datei; deutsche Sheet-Standardnamen werden auch auf Englisch erkannt
- Such-Lasche: Ende nur leicht rund (3,5 px), Naht läuft mit
- 167 Gruppen ohne Lücken; neue Tests für das Formular-Wörterbuch
- Docs geprüft (V218 ohne Antwort, keine neuen Kommentare)
- Tests: 1271 grün (91 Dateien), tsc sauber
- Handbuch Kap. 11, Lastenheft NF-04 und „Gebaut V240“, APP_VERSION V240, Live-Projekt V240, Übergabe V240

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q3ywL1GfSYQiEAGVuh
```
