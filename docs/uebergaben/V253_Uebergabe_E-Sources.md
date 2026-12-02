# Übergabe V253 → V254 E-Sources

Stand: 02.12.2026 · Chat V253 · Nächster Chat: **V254 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V254 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **F-260** (Stand V253, jetzt fertig), **F-116** (entschieden V251), **„Gebaut V253“**, **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V252_Uebergabe_E-Sources.md` (30 Docs per `query` ohne `payload`; Kennungen: `grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* V226_* V231_* V234_* | sort -u` plus Doc V245 `2d141367-fad9-4ab4-aa3e-e97179821286` und Doc V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`). Stand V253: neueste Kommentare vom 29.11., alle verarbeitet.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt (Termin Fr 04.12.). Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1 hell und dunkel).
>
> **F-260 ist fertig.** **F-116 (Feierabend-Schalter, Case-Vorlagen)** wird **nach dem 04.12.** gebaut (Datenmodell → Ausblenden überall → Vorlagen). Bis dahin die kleinen offenen Punkte unten, Funktion vor Design. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178`, `timeout_ms: 180000`; Summe `grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. **Löschen im Projektordner ist gesperrt.**
>
> **Browser (eingebauter Browser):** `http://localhost:2910/?test=voll&lang=de`, `setViewportSize({width:1440,height:900})`. Zwei Seiten vor dem Neuladen über `localStorage` `es.projectSplit` (`{"mode":"side","view":"forms"}`). Beispiel per `.pj__sample` (`evaluate(click)`), „Live-Projekt E-Sources“ per Knopf; „Neues Projekt aus …“: Formular `getByRole('form', {name: /Neues Projekt aus/})`, erstes Textfeld = Name. Rad „Ansicht“ per Fokus + **Home** = Gantt. **Achtung:** Der Gerätespeicher für Dokumente (IndexedDB `esource.docs`) ist auch im Testmodus Enricos echter Speicher – Prüfdateien danach wieder löschen (V253 so gemacht). Am Ende `setViewportSize(null)` und Schlüssel entfernen.
>
> Sonst wie V252: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V253:** **1332** grün (**99** `*.test.ts`, `projectCopyMore.test.ts` +1), `npx tsc --noEmit -p .` sauber.

## Was in V253 geschah

1. **Docs geprüft:** alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico.
2. **F-260 fertig – Dokument „Als Kopie“:** Ein auf einen Vorgang gezogenes Dokument wird verknüpft; die Meldung am Ort bietet „Als Kopie“ → `copyDocs` (`projectCopyMore.ts`) legt ein eigenes Dokument des Ziels an (Herkunft `DocFile.copiedFrom`, ohne Fassungen, tritt an die Stelle der Verknüpfung), `ProjectCockpit.doCopy` prüft vorher, ob der Inhalt auf dem Gerät liegt, und kopiert ihn (`getDoc`/`putDoc`, ohne `handle`). Rückgängig allgemein: `CopyUndo.docs`, Inhalt per `delDoc` weg. `doCopy` rechnet jetzt immer mit `wsRef.current` (Aufrufe aus Meldungen kommen später).
3. **Beobachtungen als allgemeine Regeln:** Rückgängig einer Übernahme, die ein Projekt anlegt, führt jede Seite zurück auf die Quelle (`CopyNote.back`, `undoCopy`). Übernehmen-Bedienelemente mit `data-xfer` bleiben in jeder knappen Überlauf-Leiste sichtbar (`Overflow.tsx`, CSS `.xfer__word` knapp ausgeblendet) – Formularkopf „⇄ anhängen · ersetzen“.
4. Hilfe `projectSplit` (DE/EN) ergänzt, Texte `docAsCopy`, `docAsCopyHint`, `copiedDocCopy`, `docNoContent` (DE/EN). APP_VERSION V253, Handbuch Kap. 7 + Änderungsverzeichnis, Lastenheft F-260/„Gebaut V253“, Live-Projekt V253 (234 F-Punkte, 186 fertig, 18 teilweise, 26 offen).
5. Im Browser geprüft (siehe Lastenheft F-260 Stand V253).

## Offen

- **Kleine Punkte:** Leerzeilen „nur in …“ gibt es bisher nur im PSP/Gantt – in Kanban/Risiken/Entscheidungen steht die Anzahl über der Liste. Aus V249: schmale Seiten – „Inhalt“ je Seite verschieden auf-/zugeklappt; Frage Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“ nur mit Enricos Ja. Erklär-Katalog (F-256): Knopf „Als Kopie“ steht nur in einer Meldung – ohne eigenen Eintrag.
- **Nach dem 04.12.:** F-116 bauen (3 Schritte).

## Prüfliste für Enrico (zusätzlich zu V77–V252, ab 07.12.)

- **Dokument als Kopie:** zwei Seiten, rechts ein beschreibbares Projekt im Gantt oder PSP, ein Dokument aus dem Kartenfenster auf einen Vorgang ziehen → Meldung „… verknüpft“ mit „Als Kopie“ → Meldung „… als eigene Kopie …“; das Dokument am Vorgang öffnen, ändern – das Original bleibt gleich; „Rückgängig“ bringt die Verknüpfung zurück.
- **Rückgängig bei „Neues Projekt aus …“:** ein Projekt wählen, das nicht oben in der Liste steht, „⧉ Neues Projekt aus …“, „Anlegen“, dann „Rückgängig“ – die Seite zeigt wieder das Ausgangsprojekt.
- **Formularkopf schmal:** zwei Seiten nebeneinander, Ansicht „Formulare“ – „⇄ anhängen · ersetzen“ steht im Kopf, nicht im „»“.
