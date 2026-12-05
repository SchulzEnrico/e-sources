# Übergabe V273 → V274 E-Sources

Stand: 05.12.2026 · Chat V273 · Nächster Chat: **V274 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V274 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V273“**, **„Gebaut V272“** und **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V270_Uebergabe_E-Sources.md` (**31 Docs**: die 30 bisherigen plus **Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1`** – dort trägt Enrico in der Spalte „Befund Enrico“ direkt ein, also auch den Inhalt lesen, nicht nur Kommentare). Feedback in E-Sources nur lesend prüfen: im eingebauten Browser eine reine Datei-Seite auf `localhost` öffnen (z. B. `http://localhost:2910/scripts/kontrastMesser.js`) und dort `JSON.parse(localStorage.getItem('esource.workspace.v8')).feedback` lesen – die App selbst nicht starten.
>
> **Testphase läuft seit 07.12.2026** (Weiterbildung). Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback in E-Sources, Doc V272) einarbeiten – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** die offenen Punkte unten, neue Oberflächen gleich in allen 15 Darstellungen messen. Neue Funktionen in den Erklär-Katalog (`explain.ts` + `terms.ts`/`terms.en.ts`). **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge** wie V272 (Test-Gerüst `$HOME/vt2`: `sed -n 11,17p docs/uebergaben/V157_Uebergabe_E-Sources.md > $HOME/s.sh; bash $HOME/s.sh`, dann `sed -i 's/^npx tsc/timeout 178 npx tsc/' $HOME/vt2/run.sh`). **Messen geht jetzt auch bei verdecktem Browser** (V273 geprüft: `requestAnimationFrame` läuft, `document.visibilityState` = visible) – Helfer: `L.THEMES` ohne „system“, je Darstellung `m.darstellung(id)` (mit `Promise.race` 4 s Zeitgrenze) und `m.messen(el,{max:400})`. Der Messer liest nur Textknoten – Werte in Eingabefeldern gesondert prüfen (Probe-`span` mit Schrift/Farbe/Grund des Felds). Rad „Arbeitsweise“ im verdeckten Browser: fokussieren, `Home`/`ArrowRight`, **Enter**, dann auf `main.area.is-tasks` warten (Wert springt erst nach dem Einrasten). Leerer Testzustand: `http://127.0.0.1:2910/?lang=de` (Prüfdaten „Prüfnotiz Dokumente“, zwei Prüfdokumente; dort ist „Details“ zurzeit zugeklappt).
>
> Sonst wie V272: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **231 / 235**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V273:** **1464** grün (**118** `*.test.ts`, neu `v273.test.ts` 7), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert.

## Was in V273 geschah

1. **Docs geprüft:** alle 31 ohne neue Kommentare, Start-Prüfliste V272 ohne Befund, keine Feedback-Meldungen in E-Sources.
2. **Online:** Bau V272 erfolgreich (GitHub Actions „success“), Online-Skript enthält `esource.tour.v2` und „V272“.
3. **Messung V272-Oberflächen in 15 Darstellungen nachgeholt** – alles ≥ 4,5 : 1: Zeile „Details“ (zu, Maus, Fokus, auf), Auswahl „+ Dokument …“ mit „Neu“-Einträgen (Ruhe, Maus, Fokus), Namensknopf (Ruhe, Maus, Fokus) und Umbenennen-Feld samt Feldwert, „Alle Aufgaben“ mit Schildern (Ruhe, Maus, Fokus), Kartenfenster (alt und neu).
4. **Regel „Esc schließt nur die innerste Ebene“** (`escLayer.ts`): Esc in der Auswahl „+ Dokument …“ schloss die ganze Notiz (Notiz nahm Esc in der Einfang-Phase `onKeyDownCapture`). Jetzt `onRootEsc` in der normalen Phase; innere Elemente stoppen ihr Esc selbst. Umbenennen-Feld im Dokument-Fenster: Esc bricht nur das Umbenennen ab (geprüft).
5. **Regel „Kartenfenster zeigt, was zur Art passt“** (`cardParts.ts`): Tags, Titelbild, Checklisten-Übersicht nur bei Kanban-Karten bzw. wenn Tags/Titelbild schon da sind. **Notiz im Kartenfenster immer mit Zeile „Details“** (`NoteTab` Prop `fold`) – Schreibfläche direkt unter dem Kopf.
6. **Dokument auf zugeklappte Notiz ziehen** öffnet die Details (`onDragEnter` mit `DOC_DRAG`, nur für den Moment) – im Browser nicht durchgespielt (Ziehen mit Daten im Test-Browser nicht möglich), siehe Prüfliste.
7. Erklär-Katalog `docPick` neu, `noteDetails` und Hilfe `cardWindow` ergänzt; Handbuch 5 + Änderungsverzeichnis; APP_VERSION V273; Live-Projekt V273.

## Offen für V274

- Source Desk: bereits offene Notiz in einem Notes-Pad wird dort „gezeigt“ (unsichtbar) – Vorschlag: im Source Desk als schwebendes Pad neben der Seite holen (Kartenfenster ist modal); beim Bauen entscheiden.
- Notiz über „Neue Notiz zu dieser Seite“ sofort gespeichert, über „Neue Notiz“ ohne Seite ein Entwurf – vereinheitlichen (Vorschlag: beide als Entwurf mit „Speichern“, gleiche Meldung am Ort).
- Esc-Regel auf weitere Behälter prüfen (andere `onKeyDownCapture`/Fenster mit Esc: `Overflow`, `PicView`, `ShowMe`, Dokument-Fenster `.docdlg`) – überall `escClosesLayer` nutzen.
- Kartenfenster: Höhe der Schreibfläche (`.cardwin__note` min. 260 px) – bei langem Text ggf. mitwachsen lassen.
- Rad „Arbeitsweise“ (schnelles Mehrfachdrehen), F-253 Schritt 6 (ruht), Punkte aus V260/V267.

## Prüfliste für Enrico

Doc **„V272 – Start-Prüfliste Testphase E-Sources“** (17 Punkte), dazu neu aus V273:

- 18. Notiz öffnen, „Details“ auf, „+ Dokument …“, **Esc** → nur die Auswahl schließt, Fokus auf „+ Dokument …“; zweites Esc schließt die Notiz.
- 19. Task Desk › Aufgabe aus dem Notizblock anklicken → Kartenfenster: oben „Details …“, darunter gleich der Text; keine Tags/Titelbild. Eine Kanban-Karte zeigt sie weiter.
- 20. Notiz mit zugeklappten Details im schmalen Pad, ein Dokument aus einer anderen Notiz darauf ziehen → Details gehen auf, Ablegen in „Dokumente“.
