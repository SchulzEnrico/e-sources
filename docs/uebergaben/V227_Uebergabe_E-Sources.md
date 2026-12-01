# Übergabe V227 → V228 E-Sources

Stand: 01.12.2026 · Chat V227 · Nächster Chat: **V228 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V228 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V227“**, **F-253**, **F-254**, **F-232**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste wie in `V222_Uebergabe_E-Sources.md`, dazu Doc V223–V226). **Zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare prüfen** (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86`, `export` markdown, Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf neue Kommentare (Abfrage je Doc `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`; alle bisherigen Einträge sind vom 28./29.11.; Kennungen wie in V226 per `grep` über V189 … V226). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.**
>
> **Erstes Paket V228 – Neue Wünsche von Enrico gehen vor. Dann: Suche als Lasche** (Enrico 09:20/09:21): Die Suche ist kein Feld mehr in der Kopfleiste, sondern eine **optische rote Lasche, die mittig unter der Kopfleiste herausschaut** und beim Hovern (und per Tastatur: Fokus, Alt/⌥+S bzw. die bisherige Taste, Enter) herausfährt. Enrico sucht ein Beispiel im Netz – erst danach fragen bzw. sein Beispiel abwarten. Barrierefreiheit: Lasche fokussierbar, beschriftet, Esc fährt ein; Bewegung reduzieren beachten. Danach die Uhr neu messen (heute 1440 px −53 px, ab 1920 px 0).
>
> **Dann:** PDF zu Doc V225 aus dem aktuellen Doc erneuern (Doc-Slug `7d061b6d-6182-4a14-ba6a-4486ff58aebd`, Reiter `2b56e2a4-51f6`; `export` markdown → `$HOME/pdf/v225.md` → `pandoc` → .docx → `soffice --headless --convert-to pdf` → `docs/Arbeitspakete/F-232_V225_ICB4_Blaetter_gegen_Report.pdf`; in V226 und V227 aus Platzgründen nicht geschafft). F-253 Schritte 4–6 (Einlesen B/A/C, Report-Blätter Befund 2/3, Verzeichnisse) – Termin Fr 04.12., Testphase ab 07.12. F-116 erst nach dem 04.12.
>
> Sonst wie V226: Funktion vor Design; Enricos Daten nicht verändern (nur http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900, nicht auf „Bericht“ klicken, keine localStorage-Schlüssel); **vor dem Speichern unter `web/src` fragen, ob Enrico in seiner App arbeitet**; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**); Handbuch mitführen; Dashboards wie V127; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. `xmlLite.ts` gehört MS Project, der Office-Leser heißt `officeXml.ts`. Gesamtkonzept Design und Accessibility mitdenken. Enrico arbeitet auch an 27" und 49". Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; VM ist nach jedem Chat leer). Tests V227: **1220** grün (**84** `*.test.ts`). `npx tsc --noEmit -p .` sauber. Eingebauter Browser: Viewport per `setViewportSize`; Uhr-Mitte messen mit `.tb-clock__faces` gegen `.toolbar`.

## Was in V227 gebaut wurde

1. **Kopfleiste neu (Enricos Antwort auf die Uhr-Frage, 08:5x–09:19):** „New“ mit zwei Rädern – Bedienelemente **Desk · Slot · Pad · Portal**, Inhalte **Note · Doc · Task · Project · Source**; Klick/Enter öffnet die Seite, ← / Esc zur Übersicht, Alt/⌥+N → Note, Alt/⌥+B → Task; nichts doppelt (Desk-Wechsel nur im Rad „Arbeitsweise“). Reihenfolge Mitte: Verteilen · View · ⇄ · Arbeitsweise · Uhr · Fokusanzeige · New · Launcher · Suche (versuchsweise rechts). Rechts Abgleich + Zahnrad. NewDesk, Design, „Auf anderes Gerät“ und Fokus-Zeile aus der Leiste (Woche jetzt im Blatt der Uhr). ⋮ am Desk-Namen heißt sichtbar „Projekt …“. Uhr ab 1920 px genau mittig.
2. **F-253 Schritt 3:** mitgelieferte Vorlagen „ICB 4.0 – Projektmanagement“ (28 Elemente, 11 Textkapitel mit Gedankenstütze) und „GPM Level D – Report 2020 (Z01D Rev. 09)“; neue Blatt-Quelle `texts`; Bericht als Absätze.
3. Hilfe, Touren, Handbuch (2, 11, Änderungsverzeichnis), Lastenheft „Gebaut V227“, APP_VERSION V227, Live-Projekt V227.

## Offen

- **Suche als rote Lasche** (siehe Startanweisung) – erstes Paket V228.
- PDF zu Doc V225; F-253 Schritte 4–6; Lastenheft-Eintrag F-253 Stand fortschreiben.
- Noch zu klären mit Enrico: „… suchen“-Einträge und „Im Cockpit …“ in „New“ evtl. auch doppelt (gefragt, keine Antwort).
- Aus V226: Fokus nach „Schließen“ im Fenster „Gliederung“; Abgleich-Fenster Link „Schlüssel-Seite“; Vorschläge Englisch NF-04, Kanban bei 5120 px; Doc V224 Nachtrag SN6; F-252 VoiceOver ab 07.12.; F-230, F-251, F-116, F-189, F-200, F-209, F-207, iCloud-Ablage, Desktop-App.

## Prüfliste für Enrico (zusätzlich zu V77–V226, ab 07.12.)

- **Kopfleiste** bei 1440, 1920, 27" und 49": alles dicht beisammen, Uhr mittig; View drehen – nichts verspringt; „weitere“ erscheint erst spät.
- **New:** beide Räder drehen (Scrollen, Pfeile), Klick öffnet die Seite, ← / Esc Übersicht, Alt/⌥+N und Alt/⌥+B; Desk, Slot, Pad, Portal, Note, Doc, Task, Project („Neues Projekt …“ springt in den Project Desk und öffnet „+ Projekt“), Source („Lesezeichen importieren …“).
- **Uhr:** Klick zeigt oben „Diese Woche …“ und „Fokus im Cockpit …“ (nur mit offenen Aufgaben).
- **Zahnrad:** „Design anpassen …“ (Darstellung), „Auf anderes Gerät …“ (Daten & Geräte).
- **Formulare:** Rad „Vorlage“ auf „ICB 4.0“ – Textkapitel 4.3.2 mit Gedankenstütze, Text schreiben, im Bericht als Absatz; „Report 2020“ – Nummern 9.2, 12.1–12.7, 13.1, 18.1.

## Commit-Text V227 (e-sources)

**Summary:** `V227: Kopfleiste neu mit Rad „New“, Uhr mittig, F-253 Vorlagen ICB 4.0 und Report 2020`

**Description:**
```
- Kopfleiste (Enrico 01.12. zur Uhr-Frage): Rad „New“ mit zwei Rädern – Bedienelemente Desk · Slot · Pad · Portal, Inhalte Note · Doc · Task · Project · Source – statt NewDesk, NewSlot, NewDoc, NewTask; Seiten mit „‹ Zurück“ (← und Esc), „… suchen“, „Hilfe zu …“; Alt/⌥+N/B öffnen Note/Task
- Reihenfolge: Verteilen · View · Desk wechseln · Arbeitsweise · Uhr · Fokusanzeige · New · Launcher · Suche; rechts Abgleich und Zahnrad; ⋮ am Desk-Namen heißt „Projekt …“
- Fokus-Zeile der Woche im Blatt der Uhr; Design und „Auf anderes Gerät“ nur noch im Zahnrad
- Uhr ab 1920 px genau mittig: Raster mit voller Mitte, Ausgleichsrand hinter dem letzten Element statt an der Uhr
- F-253 Schritt 3: mitgelieferte Vorlagen „ICB 4.0 – Projektmanagement“ (28 Kompetenzelemente, Textkapitel mit Gedankenstütze) und „GPM Level D – Report 2020 (Z01D Rev. 09)“; neue Blatt-Quelle „texts“
- Hilfe „Rad New“, Touren, Handbuch 2/11, Lastenheft „Gebaut V227“
- Tests 1220 (84 Dateien), APP_VERSION V227, Live-Projekt V227, Übergabe V227

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4e7kg2QJ9FrEK8Zw2
```
