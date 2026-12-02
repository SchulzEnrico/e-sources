# Übergabe V259 → V260 E-Sources

Stand: 02.12.2026 · Chat V259 · Nächster Chat: **V260 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V260 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V259“**, **„Gebaut V258“**, **F-116** (entschieden V251), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V253_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie dort plus Doc V245 und Doc V247). Stand V259: neueste Kommentare vom 28./29.11. (Docs 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33), alle verarbeitet; die übrigen 25 Docs ohne Kommentare.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt (Termin Fr 04.12.). Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1 hell und dunkel) mit dem Kontrast-Messer (unten).
>
> **F-116 (Feierabend-Schalter, Case-Vorlagen)** wird **nach dem 04.12.** gebaut (Datenmodell → Ausblenden überall → Vorlagen). Bis dahin kleine offene Punkte (unten), Funktion vor Design. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178`, `timeout_ms: 180000`; Summe `grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. **Löschen im Projektordner ist gesperrt.** Kein „↔“ o. Ä. in Quelltext-Kommentaren ohne U+FE0E (Test `textzeichen`).
>
> **Browser (eingebauter Browser):** wie V257/V258 (`http://localhost:2910/?test=voll&lang=de`, `setViewportSize({width:1440,height:900})`). Arbeitsweise des Desks per Rad `getByRole('slider', {name: 'Arbeitsweise dieses Desks'})` (Home = Notes & Docs, dann Tasks, Projects, End = Sources; nach dem Drehen **Escape**). Ansichtsrad eines Boards: Slider mit `aria-valuetext` „Board …“, Pfeiltaste + **Enter** (Reihenfolge nicht verlässlich – bis zum Ziel drehen und prüfen). Escape schließt kein Pad. Einladung zur Slotmaschine nach 15 s („Später“ per `evaluate(click)`).
>
> **Kontrast-Messer (V258, verfeinert V259):** Skript wie in V258 beschrieben, dazu: (a) Hintergrund-Ebenen **von unten nach oben** mischen (CSS zeichnet die erste Ebene oben); (b) Verlaufs-Ebenen mit eigener Größe unter 24 px bzw. 50 % zählen nicht (Equalizer-Streifen der Stapel-Leiste); (c) Gegenprobe: ein Element mit `#777` auf `#888` muss gefunden werden; (d) `string`-Skripte für `page.evaluate` in `(()=>{ … ; return 1})()` einpacken. Hell/Dunkel per `dataset.theme` + `--accent-ink` (Silber: hell `#5c5e62`, dunkel `#c8ccd6`) und warten, bis alle `CSSTransition` vorbei sind. **Bekannte Fehlwerte (Sichtprüfung genügt):** Glasknöpfe/Räder der Kopfleiste (Chromrand-Verlauf → um 1 : 1, im Bild klar lesbar), Inhalte in zugeklappten Bereichen („+ Freier Tag“ im Steckbrief).
>
> Sonst wie V258: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V259:** **1347** grün (**102** `*.test.ts`, neu `variablen.test.ts`), `npx tsc --noEmit -p .` sauber.

## Was in V259 geschah

1. **Docs geprüft:** alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico.
2. **Messer ausgeweitet** (hell und dunkel, Silber): Desk in allen vier Arbeitsweisen, Probe-Notiz, Task Desk, Kanban mit Probekarte in Board/Tabelle/Kalender/Zeitleiste/Kennzahlen, Cockpit, Uhr/Kalender, Launcher, Einstellungsmenü mit allen acht Untermenüs; Gegenkontrolle Projektliste, PSP, Kanban, Steckbrief. Funde als **allgemeine Regeln**:
   - **Schrift nie per Durchsichtigkeit gedämpft** (`App.css`, 112 Regeln: `opacity` → `color: var(--muted)`): „Entwurf“ 2,5 : 1, „Keine Karten“ 2,95 : 1, Hinweise im Einstellungsmenü 4,2 : 1. Test `zurueckgenommen.test.ts` (`NICHT_SCHRIFT` = erlaubte Fälle: Symbole, Ziehen, Linien, Wasserzeichen, gesperrt, dunkles Glas).
   - **Jede genutzte CSS-Variable ist definiert:** Tabellenkopf des Kanbans auf Hell dunkel mit dunkler Schrift (`--panel-bg` gab es nicht). 13 Variablen beseitigt bzw. definiert (`--ok` hell `#17692e`). Test `variablen.test.ts`.
   - **Schilder in zurückgenommenem Inhalt ohne Tönung:** `--chip-bg` (`:root`), zentrale `--faded`-Regel setzt `--chip-bg: transparent`; bisher nutzt nur `.pj__prio` (Kürzel „P1“, vorher 2,89 : 1) die Variable.
   - **Akzent-Tinte:** Test-Ausnahme auf `.tb-` und `.kcard.is-done .kcard__done` begrenzt; Stern im Task Desk, aktiver Main-Stage-Knopf, aktives Dock-Kürzel → `--accent-ink`.
3. APP_VERSION V259, Handbuch Kap. 11 + Änderungsverzeichnis, Lastenheft „Gebaut V259“, Live-Projekt V259 (234 F-Punkte, 186 fertig, 18 teilweise, 26 offen).

## Offen

- **Fragen an Enrico (nur mit seiner Antwort):** mit welchem Browser er den Bericht als PDF sichert (falls dort Leerseiten bleiben); Spruch „Bereit, wenn du es bist.“ ändern?
- **`--chip-bg` ausweiten (kleiner Punkt):** weitere Schilder mit getönter Fläche (z. B. Zustands-Schilder, Tags, Kalender-Chips) suchen, die in zurückgenommenem Inhalt stehen können, und auf `--chip-bg` umstellen; danach Projektansichten mit abgeschlossenen Projekten/erledigten Einträgen nachmessen.
- **Noch nicht gemessen:** Eisenhower-Matrix mit Karten, To-do-Liste mit Einträgen, Kartenfenster, Dialoge der Einstellungs-Untermenüs (nur die Menüs selbst gemessen), Retro-Designs (`--muted`/`--faded` und `--ok` dort nicht im Browser geprüft; `--danger-text` ist nur für Dunkel/Hell definiert).
- **Nicht im Browser auslösbar:** Rückdreh-Regel des Rads (V257) – nur Logik und Konstante getestet.
- **Nach dem 04.12.:** F-116 bauen (3 Schritte).

## Prüfliste für Enrico (zusätzlich zu V77–V258, ab 07.12.)

- **Heller Modus, Task Desk → Kanban-Board → Ansicht „Tabelle“:** Spaltennamen (Karte, Spalte, Tags …) im hellen Kopf gut lesbar.
- **Notizliste mit ungespeicherter Notiz:** Schild „Entwurf“ und „offen“ gut lesbar (hell und dunkel).
- **Kanban leer:** „Keine Karten“ grau, aber gut lesbar.
- **Einstellungsmenü (Zahnrad):** graue Hinweiszeilen unter den Einträgen gut lesbar.
- **Projektliste mit abgeschlossenem Projekt (z. B. ColorGentlemen), dunkel:** Kürzel „P1“ nur umrandet, gut lesbar.
- **Allgemein:** Nebentexte wirken etwas kräftiger als vorher (grau statt durchsichtig) – Bescheid geben, falls irgendwo zu kräftig.
