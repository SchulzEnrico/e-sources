# Übergabe V242 → V243 E-Sources

Stand: 01.12.2026 · Chat V242 · Nächster Chat: **V243 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V243 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **NF-04**, **„Gebaut V242“**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen:** zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86` – Werkzeug **`export`** mit `container {kind: project, id: <Slug>}`, `file: "7d863bfe-be86"`, `format: "markdown"`, Ergebnis kommt als base64; Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf **neue** Kommentare (Stand V242: neueste vom 29.11., alle verarbeitet). Kennungen wie in V234 (`grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* V226_* V231_* V234_* | sort -u` – 28 Docs, V235–V242 ohne neues Doc). Abfrage je Doc mit `query`: `container {kind: project, id: <UUID>}`, `object: "utterance"`, **ohne `payload`**; parallel in Blöcken zu 9–10. Mit Kommentaren (alle ≤ 29.11.): `5d67b27a…`, `620b17ef…`, `a4089131…`, `c756d08a…`, `fc656d33…` – nur auf Einträge nach dem 29.11. achten.
>
> **Nicht nach einem neuen Wunsch fragen.** Enrico schreibt ihn selbst in die Startnachricht.
>
> **Stand NF-04:** Rest vor dem Termin ist in V242 fertig – **181 Gruppen** in `terms.ts` lückenlos (neu `COLOR_NAME_TEXT`, `BOARD_START_TEXT`, `SORT_KNOWN_TEXT`, `REST_TEXT`), Gantt-Vorgänger FS/SS/FF/SF, Liste „bleibt deutsch“ entschieden, Rundgang durch Komponenten und Module erledigt (Suchskript `de_scan.py` unten). **Vorschlag erstes Paket V243:** (1) Begrüßungs-Katalog `welcome.ts` englisch – Beschreibungen `where`/`from`/`fits` und `hoursText` („bis 11 Uhr“, „11–14 Uhr“) über eine Gruppe in terms.ts; die Grüße selbst sind Inhalt (regionale deutsche Grüße bleiben, die Zitate haben schon `orig`/`name`); (2) einmal im Browser `?test=voll&lang=en` durchklicken (Profil, Rad „New“ › Kanban-Board → Spalten „Open · In progress · Done“, Board-Vorlagen, Library › Sortierhilfe „Eigene Vorschläge“, Design › Akzentfarbe mit schwachem Kontrast, Slot als Datei laden mit falscher Datei, Gantt mit SS-Vorgänger) und auf `&lang=de` gegenprüfen; (3) Erklär-Katalog Bereich für Bereich erweitern.
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17 – **nicht** per `sed … > setup.sh && bash setup.sh` ausführen, sondern die zwei Befehle direkt: `mkdir -p $HOME/vt2/node_modules/vitest && cp …/docs/uebergaben/vitest-ersatz.js $HOME/vt2/node_modules/vitest/index.js` und `run.sh` mit `cat > $HOME/vt2/run.sh <<'EOS' … EOS` anlegen. `run.sh` **im Vordergrund** mit `timeout 175` (~35 s); einzelne Datei: `TESTS=lang`. Schnellprüfung `quick.sh` und Skripte `miss.js`/`all.js`/`show.js`/`ins.py` wie unten. Englische Funktionen ohne Typen schreiben (`EN: EnglishTerms` gibt die Parameter vor); innere Hilfsfunktionen brauchen Typen. In terms.en.ts gibt es `qe(s)` (“…”), `n1`, `en1`, `daysE`. Neue Gruppen in terms.ts **vor** der Zeile `// NF-04 (Doc V231): englische Wortliste über die deutsche legen` einfügen. Typen anderer Module darf terms.ts nicht importieren (Blatt-Modul) – Record-Typen ausschreiben. **Löschen im Projektordner ist gesperrt** (rm → „Operation not permitted“); Hilfsdateien außerhalb von `mnt/` anlegen. Die Restdatei `docs/Arbeitspakete/_v240_tmp.txt` (gitignore) kann Enrico löschen.
>
> **Neue Hilfe-Einträge und Tour-Schritte** (seit V241): jeder neue Eintrag in `help.ts` braucht einen Eintrag in `HELP_EN` (`helpWords.en.ts`, Schlüssel = Id; Text aus terms.ts → nur `more`), jeder neue Tour-Schritt mit deutschem Wortlaut einen in `TOUR_EN` (`tourWords.en.ts`, Schlüssel „tour.schritt“); Zusätze an Texten aus terms.ts in `TOUR_TEXT.more`. Neuer Begriff im Glossar mit Beispiel/Bild: englischen Schlüssel in `GLOSS_KEY_EN` ergänzen. `lang.test.ts` meldet Lücken.
>
> **Bei jeder neuen oder geänderten Funktion mitpflegen** (seit V234): Erklär-Katalog `explain.ts` + `EXPLAIN_TEXT.items` (DE **und** EN), feste Plätze statt Springen, Kopfleisten-Knöpfe Neumorph, „Projekt-Filter“ statt „Inside“.
>
> Sonst wie V240: Termin Fr 04.12. – bis dahin bleibt die deutsche App bei jedem Englisch-Schritt unverändert; F-116 (Doc V218) erst nach dem 04.12., F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage und Desktop-App nach dem 04.12.; F-253 Schritte 5–6 ab 07.12. Funktion vor Design; Enricos Daten nicht verändern (nur `?test=voll` bzw. `?test=slot`, nicht auf „Bericht“ klicken; Sprachwahl im Testmodus nur sessionStorage; `?lang=en|de` zum Prüfen). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**) und in `gpm.test.ts` Z. 761 die Zahl nachziehen, falls neue F-Punkte dazukamen; Handbuch mitführen; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. Accessibility mitdenken. Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen. Lange Texte in `device_bash` in Teilen schreiben.

