# Übergabe V243 → V244 E-Sources

Stand: 01.12.2026 · Chat V243 · Nächster Chat: **V244 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V244 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **NF-04**, **„Gebaut V243“**, **F-256**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen:** zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86` – Werkzeug **`export`** mit `container {kind: project, id: <Slug>}`, `file: "7d863bfe-be86"`, `format: "markdown"`, Ergebnis kommt als base64; Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf **neue** Kommentare (Stand V243: neueste vom 29.11., alle verarbeitet). Kennungen wie in V234 (`grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* V226_* V231_* V234_* | sort -u` – 28 Docs, V235–V243 ohne neues Doc). Abfrage je Doc mit `query`: `container {kind: project, id: <UUID>}`, `object: "utterance"`, **ohne `payload`**; parallel in Blöcken zu 9–10. Mit Kommentaren (alle ≤ 29.11.): `5d67b27a…`, `620b17ef…`, `a4089131…`, `c756d08a…`, `fc656d33…` – nur auf Einträge nach dem 29.11. achten.
>
> **Nicht nach einem neuen Wunsch fragen.** Enrico schreibt ihn selbst in die Startnachricht.
>
> **Stand NF-04:** Englisch vor dem Termin ist vollständig – **182 Gruppen** in `terms.ts` lückenlos (neu V243 `WELCOME_DESC_TEXT`), Browser-Rundgang beider Sprachen in V243 ohne offene Funde. **Vorschlag erstes Paket V244:** (1) **Erklär-Katalog (F-256) Bereich für Bereich weiter** – erledigt sind Kopfleiste, Projektliste, leerer Tab, Pad, Portal (V234), Kanban-Board und Profil-Dialog (V243, 76 Einträge). Nächste Bereiche: To-do-Liste und Eisenhower, Kartenfenster, Library, Cockpit, Gantt/PSP im Project Desk, Dialog „Design anpassen“. Vorgehen: Klassen am lebenden Element im Browser ablesen (Testmodus), gleichförmige Knöpfe mit Zusatzklasse bzw. `data-w` unterscheidbar machen, Texte aus den passenden Hilfe-Einträgen ableiten, DE + EN in `EXPLAIN_TEXT.items`, Test in `explain.test.ts` je Bereich, Treffer im Browser zählen. (2) Mit der Zusatzsuche (unten) noch einmal über alle Komponenten nach mehrzeiligem festem JSX-Text sehen. (3) Enricos offene Frage zum Spruch „Bereit, wenn du es bist.“ (siehe Offen).
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17 – die zwei Befehle direkt ausführen: `mkdir -p $HOME/vt2/node_modules/vitest && cp …/docs/uebergaben/vitest-ersatz.js $HOME/vt2/node_modules/vitest/index.js` und `run.sh` mit `cat > $HOME/vt2/run.sh <<'EOS' … EOS` anlegen. `run.sh` **im Vordergrund** mit `timeout 178` und `timeout_ms: 180000` (~40 s); einzelne Dateien: `TESTS="lang explain"`. Summe: `bash $HOME/vt2/run.sh | grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. Schnellprüfung `quick.sh` und Skripte `miss.js`/`all.js`/`show.js`/`ins.py` wie in `V242_Uebergabe_E-Sources.md`. Englische Funktionen ohne Typen schreiben; neue Gruppen in terms.ts **vor** der Zeile `// NF-04 (Doc V231): englische Wortliste über die deutsche legen`, in terms.en.ts vor `  /** V236 (NF-04): Main Stage. */`. Neue Erklär-Einträge: Katalog nach der letzten Zeile in `explain.ts` (zurzeit `{ id: 'prApply', …`), Texte nach `prApply:` in terms.ts (4 Leerzeichen) bzw. terms.en.ts (6 Leerzeichen). **Löschen im Projektordner ist gesperrt**; Hilfsdateien außerhalb von `mnt/`. Restdatei `docs/Arbeitspakete/_v240_tmp.txt` (gitignore) kann Enrico löschen.
>
> **Browser (eingebauter Browser):** Werkzeuge `mcp__remote-devices__Claude_Browser__*` in einem ToolSearch laden, dann `browser_repl`. `http://localhost:2910/?test=voll&lang=en` bzw. `&lang=de`, `page.setViewportSize({width:1440,height:900})`, am Ende `setViewportSize(null)`. Profil: Zahnrad › „Profile & samples“ › „Profile …“. Erklär-Modus: Zahnrad › „Tours“ › „Explain by clicking“. Rad „New – content“: Pfeil runter bis „Task“, Enter. Speichern unter `web/src` lädt die Seite neu (Vite) – offene Dialoge sind danach zu. Variablen bleiben zwischen Aufrufen; `const` nicht doppelt deklarieren.
>
> **Neue Hilfe-Einträge und Tour-Schritte** (seit V241): jeder neue Eintrag in `help.ts` braucht einen in `HELP_EN` (`helpWords.en.ts`), jeder neue Tour-Schritt einen in `TOUR_EN` (`tourWords.en.ts`); Glossar-Bild: `GLOSS_KEY_EN`. `lang.test.ts` meldet Lücken.
>
> **Bei jeder neuen oder geänderten Funktion mitpflegen** (seit V234): Erklär-Katalog `explain.ts` + `EXPLAIN_TEXT.items` (DE **und** EN), feste Plätze statt Springen, Kopfleisten-Knöpfe Neumorph, „Projekt-Filter“ statt „Inside“.
>
> Sonst wie V240: Termin Fr 04.12. – bis dahin bleibt die deutsche App bei jedem Schritt unverändert; F-116 (Doc V218) erst nach dem 04.12., F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage und Desktop-App nach dem 04.12.; F-253 Schritte 5–6 ab 07.12. Funktion vor Design; Enricos Daten nicht verändern (nur `?test=voll` bzw. `?test=slot`, nicht auf „Bericht“ klicken; Sprachwahl im Testmodus nur sessionStorage). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**) und in `gpm.test.ts` Z. 761 die Zahl nachziehen, falls neue F-Punkte dazukamen; Handbuch mitführen; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. Accessibility mitdenken. Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen. Lange Texte in `device_bash` in Teilen schreiben.

