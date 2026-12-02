# Übergabe V256 → V257 E-Sources

Stand: 02.12.2026 · Chat V256 · Nächster Chat: **V257 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V257 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V256“**, **F-116** (entschieden V251), **F-260** (fertig V253), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V253_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie dort plus Doc V245 und Doc V247). Stand V256: neueste Kommentare vom 28./29.11. (Docs 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33), alle verarbeitet.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt (Termin Fr 04.12.). Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1 hell und dunkel).
>
> **F-116 (Feierabend-Schalter, Case-Vorlagen)** wird **nach dem 04.12.** gebaut (Datenmodell → Ausblenden überall → Vorlagen). Bis dahin kleine offene Punkte (unten), Funktion vor Design. Die Fensterbreiten-Umbrüche in Projektansichten sind seit V256 vollständig auf eigenen Platz umgestellt (`@container`). **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178`, `timeout_ms: 180000`; Summe `grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. **Löschen im Projektordner ist gesperrt.** Kein „↔“ o. Ä. in Quelltext-Kommentaren ohne U+FE0E (Test `textzeichen`).
>
> **Browser (eingebauter Browser):** wie V254 (`http://localhost:2910/?test=voll&lang=de`, `setViewportSize({width:1440,height:900})`, `es.projectSplit` `{"mode":"side","view":"risks"}` vor dem Neuladen, Beispiel per `.pj__sample` (`evaluate(click)`), „Live-Projekt E-Sources“ per Knopf). **Rad „Ansicht“:** Reihenfolge ändert sich mit der Nutzung (Optionen per `evaluate` lesen); Fokus + **Home**, dann je **ein** Pfeil, vor jedem Druck neu fokussieren, ≥ 2 s warten, `aria-valuetext` prüfen – nach schweren Ansichten (PSP) wird ein Druck oft verschluckt oder springt zwei Stellen. Das Beispiel „ColorGentlemen“ ist abgeschlossen (nichts anlegbar) – Prüfeinträge auf der Seite „E-Sources“ anlegen (Testmodus speichert nichts). Hell/Dunkel zum Messen: `document.documentElement.dataset.theme`; Farben haben Übergänge – nach dem Umschalten ≥ 0,4 s warten. Am Ende `setViewportSize(null)` und `es.projectSplit` entfernen.
>
> **Browser zusätzlich (V256):** Zwei Seiten entstehen erst mit zwei Projekten (Beispiel + „Live-Projekt E-Sources“); eine Seite über das Rad `.mwheel[data-at="side"]` (Home = „1 Seite“), zurück per Pfeil. `setViewportSize` über ca. 1600 px wird vom Bereich gedeckelt – breitere Fälle per `element.style.width` erzwingen und messen. Cockpit: Rad „Ansicht im Cockpit“ › „Layouts“; Schließen per Escape.
>
> Sonst wie V254: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V256:** **1334** grün (**99** `*.test.ts`), `npx tsc --noEmit -p .` sauber.

## Was in V256 geschah

1. **Docs geprüft:** alle 30 ohne neue Kommentare (neueste vom 28./29.11.). Keine Rückmeldung von Enrico.
2. **Allgemeine Regel aus V255 auf alle übrigen Projektansichten ausgedehnt – Umbruch nach eigenem Platz (`@container`) statt nach Fensterbreite (`@media`):**
   - **Layout** (`.lay`, Container `lay`, 860 px): Vorschau unter den Regeln. Vorher stand sie auf einer halben Seite nur ca. 200 px breit daneben.
   - **Inhalt** (`.toc`, 560 px): Kennung und Einträge in der zweiten Zeile.
   - **Blätter** (`.paper`, Inhaltsbreite 460 px; `.paper__table`, `.pjf__sheet > thead`): Beschriftung und Feld untereinander erst, wenn das Blatt selbst schmal ist. `.paper.lay__paper` ohne Container – die Vorschau der Layout-Vorlage zeigt immer das Druckbild. Im Druck bleibt A4 zweispaltig.
   - **Gliederung** (`.ol`, `.oli`, 760 px): kompakte Zeilen ohne Spaltenkopf – auf halber Seite stand die 7-spaltige Zeile vorher über.
   - **Cockpit „Layouts“** (`.lc`, 620 px): Vorschau und Slot-Knöpfe untereinander, Trenner weg.
3. **Im Browser gemessen** (zwei Seiten / eine Seite, siehe Lastenheft „Gebaut V256“). Container mit `inline-size` fangen keine `position: fixed` ein (geprüft) – Menüs und Meldungen unverändert.
4. **Bewusst nicht geändert:** Regeln für das ganze Fenster (Seitenteilung `.pc__split--side` 1279 px, Kopfleiste, Telefon, Hilfe). `.pj .pc__body`-Media-Regeln (1000/1100 px) sind seit V132/V134 durch `.pj .pc__body { grid-template-columns: minmax(0, 1fr) }` ohnehin wirkungslos; `.paper.is-wide` hat `max-width: 100%`.
5. APP_VERSION V256, Handbuch Kap. 7 („Halbe Seiten“) + Änderungsverzeichnis, Lastenheft „Gebaut V256“, Live-Projekt V256 (234 F-Punkte, 186 fertig, 18 teilweise, 26 offen).

## Offen

- **Fragen an Enrico (nur mit seiner Antwort):** mit welchem Browser er den Bericht als PDF sichert (falls dort Leerseiten bleiben); Spruch „Bereit, wenn du es bist.“ ändern?
- **Nicht im Browser geprüft:** Leerzeile zwischen eigenen Entscheidungen (beide Seiten mit Entscheidungen; das Beispiel ist abgeschlossen). Logik wie die Liste, Tests grün. Gliederung im **Bearbeiten**-Modus (eigene Vorlage, `.oli`) nur per Regel, nicht gemessen (Testmodus: „Kopie anlegen und anpassen“ würde nichts speichern, ginge aber).
- **Nach dem 04.12.:** F-116 bauen (3 Schritte).

## Prüfliste für Enrico (zusätzlich zu V77–V255, ab 07.12.)

- **Halbe Seite, Layout:** zwei Seiten nebeneinander, Ansicht „Layout“ – die Vorschau steht unter den Regeln in voller Breite; mit einer Seite rechts daneben und läuft beim Rollen mit.
- **Halbe Seite, Inhalt:** Zeilen bleiben lesbar; ist die Seite sehr schmal (iPad hochkant, zwei Seiten), stehen Kennung und Einträge in einer zweiten Zeile.
- **Halbe Seite, Formulare › Gliederung:** kompakte Zeilen, nichts steht rechts über.
- **Blätter auf dem iPhone:** Beschriftung über dem Feld; am Mac auf halber Seite zweispaltig wie gedruckt.
- **Cockpit › Layouts** im schmalen Fenster: Vorschau oben, Slot-Knöpfe darunter.
