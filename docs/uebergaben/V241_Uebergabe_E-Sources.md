# Übergabe V241 → V242 E-Sources

Stand: 01.12.2026 · Chat V241 · Nächster Chat: **V242 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V242 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **NF-04**, **„Gebaut V241“**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen:** zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86` – Werkzeug **`export`** mit `container {kind: project, id: <Slug>}`, `file: "7d863bfe-be86"`, `format: "markdown"`, Ergebnis kommt als base64; Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf **neue** Kommentare (Stand V241: neueste vom 29.11., alle verarbeitet). Kennungen wie in V234 (`grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* V226_* V231_* V234_* | sort -u` – 28 Docs, V235–V241 ohne neues Doc). Abfrage je Doc mit `query`: `container {kind: project, id: <UUID>}`, `object: "utterance"`, **ohne `payload`**; parallel in Blöcken zu 9–10.
>
> **Nicht nach einem neuen Wunsch fragen.** Enrico schreibt ihn selbst in die Startnachricht.
>
> **Stand NF-04:** Schritt 5 (Hilfe, Glossar, Touren, Lage-Ansagen) ist in V241 fertig – **177 Gruppen** in `terms.ts` lückenlos, Hilfe und Touren über Wörterbücher (`helpWords.en.ts`, `tourWords.en.ts`). **Vorschlag erstes Paket V242:** Rest von NF-04 vor dem Termin Fr 04.12. – (1) Gantt-Vorgänger auf English als FS/SS/FF/SF anzeigen (`predText` in `gantt.ts`, nur Anzeige); (2) die Liste „bleibt bewusst deutsch“ (unten) durchgehen und entscheiden, was in der Oberfläche englisch werden soll (Etiketten-/Akzentfarbnamen, Board-Vorlagen-Spalten, Lesezeichen-Vorschläge) – Daten selbst nie übersetzen; (3) Rundgang auf `?test=voll&lang=en` per Englisch-Prüfung im Node (siehe Werkzeuge) nach restlichen deutschen Texten in Komponenten (Suche nach `title=`/`aria-label=`/Textknoten mit Umlaut wie in V240). Danach Beobachtung V235 (Rad „New – Inhalt“ auf „Doc“, Enter öffnete „Task“) prüfen.
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17 – **nicht** per `sed … > setup.sh && bash setup.sh` ausführen, sondern die zwei Befehle direkt: `mkdir -p $HOME/vt2/node_modules/vitest && cp …/docs/uebergaben/vitest-ersatz.js $HOME/vt2/node_modules/vitest/index.js` und `run.sh` mit `cat > $HOME/vt2/run.sh <<'EOS' … EOS` anlegen. `run.sh` **im Vordergrund** mit `timeout 175` (~35 s); einzelne Datei: `TESTS=lang`. Schnellprüfung `quick.sh` und Skripte `miss.js`/`all.js`/`show.js`/`ins.py` wie unten. Englische Funktionen ohne Typen schreiben (`EN: EnglishTerms` gibt die Parameter vor); innere Hilfsfunktionen brauchen Typen. In terms.en.ts gibt es `qe(s)` (“…”), `n1`, `en1`, `daysE`. Neue Gruppen in terms.ts **vor** der Zeile `// NF-04 (Doc V231): englische Wortliste über die deutsche legen` einfügen. Typen anderer Module darf terms.ts nicht importieren (Blatt-Modul) – Record-Typen ausschreiben. **Löschen im Projektordner ist gesperrt** (rm → „Operation not permitted“); Hilfsdateien außerhalb von `mnt/` anlegen. Die Restdatei `docs/Arbeitspakete/_v240_tmp.txt` (gitignore) kann Enrico löschen.
>
> **Neue Hilfe-Einträge und Tour-Schritte** (seit V241): jeder neue Eintrag in `help.ts` braucht einen Eintrag in `HELP_EN` (`helpWords.en.ts`, Schlüssel = Id; Text aus terms.ts → nur `more`), jeder neue Tour-Schritt mit deutschem Wortlaut einen in `TOUR_EN` (`tourWords.en.ts`, Schlüssel „tour.schritt“); Zusätze an Texten aus terms.ts in `TOUR_TEXT.more`. Neuer Begriff im Glossar mit Beispiel/Bild: englischen Schlüssel in `GLOSS_KEY_EN` ergänzen. `lang.test.ts` meldet Lücken.
>
> **Bei jeder neuen oder geänderten Funktion mitpflegen** (seit V234): Erklär-Katalog `explain.ts` + `EXPLAIN_TEXT.items` (DE **und** EN), feste Plätze statt Springen, Kopfleisten-Knöpfe Neumorph, „Projekt-Filter“ statt „Inside“.
>
> Sonst wie V240: Termin Fr 04.12. – bis dahin bleibt die deutsche App bei jedem Englisch-Schritt unverändert; F-116 (Doc V218) erst nach dem 04.12., F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage und Desktop-App nach dem 04.12.; F-253 Schritte 5–6 ab 07.12. Funktion vor Design; Enricos Daten nicht verändern (nur `?test=voll` bzw. `?test=slot`, nicht auf „Bericht“ klicken; Sprachwahl im Testmodus nur sessionStorage; `?lang=en|de` zum Prüfen). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**) und in `gpm.test.ts` Z. 761 die Zahl nachziehen, falls neue F-Punkte dazukamen; Handbuch mitführen; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. Accessibility mitdenken. Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen. Lange Texte in `device_bash` in Teilen schreiben.