**Tests V243:** **1287** grün (**91** `*.test.ts`), `npx tsc --noEmit -p .` sauber.

**Zusatzsuche mehrzeiliger JSX-Text** (V243 – `de_scan.py` aus V242 sieht nur Text zwischen `>` und `<` auf einer Zeile):

```
cd web/src && for f in components/*.tsx App.tsx; do awk -v F=$(basename $f) '/^[[:space:]]+[A-Za-zÄÖÜäöüß„(][^<>{}=;]*$/ && !/^[[:space:]]*(\/\/|\*|import|export|return|const|let|if|else|case|default)/ {print F":"NR": "$0}' $f; done | grep -E "[äöüÄÖÜß]| (und|oder|der|die|das|mit|nicht|ist|für|zum|zur|ein|eine) "
```

Treffer in App.tsx (Z. 2267, 5046–5048, 5362) und ProjectForms.tsx 1284 sind Kommentare.

## Was in V243 geschah

1. **Docs geprüft:** Doc V218 weiter ohne Antwort (Spalte „Antwort Enrico“ leer, keine Kommentare), alle übrigen 27 Docs ohne neue Kommentare (neueste vom 29.11.).
2. **Begrüßungs-Katalog englisch:** neue Gruppe `WELCOME_DESC_TEXT` in terms.ts – `where` je Gruß-Id (28), `from` und `fits` je Spruch-Id (20), `hours(von, bis)` (deutsch „11–14 Uhr“, englisch „11:00–14:00“). `welcome.ts` liest `where`/`from`/`fits` (68 Stellen) und `hoursText` daraus; Grüße, Sprüche, `orig`/`name`/`de` bleiben Inhalt. Englischer Hinweis zum Standardgruß jetzt „Good morning, Hello, Good evening“ (wie der echte Tagesgruß). „Mahlzeit“ englisch ohne Doppelklammer.
3. **Browser-Rundgang** `?test=voll&lang=en` (1440 × 900): Profil (Grüße und Sprüche mit Beschreibung und Uhrzeit), Rad „New“ › Task › Kanban-Board (Spalten „Open · In progress · Done“, Vorlagen Simple/With review/Sales/Applications), Sortierhilfe mit eingebauten Vorschlägen, Design › dunkle eigene Akzentfarbe → „Weak contrast (1.4 : 1) – … in dark mode.“, Beispielprojekt › Gantt mit „2SS“, „14FF“ (Vorgangsnamen bleiben Beispieldaten). Gegenprobe `&lang=de`: Profil, Sprüche „(nur 5–11 Uhr, sonst Standard)“, Gantt „2AA“ – unverändert. Nicht im Browser: Slot-Datei mit falscher Datei (Dateiauswahl), durch Tests aus V242 abgedeckt.
4. **Funde behoben:** fester mehrzeiliger JSX-Text – Profil-Häkchen „Begrüßen (höchstens einmal am Tag) …“ → `WELCOME_TEXT.greetOn` („Greet me (at most once a day) and show what was open last“), „Rückgängig“ an Quellen einer Notiz (`SourceChips.tsx`) → `SOURCE_LINK_TEXT.undo`, Überschrift „Neue Version verfügbar“ (`UpdateNotice.tsx`) → `FIXED_TEXT.updateTitle`.
5. **Erklär-Katalog (F-256) erweitert:** Kanban-Board 18 Einträge (`kbBoard`, `kbView`, `kbFilter`, `kbButtons`, `kbColHead`, `kbColName`, `kbColFold`, `kbColMore`, `kbFolded`, `kbAddCard`, `kbAddCol`, `kbCard`, `kbCardDone`, `kbArchive`, `kbTags`, `kbCovers`, `kbFields`, `kbRules`) mit Zusatzklassen in `KanbanSheet.tsx` (`kb__btns`, `kb__arch`, `kb__tags`, `kb__covers`, `kb__fields`, `kb__rules` – nur Klassen, Aussehen unverändert); Profil-Dialog 10 Einträge (`prName` … `prApply`), Räder in `Profile.tsx` mit `data-w="mode|form|every"`. Im Browser: jeder Selektor trifft genau sein Element, Mini-Tour „Archive – What is this?“ läuft. Katalog jetzt 76 Einträge.
6. **Beobachtung (kein Fehler):** Räder ohne Auslöse-Funktion (`onPress`) schalten bei Enter einen Schritt weiter (`ModeWheel` Z. 201) – so sprang die Projekt-Ansicht im Rundgang von „Kanban“ auf „Changes“.
7. APP_VERSION V243, Handbuch Kap. 10 (Erklär-Modus) und 11 (Sprache) + Änderungsverzeichnis, Lastenheft NF-04 und „Gebaut V243“, Live-Projekt V243 (226 F-Punkte, 178 fertig, 18 teilweise, 26 offen), `gpm.test.ts` unverändert. Neue Tests in `lang.test.ts` (Begrüßungs-Katalog) und `explain.test.ts` (Kanban, Profil).

