# V324 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V324 · Nächster Chat: **V325 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V325 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V324“**, **F-276**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V323_Uebergabe_E-Sources.md` (**36 Docs**, Liste per `grep` wie V275 plus V245, V247, V272, V282, V303, V311, V312, V320; `mcp__Claude_Docs__query` mit `container: {kind: "project", id}`, `object: "utterance"` – leere `items` = keine Kommentare; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **206 Punkte**, Tabelle `memxwjne4af.2224`, **rev 114** (unverändert = „Befund“ leer); Kopf `.43` (Stand V324, Markdown wegen **fett**), `.281` („1–206“, `replace` als Text). Doc V320 `eab4e164-0a06-4dba-80c6-a82b1775bb72` Knoten `bc654bf3-952b` **rev 8**.
>
> **Briefkasten:** zu Beginn und zwischendurch `docs/Briefkasten/an-Claude.json` (Block `lage` zuerst, `lage.plaene` je Sheet mit Plan/Tagesboard). Letzte Id **`v322-1`** (keine neue in V323/V324). **Ab 07.12. prüfen:** In `lage.plaene` bei „Prüfliste Testphase“ ein Board mit `tag: "2026-12-07"` (Stand 06.12. 19:08: Plan 07.–13.12., **188** Plan-Aufgaben – vorher 190, `tagesboard: true`, `boards: []`). Fremder Eintrag bei Hr. Meier fällt am 13.12. weg. Offen bei Enrico: Alt/⌥+N (v312-1), Prüfpunkt 175.
>
> **Zuerst:** Befunde Enricos einarbeiten – die **Testphase beginnt am 07.12.** (Doc V272 Spalte „Befund“, Kommentare und „@Claude“ in E-Sources, Briefkasten). **Danach (Funktion vor Design):** (e) das echte Tagesboard „Prüfliste Testphase · Mo 07.12.“ in Enricos Stand über `lage.plaene` bestätigen (Karten/offen); (f) weitere Meldungen, die beim **Einhängen** einer Komponente gesetzt werden, auf das V324-Muster prüfen (Zeitgeber per Effekt auf die Meldung, nicht per Ref – `grep -n "useEffect(() => () => window.clearTimeout(timer.current), \[\]);" src/components` listet 12 Stellen; nur kritisch, wo eine Meldung in einem Mount-Effekt gesetzt wird); (g) Test-Browser aufräumen (siehe unten).
>
> **Lehren:** wie V323 (26–56). Neu: (57) Ein echtes Tagesboard im Test-Browser: To-do-Liste › „Plan …“, Start = heute, Rad „Arbeitstage“ auf „Alle Tage“, „Termine neu setzen“, „Übernehmen“, dann Seite neu laden – das Board „<Sheet> · So 06.12.“ entsteht beim Laden (Glocke, `dayBoards`). (58) Räder übernehmen ihren Wert mit ~0,5 s Verzögerung; `aria-valuetext` folgt erst dann – beim Drehen per Skript nach jedem Schritt ~600 ms warten, sonst dreht man eins zu weit. (59) Import im Steckbrief ohne Dateiauswahl-Fenster: `HTMLInputElement.prototype.click` kurz ersetzen, `.pc__tools` › „Importieren …“ klicken, das gemerkte `input` per `DataTransfer` füllen und `change` auslösen → „Wohin mit der Datei?“. Der Knopf in der Projektliste (`.pj__import`) importiert ohne Rückfrage als neues Projekt mit eigenem Desk. (60) React baut im Entwicklungsmodus (StrictMode) jede Komponente einmal probeweise ab und wieder auf: Zeitgeber, die nur im Aufrufer gestartet und im Abbau gelöscht werden, gehen verloren, wenn die Meldung in einem Mount-Effekt gesetzt wurde.
>
> **Test-Browser-Stand:** Dunkel/Sources, Desk „Desk 6“ vorn (vom Import), **Desks 2–6 leer und ungebunden** (aus den Import-Tests; Testprojekte „Test-V324…“ gelöscht, ihre Vorgänge blieben als Notizen). To-do-Liste hat jetzt einen Plan ab **06.12.** (alle Tage) und das Tagesboard „To-do-Liste · So 06.12.“.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte hinter **206** und ins Doc V272 (`(V325) `). `PRUEF_REV` = **9**, `PRUEF_AGAIN` = [142]. `v324.test.ts` prüft `slice(204, 206)`, Länge 206 und APP_VERSION „V324“ – bei neuen Punkten/Version anpassen (`v323.test.ts` prüft nur noch „≥ 204“ und „≥ 323“).
>
> **Werkzeuge:** wie V323; Liste jetzt **169** Dateien: erste Hälfte `head -85`, zweite `tail -n +86`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (bei neuer F-Nummer `gpm.test.ts` Z. 761: 240 / 244); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V324:** **2035** grün (**169** `*.test.ts`, neu `v324.test.ts` 5; `v323` angepasst), `npx tsc --noEmit -p .` sauber.

## Was in V324 geschah

1. **Docs geprüft:** alle 36 ohne neue Kommentare, V272 rev 112 und V320 rev 8 unverändert. Briefkasten ohne offene Einträge (noch kein Tagesboard vom 07.12. – entsteht erst morgen ab 5 Uhr).
2. **(c)/(d) „Nächste holen“ am echten Tagesboard:** Holen per Tastatur, Fokus auf „Rückgängig“, Meldung am Ort ✓. **Befund:** Nach „Rückgängig“ sprang der Fokus auf die erste Karte, Ansage „Verteilung zurückgenommen.“ → allgemeine Regel in der Planzeile (`PlanBar.tsx`): jede Aktion mit Rückgängig nennt ihren Knopf, „Rückgängig“ führt den Fokus dorthin zurück (`undoNow`, `back`); neue Ansage „… zurückgelegt – wieder an ihrem Plan-Tag.“ (`SPREAD_TEXT.pullUndone`, de/en).
3. **(a) Kontrast Tagesboard-Zeile** (mit und ohne Meldung) in Hell, Dunkel und 13 alten Systemen: 0 Fehler, keine Schrift unter 12 px.
4. **(b) Import-Dialog „Wohin mit der Datei?“** in Hell, Dunkel und 13 alten Systemen: 0 Fehler; Fokus startet auf „Als neues Projekt“ ✓.
5. **Befund nebenbei:** Die Import-Meldung am neuen Desk blieb für immer stehen (Verstoß gegen „keine Meldung länger als 2 s“). Ursache StrictMode-Probeabbau (Lehre 60) → `useMsg` (`DeskProject.tsx`) hängt den Zeitgeber an die Meldung selbst. Im Test-Browser nachgeprüft: weg nach ~2 s.
6. Prüfpunkte 205–206, Doc V272 (rev 114), Handbuch Kap. 5 + Änderungsverzeichnis, Lastenheft „Gebaut V324“, APP_VERSION V324, Live-Projekt V324 (244 F-Punkte: 196 fertig, 18 teilweise, 26 offen).

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (206 Punkte). Neu: **205** „Nächste holen“ und Rückgängig mit der Tastatur, **206** Import-Meldung am neuen Desk verschwindet von selbst. Vorher Seite neu laden (Cmd+R).