**Tests V241:** **1280** grün (**91** `*.test.ts`), `npx tsc --noEmit -p .` sauber.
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

## Was in V241 geschah

1. **Docs geprüft:** Doc V218 weiter ohne Antwort (Spalte „Antwort Enrico“ leer, keine Kommentare), alle übrigen 27 Docs ohne neue Kommentare (neueste vom 29.11.).
2. **Hilfe englisch:** `help.ts` – Rohliste `HELP_RAW` (bei Einträgen mit Begriffstext aus terms.ts hängt der Rest als `more` an), `HELP = HELP_RAW.map(HELP_WORDS.tr)`; deutsch wortgleich. Wörterbuch `helpWords.en.ts` (`HELP_EN` je Id: name, text, more, keys, words, questions – alle 184 Einträge; `trKeys` übersetzt Tastenkürzel ohne eigenen Eintrag). Gruppen bleiben deutsche Kennungen (`Search.tsx` vergleicht weiter `'Begriffe'`), angezeigt über `HELP_TEXT.groups`. Help.tsx-Texte nach `HELP_TEXT`, `GLOSS_TEXT` (Help.tsx exportiert weiter), `QUESTION_TEXT` (help.ts exportiert weiter). Fragen-Suche erkennt englische Fragewörter (how, what, where …) und Füllwörter. Export-Wege und „Öffnen in“ je Browser in `BROWSER_TEXT` (englisch mit Ctrl statt Strg).
3. **Glossar englisch:** `termKey` führt über `GLOSS_KEY.canon` englische Begriffsnamen auf den deutschen Schlüssel zurück (`GLOSS_KEY_EN`, 239 Einträge, automatisch aus beiden Sprachen gepaart) – Beispiele (141), Schema-Bilder (33) und „Zeig es mir“ (20) auf English wie auf Deutsch. Hilfe-Namen an die englischen TERMS angeglichen („Focus meter“, „Customise focus meter“, „Spread to windows“, „Customise design“, „Parking lot“, „Instances“).
4. **Touren englisch:** `TOURS = TOURS_RAW` über `TOUR_WORDS.tr`, Wörterbuch `tourWords.en.ts` (Schlüssel „tour.schritt“), Zusätze an Texten aus Hilfe/terms.ts nach `TOUR_TEXT.more`, Tour „Öffnen in einrichten“ nach `TOUR_TEXT.send`, Tour-Fenster (Schritt x von y, Weiter, Zurück, Nicht mehr automatisch anzeigen) nach `TOUR_TEXT`. Alle 187 Schritte und `sendTour` (alle Browser) auf English ohne deutsche Reste geprüft.
5. **focus.ts:** `placeText`/`arrangeText` über `PLACE_TEXT` (englisch z. B. „top right“, „middle left“, „Position of “Notes”: top right, 34% wide.“).
6. **Fehler behoben (Datenfehler in help.ts aus früheren Chats):** Zwei Textstücke (V141 Excel/iCal, V191 Kacheln im Task Desk) hingen am Chrome-Exportweg (Tour „Import“ und Hinweis bei falscher Datei zeigten sie) – jetzt bei „Import und Export“ bzw. „Aufgaben und Task Desk“. Drei weitere standen im Feld Tastenkürzel (Deckblatt bei „Formulare“, Asana/Jira-CSV bei „Import und Export“, verlustfreier Rundlauf bei „Abgleich“) – jetzt im Text.
7. APP_VERSION V241, Handbuch Kap. 11 + Änderungsverzeichnis, Lastenheft NF-04 und „Gebaut V241“, Live-Projekt V241 (226 F-Punkte, 178 fertig, 18 teilweise, 26 offen), `gpm.test.ts` unverändert. Neue Tests in `lang.test.ts` (Hilfe-Wörterbuch vollständig, Tastenkürzel, deutsch unverändert, Glossar-Schlüssel, Touren).

## Offen

