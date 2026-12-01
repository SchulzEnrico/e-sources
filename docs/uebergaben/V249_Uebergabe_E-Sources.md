# Übergabe V249 → V250 E-Sources

Stand: 01.12.2026 · Chat V249 · Nächster Chat: **V250 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V250 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **F-260** (Stand V249), **„Gebaut V249“**, **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V243_Uebergabe_E-Sources.md` (Doc V218 zuerst per `export`, dann alle per `query` ohne `payload`) – **30 Docs**: Kennungen wie V243 plus Doc V245 `2d141367-fad9-4ab4-aa3e-e97179821286` und Doc V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`. Stand V249: neueste Kommentare vom 29.11., alle verarbeitet; Doc V218 ohne Antwort.
>
> **Zuerst Enricos Rückmeldung** zur zweiten Seite und zum hellen aktuellen Projekt einarbeiten, falls er welche schreibt (Termin Fr 04.12.). Grundsatz: **jede Korrektur als allgemeine Regel**, nie für eine einzelne Ansicht; **Lesbarkeit prüfen** (Kontrast ≥ 4,5 : 1 hell und dunkel, Skripte unten).
>
> **Dann F-260 Schritt 3 weiter** (Teil 1 Vorgänge/PSP-Zweige ist fertig): Formularzeile (`copyRows`), ganzes Formular/Kapiteltext (`copyForm`, ersetzen/anhängen), Steckbrief-Felder (`appendBrief`), Entscheidung (`copyDecision`), Kanban-Aufbau, Dokument, Einsatz, Layout, „Neues Projekt aus …“ (`projectFrom`), ⋮ je Zeile „In anderes Projekt übernehmen …“, Mehrfachauswahl, Verschieben mit Umschalt (`moveTasks`, Nachfrage). Muster: `CopyPayload` in `ProjectCopyBridge.tsx` um neue `kind` erweitern, je Art eine Reducer-Aktion mit vorab vergebenen Ids wie `projectCopyTasks` (Probelauf im Cockpit → `made`), Rückgängig über `undoRows`/`restoreKeys`, Ablage in `dropProps` (ProjectCockpit), Meldung über `showCopy`. Danach **Schritt 4 Vergleichen** (Koppeln, Rad „Vergleich“, `compareTasks`/`compareRows`). **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17. `run.sh` mit `timeout 178`, `timeout_ms: 180000`; einzelne Dateien `TESTS="projectCopy"`. Bericht prüfen wie `V248_Uebergabe_E-Sources.md`. **Löschen im Projektordner ist gesperrt.**
>
> **Browser App:** `?test=voll&lang=de`, 1440 × 900. Zwei Projekte: `.pj__sample` und `.pj__live` per `evaluate(b=>b.click())` (Kopfleiste fängt normale Klicks ab). Ansichten setzen ohne Räder: `localStorage` `esource.projectView.v1` (Seite 1) und `es.projectSplit` (`{mode:'side', view:…}`), dann neu laden und beide Projekte wieder holen (Testmodus speichert nicht). Ziehen testen mit `DragEvent` + `DataTransfer` im `evaluate` (`dragTo` erzeugt kein HTML5-Ziehen). Kontrast-Prüfung: Skript `audit(sel)` – alle Texte, Hintergrund durch die Eltern gemischt, Deckkraft mitgerechnet, `.paper`/`article` ausgenommen, `mwheel`-Treffer und abgeschaltete Knöpfe sind Fehlalarm; Messung kurz nach Theme-Wechsel kann eine Farbüberblendung erwischen (nochmal messen). Dunkle Flächen: `darkScan()` – Elemente mit deckendem Hintergrund dunkler als `.pj1`. Am Ende `setViewportSize(null)` und beide localStorage-Schlüssel entfernen.
>
> Sonst wie V243/V248: F-116 (Doc V218) erst nach dem 04.12.; Funktion vor Design; Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 nachziehen (zurzeit 230 / 234); Handbuch mitführen; am Ende Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V249:** **1315** grün (**96** `*.test.ts`, neu in `projectCopy.test.ts`: Reducer mit vorab vergebenen Ids + Rückgängig), `npx tsc --noEmit -p .` sauber.

## Was in V249 geschah

