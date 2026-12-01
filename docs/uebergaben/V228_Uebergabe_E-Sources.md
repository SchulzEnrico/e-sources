# Übergabe V228 → V229 E-Sources

Stand: 01.12.2026 · Chat V228 · Nächster Chat: **V229 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V229 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V228“**, **F-253**, **F-232**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste wie in `V222_Uebergabe_E-Sources.md`, dazu Doc V223–V226). **Zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare prüfen** (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86`, `export` markdown, Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf neue Kommentare (Abfrage je Doc `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`; alle bisherigen Einträge sind vom 28./29.11.; Kennungen per `grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|artifact/[A-Za-z0-9]{20,24}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* V226_* | sed 's#artifact/##' | sort -u` – 54 Kennungen, Doc-Slugs und Link-Slugs gemischt). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.**
>
> **Erstes Paket V229 – Neue Wünsche von Enrico gehen vor.** Zuerst Enricos Rückmeldung zur Such-Lasche abwarten bzw. erfragen (Größe 80 × 18 px, wie weit sie ruhend herausschaut – `--tab-rest` 66 px, Winkel 36°). Dann **F-253 Schritt 4 A** (Gliederung aus PDF/Word/Markdown einlesen: Kapitel an Nummern und Überschriften erkennen, Vorschlag als neue Vorlage, Zuordnung zu Blättern per Hand – Leser `officeXml.ts` und PDF-Text gibt es) und **4 C** (mitgelieferte Methoden-Vorlagen Scrum, Kanban, hybrid, phasenorientiert – nur Struktur und eigene Worte, keine Texte der Standards). Schritt 5 (Report-Blätter Befund 2/3, Verzeichnisse) in der Testphase ab 07.12. Termin Fr 04.12. F-116 erst nach dem 04.12.
>
> Sonst wie V228: Funktion vor Design; Enricos Daten nicht verändern (nur http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900, nicht auf „Bericht“ klicken, keine localStorage-Schlüssel); **vor dem Speichern unter `web/src` fragen, ob Enrico in seiner App arbeitet**; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**); Handbuch mitführen; Dashboards wie V127; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. `xmlLite.ts` gehört MS Project, der Office-Leser heißt `officeXml.ts`. Gesamtkonzept Design und Accessibility mitdenken – **alles auf einer Mitte** (Enrico 09:46). Enrico arbeitet auch an 27" und 49". Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; VM ist nach jedem Chat leer). Tests V228: **1228** grün (**86** `*.test.ts`). `npx tsc --noEmit -p .` sauber. Eingebauter Browser: Viewport per `setViewportSize`; Mitte messen gegen `.toolbar` (Uhr `.tb-clock__faces`, Feld `.search-tab .search__input`, leeres Sheet `.pad .ppick__bar`). Note Desk im Testmodus: Rad „Arbeitsweise“ fokussieren, Pfeil runter + Enter bis „Notes“.

## Was in V228 gebaut wurde

1. **Suche zum Herausziehen** (Enrico 09:20–09:46, Vorlage „Remove before flight“-Anhänger): Das Suchfeld steckt in der Kopfleiste; mittig darunter hängt am rechten Feldende über Öse und Spaltring eine rote Lasche „PULL TO SEARCH“ (gewebt, gestickte Kante, 80 × 18 px, Ende nach unten rechts). Ziehen, Klick, Hovern, Tab + Enter, Strg/⌘+K, „/“ holen das Feld mittig heraus; Esc-Kette schiebt zurück, Fokus auf die Lasche. Uhr dadurch bei jeder Breite genau mittig.
2. **„… suchen“ und „Im Cockpit …“ aus „New“** (Enrico: „Beide raus“).
3. **Alles auf einer Mitte:** ES-Zeichen und Leiste „Art · Vorhandenes“ eines leeren Sheets richten sich an der Mitte des Pads aus (`useCenterOnPad`).
4. **F-253 Schritt 4 B:** Vorlage als Datei sichern und einlesen (Fenster „Gliederung“ unten).
5. **PDF zu Doc V225** aus dem aktuellen Doc erneuert (`docs/Arbeitspakete/F-232_V225_ICB4_Blaetter_gegen_Report.pdf`).
6. Hilfe, Touren, Handbuch (2, 7.1, 10, Änderungsverzeichnis), Lastenheft „Gebaut V228“ und F-253-Stand, APP_VERSION V228, Live-Projekt V228.

## Offen

- Enricos Rückmeldung zur Lasche (Größe, Herausschauen).
- F-253 Schritte 4 A, 4 C, 5, 6.
- Kopfleiste: Die Uhr steht mittig, die Gruppe drumherum ist nicht symmetrisch (links weniger Elemente als rechts) – nur falls Enrico das meint.
- Aus V226/V227: Fokus nach „Schließen“ im Fenster „Gliederung“; Abgleich-Fenster Link „Schlüssel-Seite“; Vorschläge Englisch NF-04, Kanban bei 5120 px; Doc V224 Nachtrag SN6; F-252 VoiceOver ab 07.12.; F-230, F-251, F-116, F-189, F-200, F-209, F-207, iCloud-Ablage, Desktop-App. Alte CSS-Regeln `.tb-center .search` (greifen nicht mehr) bei Gelegenheit entfernen.

## Prüfliste für Enrico (zusätzlich zu V77–V227, ab 07.12.)

- **Lasche** bei 1440, 1920, 27" und 49": ruhend nur das Ende sichtbar; ziehen, klicken, Maus darüber, Tab + Enter, Strg/⌘+K, „/“; Feld mittig, Lasche am rechten Ende mit Ring durch die Öse; Esc dreimal; Maus über ein Portal → Feld gleitet zurück; „Bewegung reduzieren“; Kontrast-Modus; iPad: Antippen.
- **New:** keine „… suchen“- und „Im Cockpit …“-Einträge mehr.
- **Leeres Sheet** im Note Desk mit Notizliste: Zeichen und Leiste unter der Uhr, nie unter der Liste; schmales Pad.
- **Gliederung:** „Als Datei sichern …“ (Download), Datei bei eigener Vorlage wieder „Vorlage einlesen …“, Name mit „(2)“, Rückgängig; kaputte Datei → Meldung am Ort.

## Commit-Text V228 (e-sources)

**Summary:** `V228: Suche zum Herausziehen mit roter Lasche, alles auf einer Mitte, F-253 Vorlage als Datei`

**Description:**
```
- Suche (Enrico 01.12. 09:20–09:46): Feld steckt in der Kopfleiste, rote Lasche „PULL TO SEARCH“ wie ein „Remove before flight“-Anhänger hängt mit Spaltring an der Öse am rechten Feldende; Ziehen, Klick, Hovern, Tab+Enter, Strg/⌘+K oder / holen das Feld mittig heraus, Esc schiebt es zurück (Fokus auf die Lasche); reduzierte Bewegung und Kontrastmodus beachtet
- Uhr dadurch bei 1440–5120 px genau mittig; Touren zeigen auf die Lasche
- Rad „New“: alle „… suchen“ und „Im Cockpit …“ entfernt (Enrico: „Beide raus“)
- Leeres Sheet: ES-Zeichen und Leiste „Art · Vorhandenes“ unter der Mitte des Pads (useCenterOnPad), nie unter der Notizliste
- F-253 Schritt 4 B: Vorlage als JSON-Datei sichern und einlesen im Fenster „Gliederung“ (neue Kennung, freier Name, Rückgängig am Ort)
- Hilfe „Suchen“, „Rad New“, „Gliederung einer Vorlage“, Handbuch 2/7.1/10, Lastenheft „Gebaut V228“
- Tests 1228 (86 Dateien), APP_VERSION V228, Live-Projekt V228, Übergabe V228

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q46KZAexd2AQL797os
```
