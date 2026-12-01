# Übergabe V252 → V253 E-Sources

Stand: 01.12.2026 · Chat V252 · Nächster Chat: **V253 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V253 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **F-260** (Stand V252), **F-116** (entschieden V251), **„Gebaut V252“**, **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V249_Uebergabe_E-Sources.md` (30 Docs per `query` ohne `payload`, Kennungen per `grep` wie in `V243_Uebergabe_E-Sources.md` plus Doc V245 `2d141367-fad9-4ab4-aa3e-e97179821286` und Doc V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`). Stand V252: neueste Kommentare vom 29.11., alle verarbeitet; Doc V218 beantwortet.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt (Termin Fr 04.12.). Grundsatz: **jede Korrektur als allgemeine Regel**, nie für eine einzelne Ansicht; **Lesbarkeit prüfen** (≥ 4,5 : 1 hell und dunkel; Farben in `color(srgb …)` beim Messen mit 255 malnehmen).
>
> **F-260 ist bis auf „Dokument als Kopie“ fertig** (Schritte 1–5). Kleine offene Punkte siehe unten. **F-116 (Feierabend-Schalter, Case-Vorlagen)** wird **nach dem 04.12.** gebaut, Reihenfolge wie im Lastenheft (Datenmodell → Ausblenden überall → Vorlagen). Bis dahin: Beobachtungen unten abarbeiten, Funktion vor Design. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178`, `timeout_ms: 180000`. Englisch-Lücken je Gruppe: kleines Skript `miss.js` gegen `$HOME/vt2/out/terms.js` und `terms.en.js` (Schlüssel rekursiv vergleichen). **Löschen im Projektordner ist gesperrt.**
>
> **Browser:** `http://localhost:2910/?test=voll&lang=de`, `setViewportSize({width:1440,height:900})`. Ansichten vor dem Neuladen über `localStorage` (`esource.projectView.v1`, `es.projectSplit` mit `mode`, `view`, `cmp`, `link`). Danach `.pj__sample` per `evaluate(click)`, im Steckbrief „Neues Projekt aus …“ (Formular per `getByRole('form', {name: /Neues Projekt aus/})`, Felder `exact: true`). Rad „Seiten“ per Fokus + Pfeil; Rad „Ansicht“ per Fokus + **Home** = Gantt (1 von 14), End = Backlog, Reihenfolge: Gantt, Risiken, Formulare, Netzplan, Entscheidungen, PSP, Steckbrief, Kanban, Ressourcen, Änderungen, Meldungen, Layout, Inhalt, Backlog; je Schritt ~2,3 s warten. Am Ende `setViewportSize(null)` und beide Schlüssel entfernen.
>
> Sonst wie V251: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V252:** **1331** grün (**99** `*.test.ts`, neu `projectCompare.test.ts` mit 3 Fällen, `projectCopyMore.test.ts` +1), `npx tsc --noEmit -p .` sauber.

## Was in V252 geschah

1. **Docs geprüft:** alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico in diesem Chat.
2. **F-260 Schritt 4 fertig:** `workspace/projectCompare.ts` (`compareBy`, `compareSteer`, `compareDecisions`, `ghostSlots`, `withGhosts`); **Leerzeile „◌ … nur in …“ an der passenden Stelle** im PSP und Gantt (`GhostRow` in `ProjectPsp.tsx`, Gantt-Diagramm mit Platz je Zeile `vis`), Sammelzeile `pj2__only` nur noch in Ansichten ohne eigenen Vergleich (`OWN_COMPARE`); **Vergleich in Kanban** (`KanbanSheet` `cmpCard`), **Risiken/Änderungen** (`ProjectSteer`, auch Matrix), **Entscheidungen** (`ProjectDecisions`), Werte im Tooltip in Worten (`cmpAttrs(…, show)`, `cmpList`); **Koppeln im Gantt mit gleicher Zeitachse ab Projektstart** (`AxisCtx`, `joinAxes` in `ProjectCopyBridge.tsx`, Projektwochen W1 …, Hinweis `.pj2__axis`), waagerechter Gleichlauf.
3. **Nebenbei behoben (allgemeine Regeln):** `shiftProject` verschiebt Phasen mit (Phasen von „Neues Projekt aus …“ standen auf alten Daten, der gekoppelte Gantt reichte dadurch Jahre zurück); Gantt-Tabellenzeilen genau `--gt-row` hoch (vorher 29,5 statt 28 px durch `.pc__table th[scope='row']` – Balken liefen je Zeile 1,5 px weg, nach 20 Zeilen 24 px).
4. **F-260 Schritt 5:** Hilfe `projectSplit`, Erklär-Katalog `pjSplitOpen` … `pjAxis`, Tour „Projekte“ +3 Schritte (`split`, `copy`, `compare`), Englisch für ganz `PROJECT_SPLIT_TEXT` (in `lang.test.ts` als fertig übersetzt), Symbol `projectSplit: 'copy'`.
5. Im Browser geprüft (siehe Lastenheft F-260 Stand V252). APP_VERSION V252, Handbuch Kap. 7 + Änderungsverzeichnis, Lastenheft F-260/„Gebaut V252“, Live-Projekt V252 (234 F-Punkte, 185 fertig, 19 teilweise, 26 offen).

## Offen

- **F-260 Rest:** Dokument „Als Kopie“ im ⋮ (Inhalt im Gerätespeicher).
- **Beobachtungen:** Nach „Rückgängig“ bei „Neues Projekt aus …“ springt die erste Seite auf das erste Projekt der Liste statt zurück auf die Quelle. „Formular übernehmen“ landet bei schmalem Formularkopf im Überlauf-Menü (≡). Leerzeilen „nur in …“ gibt es bisher nur im PSP/Gantt – in Kanban/Risiken/Entscheidungen steht die Anzahl über der Liste. Aus V249: schmale Seiten – „Inhalt“ je Seite verschieden auf-/zugeklappt; Frage Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“ nur mit Enricos Ja.
- **Nach dem 04.12.:** F-116 bauen (3 Schritte).

## Prüfliste für Enrico (zusätzlich zu V77–V251, ab 07.12.)

- **Leerzeile „nur in …“:** zwei Seiten, Rad „Vergleich“ auf „Unterschiede“, links ein Projekt aus „Neues Projekt aus …“, rechts das Original mit einem zusätzlichen Vorgang – links steht „◌ … nur in …“ genau an seiner Stelle (PSP und Gantt); Zweig zuklappen blendet sie mit aus.
- **Gekoppelter Gantt:** „Koppeln“, Ansicht Gantt – beide Balken beginnen an derselben Stelle, Zeitachse W1, W2 …, waagerecht scrollen folgt.
- **Vergleich in weiteren Ansichten:** Kanban (Rahmen und „=“/„≠“ an Karten), Risiken (Liste und Matrix; Tooltip z. B. „Ursache: …“), Änderungen, Entscheidungen.
- **Gantt:** lange Projekte – die Balken stehen auch unten genau in ihrer Zeile.
- **Hilfe/Tour:** Suche „Vergleichen“ bzw. „zwei Projekte“; Tour „Projekte“ mit den Schritten „Zwei Projekte nebeneinander“, „Übernehmen“, „Vergleichen und Koppeln“; Rechtsklick-Erklärung („Was ist das?“) an Rad „Vergleich“, „Koppeln“, Leerzeile.
