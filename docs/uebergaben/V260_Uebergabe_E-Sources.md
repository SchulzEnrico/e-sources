# Übergabe V260 → V261 E-Sources

Stand: 02.12.2026 · Chat V260 · Nächster Chat: **V261 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V261 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V260“**, **„Gebaut V259“**, **F-116** (entschieden V251), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V253_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie dort plus Doc V245 und Doc V247). Stand V260: neueste Kommentare vom 28./29.11. (Docs 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33), alle verarbeitet; die übrigen 25 ohne Kommentare.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt (Termin Fr 04.12.). Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1) mit dem Kontrast-Messer (unten).
>
> **F-116 (Feierabend-Schalter, Case-Vorlagen)** wird **nach dem 04.12.** gebaut (Datenmodell → Ausblenden überall → Vorlagen). Bis dahin kleine offene Punkte (unten), Funktion vor Design. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178`, `timeout_ms: 180000`; Summe `grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. **Löschen im Projektordner ist gesperrt.** Kein „↔“ o. Ä. in Quelltext-Kommentaren ohne U+FE0E.
>
> **Browser (eingebauter Browser):** wie V259 (`http://localhost:2910/?test=voll&lang=de`, `setViewportSize({width:1440,height:900})`, Rad „Arbeitsweise dieses Desks“: Home = Notes & Docs, dann Tasks, Projects, End = Sources; danach Escape).
>
> **Kontrast-Messer jetzt als Datei** `web/scripts/kontrastMesser.js` (nicht Teil der App): im Browser `page.evaluate` mit `(async()=>{ const m = await import('/scripts/kontrastMesser.js'); await m.darstellung('light'); return m.messen(document.querySelector('main')); })()`. `darstellung(theme, akzent='#c8ccd6')` schaltet wie die App (Akzent, `--on-accent`, `--accent-ink`, `--muted-chip`/`--faded-chip`) – geht auch für alle 13 Retro-Designs. Versteht `color(srgb …)` (vorher übersehen!), Flächen aus `::before`/`::after`, überspringt sr-only und Unsichtbares. **Achtung:** Eine Änderung an der Messer-Datei lädt die Seite neu (Testdaten weg).
>
> Sonst wie V259: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V260:** **1355** grün (**103** `*.test.ts`, neu `akzentflaeche.test.ts`), `npx tsc --noEmit -p .` sauber.

## Was in V260 geschah

1. **Docs geprüft:** alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico.
2. **Gemessen** (hell, dunkel, dazu Board in allen 13 Retro-Designs): To-do-Liste mit erledigtem Eintrag, Eisenhower-Matrix mit Karten (auch Maus darüber), Kartenfenster mit Checkliste und Tag, Kanban Board/Tabelle/Kalender/Zeitleiste/Kennzahlen, Projektliste ColorGentlemen. Funde als **allgemeine Regeln**:
   - Schrift auf Akzentfläche ≥ 50 % → `--on-accent` (Pad-Reiter-Anzahl Silber 1,6–1,9 : 1; 8 Stellen). Test `akzentflaeche`.
   - Stern-Kennzeichen → `--star` (hell `#7a5a00`, vorher 1,2 : 1).
   - `--faded` hell `#4f4f58` (graue Zeile 4,3 : 1).
   - Schilder: `--chip-a` statt `--chip-bg` (Faktor der Tönung, 0 in Zurückgenommenem); `.sign` ohne opacity (war aus dem Test ausgenommen). Liste `SCHILDER` in `zurueckgenommen.test.ts`.
   - Chip-Ton (Kartenfenster, offene Notiz) und Kartenfläche `.kcard`: App rechnet `--muted-chip`/`--faded-chip` (`look.ts`: `chipToneInk`, `cardGrounds`) – Silber dunkel vorher 3,4 bzw. 2,5 : 1.
   - `tagInk` (Tags, Spaltenfarben, Titelbilder) nach WCAG-Kontrast, sonst Schwarz (Grün mit Weiß 3,2 : 1).
   - Auswahlflächen `.is-sel` (9 Selektoren, Test prüft Vollständigkeit): Erledigtes nimmt `--muted-sel` (Projektliste 3,75 : 1).
3. APP_VERSION V260, Handbuch Kap. 11 + Änderungsverzeichnis, Lastenheft „Gebaut V260“, Live-Projekt V260 (234 F-Punkte, 186 fertig, 18 teilweise, 26 offen).

## Offen

- **Projektliste nach der Auswahl-Regel nicht nachgemessen** (Chat musste vor dem Messen schließen) – zuerst: Projects, `.pj__sample`, `messe` hell/dunkel + Retro. Danach PSP, Gantt, Kanban, Steckbrief, Entscheidungen, Risiken mit neuem Messer (color()-Fix!) nachmessen, ebenso Desk/Notizen/Cockpit/Einstellungen aus V259.
- **Kartenfenster und Matrix in Retro-Designs** noch nicht gemessen (nur Board).
- `ktag--plain` (Tag ohne Farbe) in erledigter Karte nicht im Browser erzeugt – nur per Regel abgedeckt.
- Erledigte Karten auf dunklem Silber: Schrift jetzt fast so hell wie offene (Unterschied über Durchstreichen/Haken) – Enrico fragen, ob ihm das reicht.
- Panel-eigene Akzentfarbe (`PanelFrame` tint) rechnet `--muted-chip` nicht neu – nur falls dort ein Chip-Ton/Karte steht.
- **Fragen an Enrico (nur mit seiner Antwort):** Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“ ändern?
- **Nach dem 04.12.:** F-116 bauen (3 Schritte).

## Prüfliste für Enrico (zusätzlich zu V77–V259, ab 07.12.)

- **Pad-Reiter mit Einträgen (Silber):** die kleine Zahl neben dem Namen dunkel auf hellem Grund, gut lesbar; im hellen Modus der Stern dunkelgold.
- **Kanban/Kartenfenster:** grüner Tag hat dunkle Schrift; im Kartenfenster (dunkel) „Zustand“, „wichtig“, „Wann?“, „Gespeichert“ gut lesbar.
- **Erledigte Karte (dunkel):** Titel hell, durchgestrichen; Zeichen „wichtig/dringend“ nur umrandet – reicht dir der Unterschied zu offenen Karten?
- **Projektliste, abgeschlossenes Projekt ausgewählt (dunkel):** „abgeschlossen“ und „P1“ gut lesbar.
- **To-do-Liste hell:** erledigter Eintrag grau, aber gut lesbar.
