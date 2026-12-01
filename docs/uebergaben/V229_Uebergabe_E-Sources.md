# Übergabe V229 → V230 E-Sources

Stand: 01.12.2026 · Chat V229 · Nächster Chat: **V230 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V230 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V229“**, **F-253**, **F-232**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste wie in `V222_Uebergabe_E-Sources.md`, dazu Doc V223–V226). **Zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare prüfen** (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86`, `export` markdown, Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf neue Kommentare (Abfrage je Doc `container {kind: project, id: <Kennung>}`, `object: "utterance"`; alle bisherigen Einträge sind vom 28./29.11.; Kennungen per `grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|artifact/[A-Za-z0-9]{20,24}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* V226_* | sed 's#artifact/##' | sort -u` – 54 Kennungen, Doc-Slugs und Link-Slugs gemischt; Abfragen parallel in Blöcken). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.**
>
> **Neue Wünsche von Enrico gehen vor.** F-253 ist bis auf Schritte 5 und 6 gebaut (5 Report-Blätter Befund 2/3 und Verzeichnisse, 6 Durchgang am Bildschirm) – beides in der Testphase ab 07.12. Termin Fr 04.12. Bis dahin nur Enricos Wünsche und kleine Punkte; **F-116 (Doc V218) erst nach dem 04.12.**, F-207 Anteil im Heimat-Desk als Doc nach dem 04.12., iCloud-Ablage und Desktop-App nach dem 04.12.
>
> Sonst wie V228: Funktion vor Design; Enricos Daten nicht verändern (nur http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900, nicht auf „Bericht“ klicken, keine localStorage-Schlüssel); **vor dem Speichern unter `web/src` fragen, ob Enrico in seiner App arbeitet**; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**); Handbuch mitführen; Dashboards wie V127; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. `xmlLite.ts` gehört MS Project, der Office-Leser heißt `officeXml.ts`. Gesamtkonzept Design und Accessibility mitdenken – alles auf einer Mitte. Enrico arbeitet auch an 27" und 49". Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; VM ist nach jedem Chat leer). Tests V229: **1242** grün (**88** `*.test.ts`). `npx tsc --noEmit -p .` sauber. **Eingebauter Browser, Project Desk im Testmodus:** Rad „Arbeitsweise“ fokussieren, mit `ArrowUp` drehen bis `aria-valuetext` „Projects“ zeigt, dann in einem **eigenen** Aufruf Enter (im selben Skript griff Enter mehrfach nicht); „Live-Projekt E-Sources“ klicken; „Gliederung“ steckt unter „Kopf der Ansicht: n weitere“ – erst prüfen, ob `.dc__top.is-ovf-open` schon offen ist (Klick klappt sonst zu). Dateien für „Dokument einlesen …“ per `DataTransfer` in `.ol input[type=file]` (accept mit `.pdf`) geben. Der Bildschirm des Browsers ist schmal (642 px Bild bei 1440er Ansicht): `zoom` mit Faktor 642/1440 rechnen.

## Was in V229 gebaut wurde

1. **Lasche der Suche** (Enrico 09:56–10:08): Loch hochkant (Langloch), Ring hochkant durch Loch und Öse der Lasche; eingezogen hängt die Lasche gerade nach unten (ca. 19 px schauen heraus), herausgezogen 60° („nicht so schräg“); Wechsel als gedämpftes Pendel (0,9 s). Fehler: Die allgemeine Knopf-Regel der Kopfleiste verschluckte den Übergang schon in V228 – jetzt stärkere Regel. Enrico: „passt, Bewegung ist auch gut“.
2. **F-253 Schritt 4 A – Gliederung aus einem Dokument** (`workspace/outlineImport.ts`, Fenster „Gliederung“ unten): PDF (Lesezeichen, sonst nummerierte Zeilen; eigener kleiner PDF-Leser), Word (Überschriften, sonst nummerierte Absätze), Markdown/Text; Vorschlag prüfen (Haken, Nummer, Titel, Ebene, Blatt mit Vorschlag), „Als neue Vorlage anlegen“ mit Rückgängig.
3. **F-253 Schritt 4 C – Methoden-Vorlagen** Scrum, Kanban, Hybrid, Phasenorientiert (`formKit.ts` `METHODS`).
4. **Fehler:** Kopie der ICB 4.0 verlor beim Laden die Gedankenstützen (`parseFormTemplates` liest `guide`).
5. **Kleine Punkte:** „Gliederung“/„Felder“ aus der aufgeklappten Kopfzeile – Leiste klappt zu, Fokus ins Fenster, nach „Schließen“ auf „Kopf der Ansicht“; alte Regeln `.tb-center .search` entfernt.
6. Hilfe „Gliederung einer Vorlage“, Handbuch 7.1, 10, Änderungsverzeichnis, Lastenheft „Gebaut V229“ und F-253-Stand, APP_VERSION V229, Live-Projekt V229.

## Offen

- F-253 Schritte 5–6 (Testphase ab 07.12.); PDF-Leser mit Enricos echten Dateien prüfen (ICB4-Baseline der GPM, eigene Leitfäden) – Grenzen: gescannte PDFs, Kennwortschutz, exotische Schriften ohne ToUnicode.
- Kopfleiste: Gruppe um die Uhr nicht symmetrisch – nur falls Enrico das meint.
- Aus V226/V227: Abgleich-Fenster Link „Schlüssel-Seite“; Vorschläge Englisch NF-04, Kanban bei 5120 px; Doc V224 Nachtrag SN6; F-252 VoiceOver ab 07.12.; F-230, F-251, F-116, F-189, F-200, F-209, F-207, iCloud-Ablage, Desktop-App.

## Prüfliste für Enrico (zusätzlich zu V77–V228, ab 07.12.)

- **Lasche** bei 1440, 1920, 27" und 49": eingezogen senkrecht, Ring hochkant durch das Loch; herausziehen → schwingt auf leichte Schräge; Esc → schwingt zurück; „Bewegung reduzieren“ ohne Schwung.
- **Dokument einlesen:** Formulare › „Gliederung“ › „Dokument einlesen …“ mit der ICB4-Baseline (PDF), einem Word-Leitfaden und einer Markdown-Datei; Vorschlag prüfen (Haken, Ebene, Blatt), „Als neue Vorlage anlegen“, Rückgängig; Esc bei offenem Vorschlag schließt nicht; gescanntes PDF → Meldung am Ort.
- **Methoden-Vorlagen:** Rad „Vorlage“ › „Methode: Scrum/Kanban/Hybrid/Phasenorientiert“ – Kapitel, Leitfragen, Bericht; Sprint-Blätter nur bei agilem/hybridem Vorgehen.
- **ICB-Kopie:** „Kopie anlegen und anpassen“ bei ICB 4.0, neu laden – Gedankenstützen noch da.
- **Kopfzeile Formulare (schmal):** „Gliederung“ bzw. „Felder“ unter „n weitere“ öffnen – Leiste klappt zu, Fokus im Fenster; „Schließen“ → Fokus auf „Kopf der Ansicht“.

## Commit-Text V229 (e-sources)

**Summary:** `V229: Lasche hängt senkrecht und pendelt, F-253 Gliederung aus Dokument und Methoden-Vorlagen`

**Description:**
```
- Lasche der Suche (Enrico 01.12. 09:56–10:08): Loch hochkant, Ring läuft senkrecht durch Loch und Öse; eingezogen hängt die Lasche gerade nach unten, herausgezogen 60°; Wechsel als gedämpftes Pendel (linear(), 0,9 s), „Bewegung reduzieren“ ohne Schwung
- Fehler: allgemeine Knopf-Regel der Kopfleiste verschluckte den Übergang der Lasche (schon V228) – stärkere Regel
- F-253 Schritt 4 A: Gliederung aus PDF (Lesezeichen, sonst nummerierte Zeilen; eigener PDF-Leser mit Flate, Objekt-Strömen, ToUnicode), Word (Überschriften) und Markdown einlesen; Vorschlag im Fenster „Gliederung“ prüfen (Übernehmen, Nummer, Titel, Ebene, Blatt mit Vorschlag) und als neue Vorlage anlegen, Rückgängig am Ort (outlineImport.ts)
- F-253 Schritt 4 C: mitgelieferte Methoden-Vorlagen Scrum, Kanban, Hybrid, Phasenorientiert – vorhandene Blätter und Textkapitel mit Leitfragen in eigenen Worten
- Fehler: Kopie der ICB 4.0 verlor beim Laden die Gedankenstützen (parseFormTemplates liest guide)
- „Gliederung“/„Felder“ aus der aufgeklappten Kopfzeile: Leiste klappt zu, Fokus ins Fenster; alte Regeln .tb-center .search entfernt
- Hilfe „Gliederung einer Vorlage“, Handbuch 7.1/10, Lastenheft „Gebaut V229“
- Tests 1242 (88 Dateien), APP_VERSION V229, Live-Projekt V229, Übergabe V229

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4am676v2UaZcpzof3
```