- **V242:** Rest NF-04 (siehe Startanweisung).
- Bleiben bewusst deutsch (Daten): Beispielprojekte (`sampleProject`, `sampleClosed`, `liveProjectData`), Beispiel-Entscheidungen in `decisions.ts` und deren Markdown-Export, Etiketten-/Akzentfarbnamen (`tags.ts`, `profile.ts`), Feiertage, Board-Vorlagen-Spalten, Gerätenamen (`dev.ts`, `transfer.ts` deviceName), Lesezeichen-Vorschläge, `BOOKMARK_NAME`, `problemSheet` (Feedback-Blatt, auch im Bericht), Titel von Maßnahmen/Änderungen (`risks.ts`), Gliederungs-Editor zeigt Vorlagennamen als Daten. Excel-Formeln heißen deutsch (die englische Hilfe nennt die englischen Namen dazu).
- Gantt-Vorgänger auf Englisch als FS/SS/FF/SF anzeigen (`predText` in `gantt.ts`, nur Anzeige).
- Erklär-Katalog Bereich für Bereich erweitern; Beobachtung V235 (Rad „New – Inhalt“ auf „Doc“, Enter öffnete „Task“) prüfen.
- Nach dem 04.12.: F-116 (Doc V218), F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage, Desktop-App. Ab 07.12.: F-253 Schritte 5–6, PDF-Leser, F-252 VoiceOver, F-230, F-209 Rest, F-189 Touch, F-200, F-251, Prüfung beider Sprachen.

## Prüfliste für Enrico (zusätzlich zu V77–V240, ab 07.12.)

- Auf English (`?test=voll&lang=en`): Hilfe (?) – Gruppen „Terms · View · Create · Operation“, Einträge, Tastenkürzel („Ctrl/⌘+K or /“), „Run“; im Filterfeld „how do I …“ zeigt passende Fragen. Rad „Show“ › „Glossary A–Z“: Buchstabenleiste, „Example: …“, „Show picture“, „Show me“, „In the help“. Touren: Start-Tour, Cockpit, Design, Farben, Import (Exportwege je Browser englisch), „Set up Open in“, Sources, Notes, Main Stage, Forms, Decisions, Web, Projects, Feedback, Entwickler-Modus, Sync – Fenster „Step x of y“, „Next →“, „Do not show automatically any more“. Adjust/Anordnen: Ansage „Position of …: top right“.
- Auf Deutsch: Hilfe, Glossar und Touren wie vorher; Tour „Import“: Chrome-Weg endet jetzt bei „Lesezeichen exportieren“ (ohne den angehängten Excel-/Task-Desk-Text); Hilfe „Import und Export“ und „Abgleich“: Tastenkürzel-Feld leer, Text vollständig; „Formulare“: Deckblatt-Absatz im Text.

## Commit-Text V241 (e-sources)

**Summary:** `V241: NF-04 Hilfe, Glossar und Touren englisch, Lage-Ansagen, Hilfe-Texte an richtiger Stelle`

**Description:**
```
- NF-04 Schritt 5: Hilfe englisch über Wörterbuch helpWords.en.ts (184 Einträge mit Name, Text, Tastenkürzeln, Suchwörtern und Fragen); Gruppen bleiben deutsche Kennungen, Anzeige über HELP_TEXT
- Hilfe-Dialog, Glossar-Rad und Fragen-Texte nach terms.ts (HELP_TEXT, GLOSS_TEXT, QUESTION_TEXT); Fragen-Suche versteht englische Fragewörter
- Glossar A–Z englisch: englische Begriffe führen auf die deutschen Schlüssel (GLOSS_KEY) – Beispiele, Schema-Bilder und „Zeig es mir“ auch auf English
- Alle Touren englisch über Wörterbuch tourWords.en.ts, Tour-Fenster und „Öffnen in einrichten“ (BROWSER_TEXT, TOUR_TEXT)
- Lage eines Slots in Worten (placeText/arrangeText) über PLACE_TEXT
- Behoben: Textstücke in help.ts hingen am Chrome-Exportweg bzw. im Feld Tastenkürzel – jetzt im Text von „Import und Export“, „Aufgaben und Task Desk“, „Formulare“ und „Abgleich“
- 177 Gruppen ohne Lücken; neue Tests für Hilfe-Wörterbuch, Glossar-Schlüssel und Touren
- Docs geprüft (V218 ohne Antwort, keine neuen Kommentare)
- Tests: 1280 grün (91 Dateien), tsc sauber
- Handbuch Kap. 11, Lastenheft NF-04 und „Gebaut V241“, APP_VERSION V241, Live-Projekt V241, Übergabe V241

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q6Mno5bb79LM1FwBrB
```
