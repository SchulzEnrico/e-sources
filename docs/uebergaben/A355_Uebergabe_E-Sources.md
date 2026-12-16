# A355 – Übergabe E-Sources (ES-zen: Workbooks, Überblick, Exporte · Präsentation)

Stand: 16.12.2026 ~18:55 · Chat A355 · Nächster Chat: **A356 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A356 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft **F-282**. Zuerst den **Lauf zum zweiten A355-Commit** prüfen (425 erwartet, 424 war grün; `gh api repos/SchulzEnrico/e-sources/actions/runs?per_page=3`, vorher `add_repo`). Danach `docs/Briefkasten/an-Claude-ES-zen.json` lesen. Befunde zur Präsentation (Do 17.12.) gehen vor.

## Was in A355 geschah
**Präsentation (erster Commit, dc8879a, Lauf 424 grün)**
1. Markierung „neu“ (Kunden, Vergleich, Scoring, Matrix, „vorher“) verschwand beim Wechsel Live → Folien → Live, weil `CrmView` dabei abgebaut wird. Jetzt `keptMark` in `CrmView.tsx`. Neuladen, „Neu starten“ und „Demo zurücksetzen“ nehmen sie weiter mit weg (V350 gewollt).
2. Scoring-Tabelle ragte bei 1400–1610 px bis 33 px aus dem Kasten (auch Windows mit 125 %). Engere Einstellung jetzt bis 1799 px; Spaltenköpfe mit Abstand. 117 Breiten von 900 bis 2560 px gemessen.

**ES-zen (zweiter Commit)** – Enrico 18:05: „jetzt auch die Workbook Funktion usw einbauen … Auch sind die Dashboards und Exporte wichtig“
3. Hauptseiten am Rad oben: **Tag · Workbooks · Überblick**.
4. **Workbooks** (W1–W8): `model/books.ts`, `ui/Books.tsx`, `ui/Scribble.tsx`. 10 Vorlagen, Baukasten (ziehen am Griff oder Pfeile), Stand Neu → Mit Abstand → Übernommen, Spielregeln, Verbindung zu anderen Einträgen, Halteplan im Hilfe-Fenster, Einträge in der Tagesansicht.
5. **Überblick** (E1, E2, M9): `model/stats.ts`, `ui/Overview.tsx`. Keine Bewertung, leere Tage sind „nichts eingetragen“.
6. **Exporte** (E3–E5, W8): eigener PDF-Schreiber `model/pdf.ts` + `model/report.ts`, CSV/ZIP `model/table.ts`, Knöpfe `ui/PdfButton.tsx`. Notizen und Workbooks nur, wenn angetippt.
7. **Mehr Kacheln:** 128 Aktivitäten, 74 Wörter für das Befinden, Gruppen zum Aufklappen (erstes Öffnen und „Kachel hinzufügen“).
8. **Ruhiger Timer** (A3): `ui/CalmTimer.tsx`.
9. **Übernahme aus „Mein Tag“** (Ü1): Datei mit `"into": true` ergänzt das offene Profil; doppelt laden schadet nicht. Datei liegt nur lokal in `docs/Arbeitspakete/MeinTag/`.
10. Textfelder in Fenstern waren beim Öffnen zu niedrig (Text abgeschnitten) – `GrowText` misst jetzt, sobald das Feld sichtbar ist.

## Geprüft (Cloud-Arbeitsbereich, Chromium, gebaute Fassung)
- 2295 Tests grün, 15 davon neu (`a355.test.ts`); Bau in der Reihenfolge des Laufs: App, Präsentation, ES-zen.
- 320, 390 und 1200 px, dunkel und hell; Tastatur; alle Exporte geöffnet; Sicherung auf leerem Browser geladen; PDF ohne Internet; am Entwicklungs-Server auf 2910.
- **Nicht geprüft:** iPhone/Safari (Teilen-Menü mit PDF, Kritzeln mit Finger und Stift, Ton des Timers), Excel selbst, Einsprechen mit echtem Mikrofon, Windows.

## Offen
1. **Meldungen:** `docs/Briefkasten/an-Claude-ES-zen.json` gab es am 16.12. 18:45 noch nicht. Vom iPhone fügt Enrico sie im Chat ein.
2. **Stufe 2** – Ziele, ärztliche Werte, Schutzregeln, Ausnahmesituation (Z1–Z9) **in einem Schritt**, nie einzeln. `ACTIVITY[].pal` und Grunddaten sind da.
3. **Nährwerte für den Pool:** `poolValues.json` ist leer. Die Excel-Datei der Schweizer Nährwertdatenbank legt Enrico in `docs/Arbeitspakete/MeinTag/` (https://naehrwertdaten.ch/de/downloads/). Dann zuordnen, Quelle in der App nennen.
4. **Vorhandene Momente** aus dem Ordner übernehmen – nur wenn Enrico es möchte; nie ins Repo.
5. N4 Gerichte, E6 Ansicht beim Termin, PIN für Workbooks, Stufe 5 (Gist verschlüsselt, Strichcode), App kleiner machen (580 KB gepackt).
6. Aus A354 weiter: Pfade im Weiterbildungsordner (Austausch L13 14.12.), `04_Status_Anwendung.md` (Ordner war in A355 nicht verbunden), Verdacht „altes Fenster“ (Lehre 99), F-281 Schritte 4–7.
7. Aufräumen: `docs/Arbeitspakete/_to_delete/` und `MeinTag/A355_ES-zen_wartet_auf_cpo.tar` (nur lokal) können weg.

## Lehren
- **110:** Zustand, der einen Seitenwechsel überstehen soll, gehört nicht in eine Ansicht, die dabei abgebaut wird. Beim Prüfen der Präsentation immer Live → Folien → Live gehen.
- **111:** Layouts stufenlos messen (alle 10 px), nicht nur an üblichen Breiten: Der Fehler lag genau zwischen zwei Stufen der Media-Queries.
- **112:** `npm run build` leert `dist/` – Präsentation und ES-zen danach bauen. `vite preview` kennt die Basis von ES-zen nicht; zum Prüfen einen einfachen Dateiserver nehmen.
- **113:** `role="status"` nicht in einen Knopf setzen – der Knopf verliert seinen Namen für Vorleser.
- **114:** Das Repo ist öffentlich: keine persönlichen oder gesundheitlichen Angaben in Übergaben, Tests oder Beispieldaten.