**Tests V242:** **1283** grün (**91** `*.test.ts`), `npx tsc --noEmit -p .` sauber.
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

Englisch-Prüfung einer Datei ohne Browser (V241): kompilieren wie `quick.sh`, dann vor dem `require` `globalThis.window={location:{search:'?lang=en',href:'http://x/?lang=en'}};` setzen – so lassen sich z. B. `HELP`, `TOURS`, `glossary()` auf Englisch ausgeben und auf Umlaute prüfen.


Suchskript für feste deutsche Texte (V242, `$HOME/de_scan.py`, nach jedem Chat neu anlegen – Inhalt siehe Ende dieser Datei): `cd web/src && python3 $HOME/de_scan.py "components/*.tsx" App.tsx` bzw. mit den Modulen in `workspace/` (ohne terms*, *Words.en, help.ts, tour.ts, Beispieldaten). Meldet Zeichenketten und JSX-Text mit typisch deutschen Wörtern; Kennungen (z. B. Hilfe-Gruppen „Ansicht“, „Anlegen“, `__neu__`) bleiben.

## Was in V242 geschah

1. **Docs geprüft:** Doc V218 weiter ohne Antwort (Spalte „Antwort Enrico“ leer, keine Kommentare), alle übrigen 27 Docs ohne neue Kommentare (neueste vom 29.11.).
2. **Gantt-Vorgänger:** `predText`/`predsText` in `gantt.ts` zeigen auf English FS/SS/FF/SF (`REL_SHORT_EN`, Parameter `en` = `isEnglish()`), „3“ ohne Abstand bleibt kurz. Gilt für Gantt, PSP-Feld „Vorgänger“ und Netzplan-Blatt. Die Eingabe verstand beide Schreibweisen schon. Erklärung `PSP_TEXT.predecessors` englisch mit „3SS/3FF/3SF“.
3. **Liste „bleibt bewusst deutsch“ entschieden:** Englisch werden Anzeigenamen und Namen für neu Angelegtes, Daten nie: Tag-Farben und Kennfarben (`COLOR_NAME_TEXT`, gespeichert sind nur Id/Index), Spalten neuer Kanban-Boards und mitgelieferte Board-Vorlagen (`BOARD_START_TEXT`; `BOARD_TPL_TEXT` gab es schon für den Dialog), eingebaute Kategorie-Vorschläge (`SORT_KNOWN_TEXT` + `knownLabel` in `sortHelp.ts` – Schlüssel in `sortRename`/Regeln bleiben deutsch; „Umbenennen“ auf den englischen Namen gilt als zurück), Lesezeichen `BOOKMARK_NAME` → `SEND_TEXT.bookmarkName` („Open in“).
4. **Rundgang:** feste Texte aus Komponenten nach `FIXED_TEXT` (Profil-Dialog, „Nichts geschlossen“, „Kein anderer Desk“, Projekt-Rad, Layout-Muster MUSS/SOLL, „gerechnet aus Start und Ende“, Ansichten-Namen `viewNames`, „Neuer Slot … angelegt“, „Alle n Slots gleich verteilt“, Fenster blockiert, Reiter-Tooltips mit Strg→Ctrl, Backlog-Reihenfolge, Tastenkürzel im Notiz-Editor und Zeichenblock, Regel-Baukasten „aus“/„Uhr“/„oben oder unten“/„Wert“, Notiz-Region, Sterne „n von 5“, „Ohne Titel“, „– angelegt“, „Im Portal ablegen“, „Stack voll“). Neue Gruppe `REST_TEXT` für Module: Fehler beim Laden von Slot- und Sicherungsdateien, Portal-Ansage (`cycle.ts`), `agoText` („5 min ago“, Datum nach `uiLocale`), „All portals“, Kontrastwarnung (`look.ts`, Design-Namen über `DESIGN_NAME`, englisch Punkt statt Komma), Erfahrungswert, „ohne Phase“/„Gesamt“, „Freier Tag“, „diese Seite“, „und“ in Regelsätzen, Regel „Fälliges wird dringend“, Bildformat und Blattnamen-Prüfung (`docEdit.ts`), Namen für Neues (Notiz, Ansicht, Projekt, Spalte n, Vorlage, eingelesene Vorlage, Aufgabe, Priorisierungs-Sheet, Gruppe). Datum/Zahl in 10 Komponenten und im Import-Ordnernamen über `uiLocale()` statt fest `'de-DE'`.
5. **Beobachtung V235 behoben:** `ModeWheel` nahm bei Enter und Klick (mit `onPress`, z. B. Rad „New“) die noch nachlaufende Stellung `at` statt des Ziels der Drehung – jetzt `aim.current ?? at` wie `data-at` (V167).
6. APP_VERSION V242, Handbuch Kap. 11 + Änderungsverzeichnis, Lastenheft NF-04 und „Gebaut V242“, Live-Projekt V242 (226 F-Punkte, 178 fertig, 18 teilweise, 26 offen), `gpm.test.ts` unverändert. Neue Tests in `lang.test.ts` (neue Gruppen lückenlos, Kennungen gleich, Kontrast/Portal-Ansage) und `workspace.test.ts` (FS/SS/FF/SF).

