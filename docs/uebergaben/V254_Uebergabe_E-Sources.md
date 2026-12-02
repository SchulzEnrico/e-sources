# Übergabe V254 → V255 E-Sources

Stand: 02.12.2026 · Chat V254 · Nächster Chat: **V255 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V255 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V254“**, **F-116** (entschieden V251), **F-260** (fertig V253), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V253_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie dort plus Doc V245 und Doc V247). Stand V254: neueste Kommentare vom 28./29.11., alle verarbeitet.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt (Termin Fr 04.12.). Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1 hell und dunkel).
>
> **F-116 (Feierabend-Schalter, Case-Vorlagen)** wird **nach dem 04.12.** gebaut (Datenmodell → Ausblenden überall → Vorlagen). Bis dahin die kleinen offenen Punkte unten, Funktion vor Design. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178`, `timeout_ms: 180000`; Summe `grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. **Löschen im Projektordner ist gesperrt.** Kein „↔“ o. Ä. in Quelltext-Kommentaren ohne U+FE0E (Test `textzeichen`).
>
> **Browser (eingebauter Browser):** wie V253 (`http://localhost:2910/?test=voll&lang=de`, `setViewportSize({width:1440,height:900})`, `es.projectSplit` vor dem Neuladen, Beispiel per `.pj__sample`, „Live-Projekt E-Sources“ per Knopf). **Neu V254:** Das Rad „Ansicht“ springt im Test bei schnellen Pfeiltasten oft zwei Stellen (Dreh-Animation läuft im verdeckten Browser nicht zu Ende, `aim` bleibt stehen) – Ansicht per Fokus + **Home** (Gantt), dann ArrowDown mit ≥ 1,3 s Pause und `aria-valuetext` prüfen; vermutlich nur Testgerät, kein Fehler. Zum Kanban-Vergleich im Testmodus auf beiden Seiten „Kanban-Board anlegen“. Am Ende `setViewportSize(null)` und `es.projectSplit` entfernen.
>
> Sonst wie V253: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V254:** **1334** grün (**99** `*.test.ts`, `projectCompare.test.ts` +2), `npx tsc --noEmit -p .` sauber.

## Was in V254 geschah

1. **Docs geprüft:** alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico.
2. **Leerzeile „nur in …“ überall an der passenden Stelle** (eine Regel wie PSP/Gantt): `listGhosts`, `boardGhosts`, `colGhosts` in `projectCompare.ts`; `cmpList` (`ProjectCopyBridge.tsx`) liefert `items`/`ghostText`. Risiken/Änderungen (Tabelle; auch wenn die Seite selbst keine Einträge hat), Risikomatrix (gestricheltes „◌“ im Feld gleicher W/A), Entscheidungen, Kanban (gestrichelte Karten in der Spalte gleichen Namens bzw. gleicher Bedeutung; folgen den Regeln echter Karten, erledigte im Modus „Offen“ eingeklappt). Sammelzeile nur noch für Vorgänge ohne Platz; `OWN_COMPARE` um `kanban` erweitert, Zeile auch im Kanban ohne Board.
3. **„Inhalt“ über schmalen Blättern beginnt zugeklappt** (`ContentsRail`) – beide Seiten beginnen gleich hoch.
4. **Erklär-Katalog:** `pjAsCopy` (DE/EN), `pjGhost` für alle Leerzeilen.
5. APP_VERSION V254, Handbuch Kap. 7 (Leerzeilen, Inhalt) + Änderungsverzeichnis, Lastenheft „Gebaut V254“, Live-Projekt V254 (234 F-Punkte, 186 fertig, 18 teilweise, 26 offen).
6. Im Browser geprüft (siehe Lastenheft „Gebaut V254“), Lesbarkeit ≈ 7 : 1 (dunkel).

## Offen

- **Fragen an Enrico (nur mit seiner Antwort):** mit welchem Browser er den Bericht als PDF sichert (falls dort Leerseiten bleiben); Spruch „Bereit, wenn du es bist.“ ändern?
- **Ungeprüft im Browser:** Leerzeilen in Entscheidungen und in der Risikomatrix (Testpaar hatte dort keine passenden Einträge; Logik wie Liste, Tests grün). Lesbarkeit der Leerkarten im hellen Modus kurz nachsehen.
- **Nach dem 04.12.:** F-116 bauen (3 Schritte).

## Prüfliste für Enrico (zusätzlich zu V77–V253, ab 07.12.)

- **Leerzeilen überall:** zwei Seiten, Rad „Vergleich“ auf „Unterschiede“, „Koppeln“ – in Risiken, Änderungen, Entscheidungen und im Kanban stehen Einträge der anderen Seite gestrichelt „◌ … – nur in „…““ an ihrer Stelle; in der Risikomatrix als „◌“ im passenden Feld; im Kanban erledigte nur, wenn „Alle“ gezeigt wird.
- **Schmale Seiten:** zwei Seiten übereinander bzw. schmal, Ansicht „Formulare“ – „▸ Inhalt · Kapitel“ ist auf beiden Seiten zugeklappt, die Blätter beginnen gleich hoch.
