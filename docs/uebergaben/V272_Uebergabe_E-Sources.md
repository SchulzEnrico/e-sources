# Übergabe V272 → V273 E-Sources

Stand: 05.12.2026 · Chat V272 · Nächster Chat: **V273 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V273 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V272“**, **„Gebaut V271“** und **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V270_Uebergabe_E-Sources.md` (jetzt **31 Docs**: die 30 bisherigen plus **Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1`** – dort trägt Enrico in der Spalte „Befund Enrico“ ein).
>
> **Testphase läuft seit 07.12.2026** (Weiterbildung). Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback in E-Sources, Doc V272) einarbeiten – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design):**
> 1. **Messen nachholen:** neue Oberflächen aus V272 in allen 15 Darstellungen – Zeile „Details“ (zu/auf, Maus, Fokus), „+ Dokument …“ mit „Neu“-Einträgen, Namensknopf und Umbenennen-Feld im Dokument-Fenster, Schilder in „Alle Aufgaben“, Kartenfenster im Task Desk. In V272 lief der Messer nicht (Browser nicht sichtbar, `browser.show()` = false) – vorher prüfen, dass `browser.isVisible()` true ist, sonst Enrico bitten, den Chat in der Desktop-App zu öffnen.
> 2. **Online prüfen:** nach dem Push V272 https://schulzenrico.github.io/e-sources/ – Skript muss `esource.tour.v2` enthalten (V271-Bau war fehlgeschlagen, online lief V270). GitHub Actions über WebFetch `https://github.com/schulzenrico/e-sources/actions`.
> 3. Offene Punkte unten.
> Neue Funktionen in den Erklär-Katalog (`explain.ts` + `terms.ts`/`terms.en.ts`). **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge** wie V271 (Test-Gerüst `$HOME/vt2`: `sed -n 11,17p docs/uebergaben/V157_Uebergabe_E-Sources.md > $HOME/s.sh; bash $HOME/s.sh`, dann `sed -i 's/^npx tsc/timeout 178 npx tsc/' $HOME/vt2/run.sh`; nicht nach /tmp). Leerer Testzustand: eingebauter Browser `http://127.0.0.1:2910/?lang=de` (enthält jetzt Prüfdaten aus V272: „Prüfnotiz Dokumente“, zwei Prüfdokumente – nur dort, Enricos Daten unter `localhost` unberührt). Bei verdecktem Browser laufen Räder-Animationen nicht – Rad-Werte erst nach Enter prüfen.
>
> Sonst wie V271: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **231 / 235**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V272:** **1457** grün (**117** `*.test.ts`, neu `v272.test.ts` 8), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert.

## Was in V272 geschah

1. **Docs geprüft:** alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico.
2. **Dokumente durchgespielt** (New › Doc, an Notiz hängen, im Portal zeigen) – Regeln: Umbenennen (`docNewName`, Namensknopf mit Stift, im Tab „Umbenennen“, Rückgängig am Ort); „+ Dokument …“ legt neu an bzw. holt vom Gerät und hängt an (`DOC_NEW_EVENT`); Bearbeiten-Hinweis einzeilig (`MoreLine`).
3. **Tasks durchgespielt** – Regeln: fällige Notizen aus jedem Sheet in „Alle Aufgaben“ (`dueTasks`), Reihenfolge wichtig/dringend, Schilder; Kartenfenster im Task Desk (`taskCardSheet`, `.cardwin` sichtbar in `.area.is-tasks`); Menü Task beginnt mit „Neue Aufgabe in „Eingang“ …“; Alt/⌥+Z in offener Notiz nur „Zuständig“ (vorher zugleich „Wiederherstellen“).
4. **Notiz im schmalen Pad:** unter 560 px Zeile „Details …“ oben, Schreibfläche direkt darunter (`noteDetails.ts`, `NoteTab.tsx` `det()`/`.note__det`).
5. **Online-Bau repariert:** `testTimeout: 30000` (V271 scheiterte an `qr.test.ts` > 5 s).
6. **Start-Prüfliste:** Doc V272 (17 Punkte), PDF `docs/Arbeitspakete/V272_Start-Pruefliste.pdf`.
7. Erklär-Katalog `noteDetails`, `docRename`, `docNewHere`, `dueFlags`; Handbuch 5 + Änderungsverzeichnis; APP_VERSION V272; Live-Projekt V272.

## Offen für V273

- Messung in 15 Darstellungen (siehe Startanweisung 1).
- Source Desk: bereits offene Notiz in einem Notes-Pad wird dort „gezeigt“ (unsichtbar) – Vorschlag: wie im Task Desk als Kartenfenster öffnen (Kartenfenster ist modal; im Source Desk vielleicht lieber schwebendes Pad – entscheiden beim Bauen).
- Notiz über „Neue Notiz zu dieser Seite“ sofort gespeichert, über „Neue Notiz“ ohne Seite ein Entwurf – vereinheitlichen?
- Zeile „Details“: Dokument per Ziehen auf eine zugeklappte Notiz → Details sollten aufgehen.
- Kartenfenster für Notizblock-Notizen zeigt Kanban-Abschnitte (Tags, Titelbild) – ggf. nur bei Kanban-Sheets.
- Rad „Arbeitsweise“ (schnelles Mehrfachdrehen), F-253 Schritt 6 (ruht), Punkte aus V260/V267.

## Prüfliste für Enrico

Siehe Doc **„V272 – Start-Prüfliste Testphase E-Sources“** (17 Punkte) – dazu weiter die Punkte aus V271.