## Offen

- **V243:** Begrüßungs-Katalog `welcome.ts` englisch, Browser-Rundgang beider Sprachen (siehe Startanweisung), Erklär-Katalog erweitern.
- Bleiben bewusst deutsch (Daten/Berichte): Beispielprojekte (`sampleProject`, `sampleClosed`, `liveProjectData`), Beispiel-Entscheidungen in `decisions.ts` und deren Markdown-Export, Feiertage (`calendar.ts`), Gerätenamen (`dev.ts`, `transfer.ts` deviceName), `problemSheet` und Feedback-Markdown (`feedback.ts`), Titel von Maßnahmen/Änderungen (`risks.ts`), Gliederungs-Editor zeigt Vorlagennamen als Daten, ICB4-Blätter und Bericht (`formKit`, `gpmReport`, `gpmFigures`, `contents`, `wpSheet`), Exporte (Trello-Standardlisten, CSV/MS-Project-Spalten, Lesezeichen-Datei, Vorlagen-Dateiname), Prüfdaten (`probe.ts`), Zeitstempel-Name „Notiz“ bei Zeichnungen ohne Datum. Excel-Formeln heißen deutsch (die englische Hilfe nennt die englischen Namen dazu). Vorhandene Spalten/Boards/Gruppen behalten ihre Namen.
- Nach dem 04.12.: F-116 (Doc V218), F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage, Desktop-App. Ab 07.12.: F-253 Schritte 5–6, PDF-Leser, F-252 VoiceOver, F-230, F-209 Rest, F-189 Touch, F-200, F-251, Prüfung beider Sprachen.

## Prüfliste für Enrico (zusätzlich zu V77–V241, ab 07.12.)

- Auf English (`?test=voll&lang=en`): Gantt/PSP – Vorgänger „5SS“, „7FF-2“, „10FS+1“ (Eingabe „5AA“ geht weiter); Kanban-Tag-Farbe wählen → „Green dark“; Profil (Avatar) – Titel „Profile“, „Identification colour“; Rad „New“ › Kanban-Board → Spalten „Open · In progress · Done“, „Template …“ → „Simple / With review / Sales / Applications“; Library › Sortierhilfe › eingebaute Vorschläge „Music, News, AI tools …“; Lesezeichen-Knopf „Open in“; Design › dunkle Akzentfarbe → „Weak contrast (3.2 : 1) …“; Slot laden mit falscher Datei → englische Meldung; Portale durchschalten → „Portal 2 of 4: …“; „Recently closed“ → „5 min ago“; Dokumentliste/Abgleich/Glocke mit Datum im englischen Format.
- Auf Deutsch: alles wie vorher (Spalten „Offen · In Arbeit · Erledigt“, Vorgänger „5AA“, „Schwacher Kontrast (3,2 : 1) – … im Windows-2000-Design …“).
- Beide Sprachen: Rad „New – Inhalt“ mit Pfeil auf „Doc“ drehen und **sofort** Enter – es öffnet „Doc“ (vorher konnte die vorige Stellung kommen).

