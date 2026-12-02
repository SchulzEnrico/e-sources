# Übergabe V255 → V256 E-Sources

Stand: 02.12.2026 · Chat V255 · Nächster Chat: **V256 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V256 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V255“**, **F-116** (entschieden V251), **F-260** (fertig V253), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V253_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie dort plus Doc V245 und Doc V247). Stand V255: neueste Kommentare vom 28./29.11. (Docs 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33), alle verarbeitet.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt (Termin Fr 04.12.). Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1 hell und dunkel).
>
> **F-116 (Feierabend-Schalter, Case-Vorlagen)** wird **nach dem 04.12.** gebaut (Datenmodell → Ausblenden überall → Vorlagen). Bis dahin kleine offene Punkte (unten), Funktion vor Design. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178`, `timeout_ms: 180000`; Summe `grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. **Löschen im Projektordner ist gesperrt.** Kein „↔“ o. Ä. in Quelltext-Kommentaren ohne U+FE0E (Test `textzeichen`).
>
> **Browser (eingebauter Browser):** wie V254 (`http://localhost:2910/?test=voll&lang=de`, `setViewportSize({width:1440,height:900})`, `es.projectSplit` `{"mode":"side","view":"risks"}` vor dem Neuladen, Beispiel per `.pj__sample` (`evaluate(click)`), „Live-Projekt E-Sources“ per Knopf). **Rad „Ansicht“:** Reihenfolge ändert sich mit der Nutzung (Optionen per `evaluate` lesen); Fokus + **Home**, dann je **ein** Pfeil, vor jedem Druck neu fokussieren, ≥ 2 s warten, `aria-valuetext` prüfen – nach schweren Ansichten (PSP) wird ein Druck oft verschluckt oder springt zwei Stellen. Das Beispiel „ColorGentlemen“ ist abgeschlossen (nichts anlegbar) – Prüfeinträge auf der Seite „E-Sources“ anlegen (Testmodus speichert nichts). Hell/Dunkel zum Messen: `document.documentElement.dataset.theme`; Farben haben Übergänge – nach dem Umschalten ≥ 0,4 s warten. Am Ende `setViewportSize(null)` und `es.projectSplit` entfernen.
>
> Sonst wie V254: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V255:** **1334** grün (**99** `*.test.ts`), `npx tsc --noEmit -p .` sauber.

## Was in V255 geschah

1. **Docs geprüft:** alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico.
2. **Im Browser geprüft (offen aus V254):** Leerzeilen in **Entscheidungen** (auch ohne eigene Einträge) und in der **Risikomatrix** („◌“ im Feld gleicher W/A). Abgeschlossene Risiken stehen – wie auf ihrer eigenen Seite – nicht in der Matrix; das ist dieselbe Regel, kein Fehler.
3. **Allgemeine Regel – beschriftete Leerstellen:** Unter der Matrix stand ein unbewertetes Risiko der anderen Seite als einzelnes „◌“ ohne Text, wenn die Seite selbst keine unbewerteten hat. Jetzt immer eigener Abschnitt **„Ohne Bewertung, nur auf der anderen Seite: ◌“** (`STEER_TEXT.unratedThere` DE/EN, `.pjs__unratedthere`).
4. **Allgemeine Regel – Spalten nach eigenem Platz, nicht nach Fensterbreite:** In **Entscheidungen** lag auf einer halben Seite die **Rangliste über der Kriterientabelle** (Pfeile und Löschen verdeckt), weil `.dc__body` per `@media (max-width: 900px)` nach der Fensterbreite umbrach. Jetzt `flex-wrap`: Arbeitsfläche `flex: 1 1 480px; min-width: min-content`, Rangliste `flex: 1 0 200px; max-width: 280px` – passt die Tabelle nicht daneben, steht die Rangliste darunter. `.dc__body .dc__scroll { width: 0; min-width: 100% }`: breite Bewertungstabellen rollen in ihrer Spalte, statt die Seite zu verbreitern. **Risiken/Änderungen** (`.pjs__body`, vorher `@media 1100px`) nach derselben Regel (`.pjs__left` 1,4 : 1 mit 480 px, Einzelheiten 280 px). Geprüft: halbe Seite (Kriterien, Bewertung, Matrix) und eine Seite (nebeneinander).
5. **Lesbarkeit gemessen:** Leerkarten im Kanban hell 8,7 : 1 (Text) / 13,8 : 1, dunkel 7,3 : 1; Matrix-Leerstellen hell 8,3 : 1, dunkel 5,4 : 1; neue Beschriftung hell 9,9 : 1, dunkel 9 : 1.
6. APP_VERSION V255, Handbuch Kap. 7 („Halbe Seiten“) + Änderungsverzeichnis, Lastenheft „Gebaut V255“, Live-Projekt V255 (234 F-Punkte, 186 fertig, 18 teilweise, 26 offen).

## Offen

- **Fragen an Enrico (nur mit seiner Antwort):** mit welchem Browser er den Bericht als PDF sichert (falls dort Leerseiten bleiben); Spruch „Bereit, wenn du es bist.“ ändern?
- **Weitere `@media`-Umbrüche in Projektansichten** nach derselben Regel prüfen (auf halber Seite): Layout (`.lay__cols`, 900 px), Inhalt (`.toc__row`, 700 px), Blätter (`.paper__table`, `.pjf__sheet`, 700 px – in V253/V254 auf schmalen Seiten schon geprüft), Projektliste (`.lc__body`, 760 px).
- **Nicht im Browser geprüft:** Leerzeile zwischen eigenen Entscheidungen (beide Seiten mit Entscheidungen; das Beispiel ist abgeschlossen). Logik wie die Liste, Tests grün.
- **Nach dem 04.12.:** F-116 bauen (3 Schritte).

## Prüfliste für Enrico (zusätzlich zu V77–V254, ab 07.12.)

- **Halbe Seite, Entscheidungen:** zwei Seiten nebeneinander, Ansicht „Entscheidungen“, eine Entscheidung öffnen – die Rangliste steht unter der Kriterientabelle, nichts liegt übereinander; im Schritt „Bewertung“ rollt die Tabelle seitlich. Mit einer Seite steht die Rangliste wieder rechts daneben.
- **Halbe Seite, Risiken:** Einzelheiten unter Liste bzw. Matrix; mit einer Seite rechts daneben.
- **Matrix im Vergleich:** Rad „Vergleich“ auf „Unterschiede“ – hat die andere Seite ein Risiko ohne Bewertung, steht unter der Matrix „Ohne Bewertung, nur auf der anderen Seite: ◌“.