## Offen

- **Frage an Enrico:** Der Spruch „Bereit, wenn du es bist.“ steht in der freigegebenen Liste schon im *Original* deutsch (Fassung „mit Name“ ist englisch „Ready when you are, {Name}.“). Auf English erscheint er deshalb deutsch in der Spruch-Liste. Vorschlag: Original „Ready when you are.“ – nur mit Enricos Ja ändern (Inhalt aus dem Doc „Begrüßungen zur Auswahl“).
- **V244:** Erklär-Katalog weiter (siehe Startanweisung).
- Bleiben bewusst deutsch (Daten/Berichte) wie in V242 „Offen“.
- Nach dem 04.12.: F-116 (Doc V218), F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage, Desktop-App. Ab 07.12.: F-253 Schritte 5–6, PDF-Leser, F-252 VoiceOver, F-230, F-209 Rest, F-189 Touch, F-200, F-251, Prüfung beider Sprachen.

## Prüfliste für Enrico (zusätzlich zu V77–V242, ab 07.12.)

- Auf English (`?test=voll&lang=en`): Zahnrad › Profile & samples › Profile … – Häkchen „Greet me (at most once a day) …“; Rad „Greeting“ › Regional: „Moin – Hamburg, Bremen, Schleswig-Holstein, northern Lower Saxony“, „Mahlzeit – Office, canteen, building site – “enjoy your meal” (only 11:00–14:00, otherwise standard)“; › Quote: „Good morning, Vietnam! – Film title (1987) (only 5:00–11:00, …)“; Hinweis bei Standard „Good morning, Hello, Good evening“. Notiz mit Quelle, Quelle entfernen → „Undo“.
- Erklär-Modus (Zahnrad › Tours › Explain by clicking) auf einem Kanban-Board: Rad „View“, „Filter“, „Buttons“, Spaltenkopf, Spaltenname, Doppelpfeil, ⋮, „Add card“, „+ Column“, Karte, Erledigt-Kreis, „Archive“, „Tags“, „Show covers“, „Fields“, „Automation“ – je eine kurze Tour; im Profil: Name, Farben, Häkchen, Rad, Auswahl, Vorschau, „Apply“. Auf Deutsch dasselbe mit deutschen Texten.
- Auf Deutsch: Profil unverändert („nur 5–11 Uhr, sonst Standard“), Kanban-Board sieht aus wie vorher.

## Commit-Text V243 (e-sources)

**Summary:** `V243: NF-04 Begrüßungs-Katalog englisch, Rundgang beider Sprachen, Erklär-Katalog für Kanban-Board und Profil`

**Description:**
```
- Begrüßungs-Katalog englisch: neue Gruppe WELCOME_DESC_TEXT (Region/Sprache, Herkunft, „passt zu“, Zeitfenster); welcome.ts liest die Beschreibungen daraus, Grüße und Sprüche bleiben Inhalt
- Browser-Rundgang ?test=voll&lang=en mit Gegenprobe auf Deutsch: Profil, Kanban-Board und Vorlagen, Sortierhilfe, Kontrastwarnung, Gantt-Vorgänger
- Behoben: feste deutsche Texte – Häkchen „Begrüßen“ im Profil, „Rückgängig“ an Quellen, Hinweis „Neue Version verfügbar“; englischer Hinweis zum Standardgruß
- Erklär-Modus (F-256): Katalog um Kanban-Board (18) und Profil-Dialog (10) erweitert, DE und EN; Zusatzklassen im Board und data-w an den Begrüßungsrädern
- Docs geprüft (V218 ohne Antwort, keine neuen Kommentare)
- Tests: 1287 grün (91 Dateien), tsc sauber
- Handbuch Kap. 10 und 11, Lastenheft NF-04 und „Gebaut V243“, APP_VERSION V243, Live-Projekt V243, Übergabe V243

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4taAAk57YmSicNks9
```
