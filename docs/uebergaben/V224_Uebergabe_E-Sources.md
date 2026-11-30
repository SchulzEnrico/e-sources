# Übergabe V224 → V225 E-Sources

Stand: 30.11.2026 · Chat V224 · Nächster Chat: **V225 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V225 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V224“**, **„Gebaut V223“**, **F-180**, **F-252**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste wie in `V222_Uebergabe_E-Sources.md`, dazu Doc V223 und **neu Doc V224** unten). **Zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare prüfen** (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`; Fragen-Tabelle im Reiter `7d863bfe-be86` – `export` Format `markdown`, Spalte „Antwort Enrico“; „io“ = alle Vorschläge übernehmen, Spalte füllen, Doc nachziehen, PDF erneuern); dann alle anderen Docs nur auf neue Kommentare (Abfrage je Doc: `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, ohne `payload`; alle bisherigen Einträge sind vom 28./29.11.; die Kennungen holt `grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|artifact/[A-Za-z0-9]{20,24}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* | sed 's#artifact/##' | sort -u` – Doc V224 ist der Slug `51354133-fcd5-4425-9181-49bc82800209`). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V225:** Neue Wünsche von Enrico gehen vor. **Zuerst Fehler Uhr-Mitte:** Seit die Suche links neben der Uhr steht (Enrico 23:54) und der Ausgleichsrand vor dem ersten Element der mittleren Gruppe sitzt (23:56 „alles links dichter an die Zeitanzeige“), stehen die Ziffern rund 100 px **rechts** der Mitte (gemessen 1440: 750/720, 1920: 1083/960, 5120: 2663/2560) – die Schleife in `DeskClock.tsx` (`measure`, `place`) bewegt nichts; prüfen, ob `free` 0 ist oder `shown[0]` den Rand nicht wirken lässt (Lücke Suche–Uhr muss bei 6 px bleiben). Sonst **Durchgang ICB4-Blätter gegen den Report** (Enricos Wahl aus V223, zweimal verschoben). Danach Enrico fragen (Vorschläge: Englisch NF-04, Kanban-Ansichten bei 5120 px, Abgleich für Asana/Jira-CSV, Link „Schlüssel-Seite“ im Abgleich-Fenster prüfen). F-116 erst nach dem 04.12. Funktion vor Design. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken, keine localStorage-Schlüssel setzen. Enricos `localhost` ist mit seinem Gist verbunden – im Testmodus wird nichts gespeichert und nichts abgeglichen. **Bevor unter `web/src` gespeichert wird, Enrico fragen, ob er gerade in seiner App arbeitet** (Vite lädt sonst neu). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**). Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die Beschreibungen der Werkzeug-Aufrufe; „wir bauen“, nicht „du baust“.** Bei Terminal-/Technik-Anleitungen immer nur den nächsten Schritt nennen und nachfragen. Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.; F-207 als Doc nach dem 04.12. Enrico arbeitet zusätzlich an einem 27"- und einem 49"-Monitor.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; VM ist nach jedem Chat leer – erst `ls $HOME/vt2` prüfen, sonst neu anlegen). Tests im Vordergrund (`timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/all.txt`, `timeout_ms: 180000`; Summe: `awk '/grün/{g+=$1; r+=$3} END{print g" grün, "r" rot"}' $HOME/vt2/all.txt`). Tests V224: **1192** grün (**80** `*.test.ts`). `npx tsc --noEmit -p .` sauber. Jeder neue Hilfe-Eintrag braucht ein Symbol in `icons.ts` `HELP_ICON`; jeder neue Begriff im Glossar ein Beispiel in `TERM_EXAMPLE`. Kommt ein F-Punkt ins Lastenheft, nach `live_project.py` die Zahl in `gpm.test.ts` nachziehen (weiter 216, V224 ohne neuen F-Punkt). Dateien nur direkt auf dem Rechner ändern (python/sed über `device_bash`), nicht per Write + Zurückschreiben.