## Commit-Text V242 (e-sources)

**Summary:** `V242: NF-04 Rest – Gantt FS/SS/FF/SF, Farbnamen, Board-Vorlagen, Kategorie-Vorschläge, letzte feste Texte; Rad-Enter`

**Description:**
```
- Gantt/PSP/Netzplan: Vorgänger auf English als FS/SS/FF/SF (nur Anzeige, Eingabe versteht beide)
- Liste „bleibt deutsch“ entschieden: Tag- und Kennfarben, Spalten neuer Boards und mitgelieferte Board-Vorlagen, eingebaute Kategorie-Vorschläge und Lesezeichen „Open in“ in der Sprache der Oberfläche – vorhandene Daten unverändert
- Rundgang: letzte feste Texte aus Komponenten nach FIXED_TEXT, neue Gruppe REST_TEXT für Meldungen, Ansagen und Namen für Neues in den Modulen
- Datum und Zahlen in Dokumentlisten, Abgleich, Glocke, Feedback, Sprint-Grafiken u. a. über uiLocale statt fest de-DE
- Behoben (Beobachtung V235): Rad mit Auslösen (z. B. „New“) nimmt bei Enter/Klick das Ziel der Drehung statt der nachlaufenden Stellung
- 181 Gruppen ohne Lücken; neue Tests in lang.test.ts und workspace.test.ts
- Docs geprüft (V218 ohne Antwort, keine neuen Kommentare)
- Tests: 1283 grün (91 Dateien), tsc sauber
- Handbuch Kap. 11, Lastenheft NF-04 und „Gebaut V242“, APP_VERSION V242, Live-Projekt V242, Übergabe V242

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q6cd1EhGp8DVvpbcip
```

## Anhang: de_scan.py

```
import re, sys, glob, os
W=set("""und oder nicht mit ohne der die das den dem des ein eine einen einem einer ist sind wird werden wurde auf von zum zur für fur bei aus nach vor über unter neben hier jetzt alle alles keine kein neue neuer neues neu eigenes eigene anderen andere Pfeile Pfeil Umschalt Strg Wert oben unten links rechts Seite Zeile Spalte Reiter Fenster Datei Ordner Tage Tag Woche Monat Jahr Uhr bitte angelegt gelöscht gespeichert verworfen geöffnet geschlossen verschoben Rückgängig Zurück Weiter Abbrechen Schließen Speichern Löschen Öffnen Anlegen Umbenennen Kopieren Einfügen Ansicht Solo nebeneinander allein gleich verteilt blockiert Portale Spalten wechseln verschiebt ziehen ablegen hoch runter Reihenfolge Fertig Leer leer Nichts nichts Titel Inhalt Notiz Notizen Aufgabe Aufgaben Vorlage Gruppe Raster zeigen Zeige zeigt""".split())
roots=sys.argv[1:]
files=[]
for r in roots: files+=glob.glob(r)
for f in files:
    src=open(f).read()
    # Kommentare entfernen (grob), Zeilennummern behalten
    lines=src.split('\n')
    inblock=False
    for i,l in enumerate(lines,1):
        s=l
        if inblock:
            if '*/' in s: s=s.split('*/',1)[1]; inblock=False
            else: continue
        s=re.sub(r'/\*.*?\*/','',s)
        if '/*' in s: s=s.split('/*')[0]; inblock=True
        s=re.sub(r'(^|\s)//.*$','',s)
        s=re.sub(r'\{/\*.*?\*/\}','',s)
        if re.match(r'\s*import ',s): continue
        for m in re.finditer(r"'([^'\\]*)'|`([^`]*)`|\"([^\"\\]*)\"|>([^<>{}]+)<",s):
            t=next(g for g in m.groups() if g is not None)
            if 'className' in s[max(0,m.start()-12):m.start()]: continue
            t2=re.sub(r'\$\{[^}]*\}',' ',t)
            words=re.findall(r"[A-Za-zÄÖÜäöüß]+",t2)
            hit=[w for w in words if w in W]
            if hit and len(words)>=1:
                print(f"{os.path.basename(f)}:{i}: {t[:160]}   [{','.join(hit[:3])}]")
```
