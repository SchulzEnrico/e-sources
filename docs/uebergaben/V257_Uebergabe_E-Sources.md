# Übergabe V257 → V258 E-Sources

Stand: 02.12.2026 · Chat V257 · Nächster Chat: **V258 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V258 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V257“**, **F-116** (entschieden V251), **F-260** (fertig V253), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V253_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie dort plus Doc V245 und Doc V247). Stand V257: neueste Kommentare vom 28./29.11. (Docs 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33), alle verarbeitet.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt (Termin Fr 04.12.). Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1 hell und dunkel).
>
> **F-116 (Feierabend-Schalter, Case-Vorlagen)** wird **nach dem 04.12.** gebaut (Datenmodell → Ausblenden überall → Vorlagen). Bis dahin kleine offene Punkte (unten), Funktion vor Design. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178`, `timeout_ms: 180000`; Summe `grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. **Löschen im Projektordner ist gesperrt.** Kein „↔“ o. Ä. in Quelltext-Kommentaren ohne U+FE0E (Test `textzeichen`).
>
> **Browser (eingebauter Browser):** wie V256 (`http://localhost:2910/?test=voll&lang=de`, `setViewportSize({width:1440,height:900})`, `es.projectSplit` z. B. `{"mode":"side","view":"decide"}` vor dem Neuladen; Ansichts-Schlüssel: gantt, risks, forms, net, psp, kanban, decide, brief, res, feedback, changes, layout, backlog, toc). Nach dem Neuladen **Escape** (Begrüßung „Guten Tag“ verdeckt sonst Knöpfe), Beispiel per `.pj__sample` (`evaluate(click)`), „Live-Projekt E-Sources“ und „+ Projekt“ per `evaluate` (Knopftext suchen). **Drittes, bearbeitbares Projekt:** Formular `getByRole('form', {name: 'Neues Projekt anlegen'})` › `getByRole('textbox', {name: 'Name', exact: true})` › „Anlegen“. **Rad „Ansicht“:** Namen per `.mwheel__name` **`textContent`** lesen (nicht innerText), dann Fokus + **Home** und je ein Pfeil rechts mit 2 s Pause bis `aria-valuenow` passt. Verdeckte Knöpfe (Kopf-Überlauf „4“, z. B. „+ Entscheidung“ = `button.help__run[aria-expanded]`, `.pjf__outlinebtn`) per `evaluate(click)`. Am Ende `setViewportSize(null)` und `es.projectSplit` entfernen.
>
> Sonst wie V256: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V257:** **1334** grün (**99** `*.test.ts`), `npx tsc --noEmit -p .` sauber.

## Was in V257 geschah

1. **Docs geprüft:** alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico.
2. **Offene Prüfpunkte aus V256 im Browser erledigt:** Leerzeile zwischen eigenen Entscheidungen auf beiden Seiten (Kontrast 9,0 / 9,9 : 1); Gliederung im Bearbeiten-Modus und Vorschlag aus einem Dokument (`.oli`) auf halber Seite ohne Überstand. Gerätespeicher `esource.docs` danach ohne Prüfdatei.
3. **Gefunden und als allgemeine Regeln gebaut:**
   - **Umschalt-Rad zeigt nie eine Wahl, die nicht gilt** (`ModeWheel.tsx`, `BACK_MS` in `modeWheel.ts`): nimmt die Anwendung den Wert nicht an, dreht das Rad nach 250 ms auf den geltenden zurück.
   - **Dasselbe Projekt nie auf beiden Seiten** (`ProjectCockpit.tsx`): Rad der zweiten Seite ohne das Projekt der ersten; wählt die erste Seite das Projekt der zweiten (jeder Weg), tauschen die Seiten mit Meldung. ⇄ setzt die Merker selbst und meldet nur einmal.
4. APP_VERSION V257, Handbuch Kap. 7 und 12 + Änderungsverzeichnis, Lastenheft „Gebaut V257“, Live-Projekt V257 (234 F-Punkte, 186 fertig, 18 teilweise, 26 offen).

## Offen

- **Fragen an Enrico (nur mit seiner Antwort):** mit welchem Browser er den Bericht als PDF sichert (falls dort Leerseiten bleiben); Spruch „Bereit, wenn du es bist.“ ändern?
- **Nicht im Browser auslösbar:** die Rückdreh-Regel des Rads (kein Rad lehnt zurzeit eine angebotene Wahl ab) – nur Logik und Konstante getestet.
- **Nach dem 04.12.:** F-116 bauen (3 Schritte).

## Prüfliste für Enrico (zusätzlich zu V77–V256, ab 07.12.)

- **Zwei Seiten, Rad „Projekt“ rechts:** das Projekt der linken Seite steht nicht zur Wahl.
- **Zwei Seiten, links das Projekt von rechts wählen** (Rad, Projektliste oder Suche): Die Seiten tauschen, dein vorheriges Projekt steht rechts, links die Meldung „Getauscht: …“.
- **⇄ Seiten tauschen:** weiterhin genau eine Meldung.