**Docs:** K14–V223 ohne neue Kommentare (geprüft 30.11. ~23:30); Doc V218 weiter **ohne Antwort**. **Neu Doc V224 „E-Sources – Eigene Namen für die Vorschläge der Sortierhilfe, V224“** https://claude.ai/artifact/B2cuDXAGwuSUkNTg4gue8G (Doc-Slug `51354133-fcd5-4425-9181-49bc82800209`, Body-Knoten `49c51230-dee7`, Reiter `c2585c98-3883`) – **entschieden** (Enrico 23:36 „Bauen wir nach deinen sinnstiftenden Vorschlägen“), Spalte „Antwort Enrico“ gefüllt, PDF `docs/Arbeitspakete/F-180_V224_Eigene_Vorschlaege_Sortierhilfe.pdf`. In `docs/Arbeitspakete` liegen **65** Entscheidungs-PDFs. PDF-Weg: Markdown in `$HOME/pdf` → `pandoc` → .docx → `soffice --convert-to pdf`. **Abweichung beim Bau (SN6):** Zuordnungen speichern die Kategorie-Id wie F-163 – wird die Kategorie gelöscht, verschwinden ihre Zuordnungen mit; im Doc noch nicht vermerkt (bei Gelegenheit als Nachtrag ins Doc und PDF erneuern).

## Was in V224 gebaut wurde

1. **Fehler (nach cpo V223):** Sortierhilfe schloss sich beim Sortieren. Ursache: `onClick={(e) => e.target === dlg.current && onClose()}` traf auch Innenrand und Bildlaufleiste. Neu `workspace/backdrop.ts` `backdropClose(close)` (`onPointerDown` + `onClick`, schließt nur bei Drücken und Loslassen außerhalb des Rechtecks, nie per Tastatur, Zustand im WeakSet am Element), in allen 16 Dialogen mit dem alten Muster eingesetzt. Test `backdrop.test.ts` (6). Im Browser: Innenrand und Ziehen nach außen lassen offen, Klick daneben schließt.
2. **Sortierhilfe-Reste:** Vorschlagsliste schließt bei `resize`; Hilfe-Text `sortHelp` ergänzt.
3. **F-180 „Meine Vorschläge“** (Doc V224, Option B): `sortHelp.ts` `siteRuleName`, `sortGroups(...).from`, `sortInto` lernt `siteCategory`, `KNOWN_NAMES`, `knownName`, `knownSuggestion`, `setSortRename`, `cleanSortRename`; Feld `sortRename` (Teil Library, in `storage.ts` geprüft), Aktion `sortRename`; `category.ts` nutzt den umbenannten Namen. Oberfläche `components/SortOwn.tsx` unten in der Sortierhilfe; Texte `SORT_OWN_TEXT`; CSS `.sortown…`. Test `sortRules.test.ts` (6).
4. **Uhr (F-252):** größer (Klapptafeln 23 px, schlicht 20 px unter 1600 px); ab 1600 px davor **Wochentag als Klapptafel in Uhrzeit-Größe** und **Datum „30.11.26“ in Terminal-Schrift** (13 px, Menlo/Monaco/Consolas, gleiche Abstände, 9 px unter der Tafelmitte) – Enrico hat das Schritt für Schritt bestimmt (23:42–23:52). Einstellungen `day` (Wochentag) und `dat` (Datum) getrennt, beide Standard an (23:53); Sekunden als Klapptafeln (23:53); **Suche links neben der Uhr** (23:54, in `App.tsx` getauscht); Ausgleichsrand vor dem ersten Element der Gruppe statt an der Uhr (23:56) – Mitte dabei verrutscht, siehe oben; Mitte richtet sich nach den Ziffern (`.tb-clock__faces`), `ResizeObserver` auch auf dem Knopf. Tour der Kopfleiste: Schritt „Uhr, Timer und Kalender“ nach „Suchen“.
5. Handbuch (Kap. 3, 6, Änderungsverzeichnis V224), Lastenheft F-180 und „Gebaut V224“, `APP_VERSION = 'V224'`, Live-Projekt V224 (220 F-Punkte, 173 fertig, 17 teilweise, 26 offen).

