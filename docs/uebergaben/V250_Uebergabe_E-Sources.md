# Übergabe V250 → V251 E-Sources

Stand: 01.12.2026 · Chat V250 · Nächster Chat: **V251 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V251 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **F-260** (Stand V250), **„Gebaut V250“**, **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V249_Uebergabe_E-Sources.md` (Doc V218 zuerst per `export`, dann alle 30 per `query` ohne `payload`). Stand V250: neueste Kommentare vom 29.11., alle verarbeitet; Doc V218 ohne Antwort.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt (Termin Fr 04.12.). Grundsatz: **jede Korrektur als allgemeine Regel**, nie für eine einzelne Ansicht; **Lesbarkeit prüfen** (≥ 4,5 : 1 hell und dunkel, Skripte wie V249).
>
> **Dann F-260 Schritt 3 Rest:** Kanban-Aufbau, Dokument, Einsatz, Layout, „Neues Projekt aus „Quelle“ …“ (Knopf in der Projektliste neben „Steckbrief übernehmen“, Logik `projectFrom` in `projectCopyForms.ts`, Namensfeld am Ort). Muster ab V250: neue Art in `CopyPayload` (`workspace/projectCopyRun.ts`) + Fall in `runCopy` + `isCopyPayload`; Oberfläche ruft nur `bridge.send({...})` bzw. `startCopyDrag`; Reducer `projectCopyRun` und Rückgängig `copyUndoOf`/`revertCopy` sind allgemein (nichts Neues nötig). Meldungstext in `copyText` (ProjectCockpit). **Dann Schritt 4 Vergleichen** (Koppeln, Rad „Vergleich“ Aus · Gleiches · Unterschiede, `compareTasks`/`compareRows`, „=“/„≠“ mit Werten der anderen Seite im Tooltip, blasse Zeile „nur in …“). **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178`, `timeout_ms: 180000`. Tests mit Reducer: `await import('./useWorkspace')` im Test (kein statischer Import). **Löschen im Projektordner ist gesperrt.**
>
> **Browser:** Enricos Dev-Server läuft unter `http://localhost:2910/?test=voll&lang=de` (eingebauter Browser, `browser_repl`). 1440 × 900 per `setViewportSize`. Zwei Projekte: `localStorage` `esource.projectView.v1` und `es.projectSplit` (`{mode:'side', view:'forms'}`) setzen, `reload`, dann `.pj__sample` und `.pj__live` per `evaluate(()=>el.click())`. Nach Code-Änderungen lädt die Seite oft neu – Projekte neu holen. Am Ende `setViewportSize(null)` und beide Schlüssel entfernen.
>
> Sonst wie V249: F-116 (Doc V218) erst nach dem 04.12.; Funktion vor Design; Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V250:** **1320** grün (**97** `*.test.ts`, neu `projectCopyRun.test.ts` mit 5 Fällen), `npx tsc --noEmit -p .` sauber.

## Was in V250 geschah

1. **Docs geprüft:** Doc V218 ohne Antwort, alle übrigen 29 Docs ohne neue Kommentare.
2. **Enrico 21:56–22:06 (Seitenköpfe, Räder) – alles als allgemeine Regel:** Farben passen. Hauptprojekt (erste Seite) **ohne ✕**; ✕ der zweiten Seite **ganz links** (das alte erbte `margin-left: auto` von `.fmedia__x` und schob den Kopf nach rechts), **rund** wie die Schließen-Knöpfe in Pads/Slots seit V93 (28 px, Clay, im Dunklen gedämpft); Suchfeld auf beiden Seiten gleich breit (`flex: 1 1 180px; max-width: 300px`). **Jedes `.pj__wheel`:** Beschriftung mittig über dem Rad (mit ⋮ über dem Rad selbst, `padding-right: 20px`), alle Beschriftungen 13 px und gleich hoch, Eltern-Zeile `align-items: flex-end` (Rad und Knöpfe auf einer Linie). Im Browser gemessen.
3. **F-260 Schritt 3 Teil 2:** `projectCopyRun.ts` (eine Regel für alles Übernehmen, allgemeines Rückgängig); Formulare: ⇄ je Zeile (Klick, Ziehen, Alt/⌥+Umschalt+C), Häkchen + Leiste für Mehrfachauswahl, „Formular übernehmen: anhängen · ersetzen“ im Kopf; „Steckbrief übernehmen“ in der Projektliste; ⇄ je Entscheidung; Verschieben mit Nachfrage am Ort (Alt/⌥+Umschalt+V, Ablegen mit Umschalt). Im Browser geprüft: Zeile, 2 markierte Zeilen, Formular anhängen, Rückgängig, Sperre bei abgeschlossenem Ziel.
4. APP_VERSION V250, Handbuch Kap. 7 + Änderungsverzeichnis, Lastenheft F-260 Stand V250, „Gebaut V250“, Live-Projekt V250 (234 F-Punkte, 185 fertig, 19 teilweise, 26 offen).

## Offen

- **V251:** F-260 Schritt 3 Rest, Schritt 4 (siehe Startanweisung); danach Schritt 5 Hilfe, Erklär-Katalog (F-256), Tour.
- **Beobachtung:** „Formular übernehmen“ landet bei schmalem Formularkopf im Überlauf-Menü (≡) – prüfen, ob Enrico es sichtbar haben will. Zeilen-⇄ für Vorgangs-Formulare (Arbeitspakete, Risiken …) kopiert über `copyTasks`, Ablage am Ende.
- **Aus V249:** schmale Seiten – „Inhalt“ je Seite verschieden auf-/zugeklappt; Frage Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“ nur mit Enricos Ja.

## Prüfliste für Enrico (zusätzlich zu V77–V249, ab 07.12.)

- **Seitenköpfe:** erste Seite ohne ✕; ✕ der zweiten Seite rund, ganz links; Projekt · Ansicht · Suche · ⇄ auf beiden Seiten gleich verteilt; Beschriftungen mittig über den Rädern, Räder auf einer Linie mit den Knöpfen (auch „Seiten“ neben Tour/Importieren).
- **Übernehmen:** in einem Formular ⇄ einer Zeile klicken bzw. auf die andere Seite ziehen; zwei Häkchen setzen und „2 Zeilen … übernehmen“; „Formular übernehmen: anhängen/ersetzen“; „Steckbrief übernehmen“; ⇄ bei einer Entscheidung; im PSP Alt/⌥+Umschalt+V → Nachfrage „Verschieben/Abbrechen“; jeweils „Rückgängig“.