1. **Docs geprüft:** Doc V218 ohne Antwort, alle übrigen 29 Docs ohne neue Kommentare.
2. **Enrico 21:20 (zweite Seite):** jede Seite scrollt für sich (`splitHeight` misst bis zum unteren Rand der Projekt-Ebene, `--pj-h`; Seiten als Flex-Spalten mit eigenem `pj2__body`); erste Seite mit demselben Kopf wie die zweite (✕ schließt die erste Seite und behält das andere Projekt, Rad „Projekt“, Rad „Ansicht“ – beide jetzt `ArrangedWheel`, eigene Suchleiste, ⇄), Projektzeile mit zwei Seiten ausgeblendet, Köpfe gleich hoch (`--pj-headmin`, ResizeObserver + MutationObserver), „abgeschlossen“ kurz mit Tooltip.
3. **Enrico 21:31 (nicht auf gleicher Höhe):** Blatt-Hinweise (Deckblatt, Projektsteckbrief) aus dem Absatz über dem Blatt in die Zeile unter „Kapitel“; Zeile „Größe“ mit zwei Seiten einzeilig (`.paper__hint` mit `title`) – Blätter beginnen auf beiden Seiten an derselben Stelle.
4. **Enrico 21:32/21:35/21:38/21:46 (hell/dunkel, Lesbarkeit):** aktuelles Projekt hell (eine Seite: `pc__body`; zwei Seiten: erste Seite), Vergleichsgrundlage dunkel; `--panel` im hellen Bereich selbst umgestellt (`--panel-lift`), `--glass` per `glassOf` aus der echten Hintergrundfarbe (Ressourcen-Tabelle); Kontrast und dunkle Flächen in allen 14 Ansichten geprüft und behoben (kritisches Rot, „über Kapazität“, Meldungsgrün, erledigte Vorgänge, abgeleitete Werte, „Medien“, Fußzeilen-Vorschau).
5. **F-260 Schritt 3 Teil 1:** Brücke `ProjectCopyBridge.tsx`; PSP und Gantt: ziehen (gestrichelter Rand und „Hier ablegen …“ auf der Zielseite, Ablage hinter der Zielzeile) und Alt/⌥+Umschalt+C; Meldung mit Rückgängig im Kopf der Seite; Sperre abgeschlossen/Live-Projekt. Im Browser geprüft: 1 Vorgang mit 6 Unter-Vorgängen übernommen (245 → 252), Rückgängig (→ 245), Ziehen hinter ES-1.3.1 (→ ES-1.3.2).
6. APP_VERSION V249, Handbuch Kap. 7 + Änderungsverzeichnis, Lastenheft F-260 Stand V249, „Gebaut V249“, Live-Projekt V249 (234 F-Punkte, 185 fertig, 19 teilweise, 26 offen).

## Offen

- **V250:** F-260 Schritt 3 Rest und Schritt 4 (siehe Startanweisung); danach Schritt 5 Hilfe, Erklär-Katalog (F-256) und Tour für Rad „Seiten“, „Vergleichen & Kopieren“, beide Seitenköpfe, Ziehen/Übernehmen, Kopf-/Fußzeilen-Felder.
- **Beobachtung:** Bei schmalen Seiten (< 760 px neben dem Blatt) steht „Inhalt“ über dem Blatt und ist je Seite unterschiedlich auf- oder zugeklappt – dann beginnen die Blätter verschieden hoch. Möglich: mit zwei Seiten „Inhalt“ immer zugeklappt starten.
- **Enrico (aus V248):** Frage nach dem Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“ – nur mit seinem Ja.

## Prüfliste für Enrico (zusätzlich zu V77–V248, ab 07.12.)

- **Zwei Seiten:** beide Köpfe gleich (✕, Projekt, Ansicht, Suche, ⇄) und gleich hoch; links und rechts getrennt scrollen; Deckblatt neben einem anderen Kapitel – Blätter beginnen gleich hoch; aktuelles Projekt hell, zweite Seite dunkel; im hellen Design alles gut lesbar.
- **Übernehmen:** im PSP oder Gantt einen Vorgang auf die andere Seite ziehen (auf eine Zeile = dahinter); Alt/⌥+Umschalt+C; „Rückgängig“ in der Meldung; in ein abgeschlossenes Projekt kommt nichts.