## Offen

- **Uhr-Mitte** (siehe Startanweisung).
- **ICB4-Blätter gegen den Report** (Enricos Wahl aus V223).
- Doc V224 Nachtrag SN6 (siehe oben).
- **Abgleich-Fenster:** Link „Schlüssel-Seite“ öffnete bei Enrico nicht (Chrome, `localhost`) – prüfen.
- F-252: VoiceOver-Prüfung ab 07.12.; bei 1920–3440 px rückt die Uhr nur so weit unter die Mitte, wie Platz ist.
- Aus V222/V223: F-230 Prüfung mit echten Dateien ab 07.12., F-251 Geräteprüfung, F-116 nach dem 04.12., F-189, F-200, F-209, F-207, iCloud-Ablage, Desktop-App.

## Prüfliste für Enrico (zusätzlich zu V77–V223, ab 07.12.)

- **Dialoge:** In Sortierhilfe, Hilfe, Design, Farben, Abgleich auf Innenrand und Bildlaufleiste klicken, Text markieren und außerhalb loslassen – bleibt offen; daneben klicken – schließt.
- **Meine Vorschläge:** Gruppe github.com in „Dev Tools“ einsortieren → unter „Meine Vorschläge“ steht github.com → Dev Tools; beim nächsten Import Vorschlag „aus deinen Zuordnungen“, auch für gist.github.com. „Entwicklung“ in „Web Dev“ umbenennen → react.dev schlägt Web Dev vor; Haken bei „Video“ weg → youtube.com ohne Vorschlag. Löschen und „Rückgängig“. Dieselben Zuordnungen im Cockpit unter „Regeln“.
- **Uhr:** 27" und 49": „Suche [Mo] 30.11.26 [23:52]“; Sekunden zuschalten – auch als Klapptafeln; im Blatt „Wochentag“ und „Datum“ einzeln aus und an; Mitternacht abwarten – Wochentag klappt um.
- **Tour** der Kopfleiste: Schritt „Uhr, Timer und Kalender“.

## Commit-Text V224 (e-sources)

**Summary:** `V224: Dialoge schließen nur bei Klick daneben, Sortierhilfe „Meine Vorschläge“ (F-180), Uhr größer mit Wochentag und Datum`

**Description:**
```
- Fehler: Sortierhilfe und 15 weitere Fenster schlossen beim Klick auf Innenrand oder Bildlaufleiste – neu workspace/backdrop.ts (schließt nur, wenn Drücken und Loslassen neben dem Fenster liegen, nie per Tastatur), Tests
- Sortierhilfe: Vorschlagsliste schließt bei Änderung der Fenstergröße; Hilfe-Text ergänzt
- Entscheidungs-Doc V224 „Eigene Namen für die Vorschläge der Sortierhilfe“: Option B, SN1–SN8 wie Vorschlag; PDF in docs/Arbeitspakete
- F-180 „Meine Vorschläge“: Zuordnungen Seite → Kategorie (dieselben wie in den Regeln) gehen vor, gelten für Unterseiten, jedes Einsortieren merkt sich eine; eingebaute Vorschläge umbenennen oder abschalten (Feld sortRename, Teil Library); Bereich in der Sortierhilfe mit Löschen und Rückgängig am Ort, „+ Zuordnung“; Tests
- Uhr (F-252): Klapptafeln größer, Wochentag als Klapptafel und Datum in Terminal-Schrift davor (ab 1600 px, einzeln wählbar, Standard an), Sekunden als Klapptafeln, Suche links neben der Uhr; Tour-Schritt „Uhr, Timer und Kalender“
- Handbuch Kap. 3 und 6, Änderungsverzeichnis; Lastenheft F-180, „Gebaut V224“
- Tests 1192 (80 Dateien), APP_VERSION V224, Live-Projekt V224, Übergabe V224

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q7emmriFJ69XV8eNqk
```
