# V325 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V325 · Nächster Chat: **V326 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V326 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V325“**, **F-276**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V324_Uebergabe_E-Sources.md` (**36 Docs**: 28 per `grep` wie V275 plus V245, V247, V272, V282, V303, V311, V312, V320; `mcp__Claude_Docs__query` mit `container: {kind: "project", id}`, `object: "utterance"` – leere `items` = keine Kommentare; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **207 Punkte**, Tabelle `memxwjne4af.2224`, **rev 116** (unverändert = „Befund“ leer); Kopf `.43` (Stand V325, Markdown wegen **fett**), `.281` („1–207“, `replace` als Text). Doc V320 `eab4e164-0a06-4dba-80c6-a82b1775bb72` Knoten `bc654bf3-952b` **rev 8**.
>
> **Neu: Enrico arbeitet ab 07.12. in der Weiterbildung mit der Online-Demo** (https://schulzenrico.github.io/e-sources/, baut bei jedem Push auf main) – auf dem eigenen Mac (Chrome/Edge und Safari), iPad und iPhone. Daten kommen über den **Gist-Abgleich** (Entscheidung Enrico, Zahnrad › „Abgleich zwischen Geräten …“, auf localhost und online je einmal einrichten). **Briefkasten online** nur in Chrome/Edge mit „Ordner wählen …“ (`~/Projects/e-sources/docs/Briefkasten/`); aus Safari/iPad kommen Kommentare über den Abgleich und erst in den Briefkasten, wenn localhost oder Chrome mit Ordner läuft. Darum zu Beginn: (1) Briefkasten-`stand` prüfen – ist er alt, steht der Briefkasten online evtl. nicht; dann im Chat fragen, ob der Abgleich läuft. (2) Spalte „Befund“ im Doc V272 geht immer. Einrichtung des Abgleichs: in V325 mit Enrico begonnen (Schritt 1 genannt) – Stand im Begrüßungstext.
>
> **Briefkasten:** zu Beginn und zwischendurch `docs/Briefkasten/an-Claude.json` (Block `lage` zuerst, `lage.plaene`). Letzte Id **`v322-1`** (keine neue in V323–V325). **Prüfen:** In `lage.plaene` bei „Prüfliste Testphase“ ein Board mit `tag: "2026-12-07"` (Stand 06.12.: Plan 07.–13.12., 188 Plan-Aufgaben, `boards: []`). **Achtung (Lehre 61):** Der Test-Browser schreibt über den Dev-Server in dieselbe `an-Claude.json` – erkennbar an „To-do-Liste“ mit Plan ab 06.12. und 190 statt 188 Aufgaben. Nach dem Testen Tab schließen; maßgeblich ist nur ein Stand aus Enricos Browser. Fremder Eintrag bei Hr. Meier fällt am 13.12. weg. Offen bei Enrico: Alt/⌥+N (v312-1), Prüfpunkt 175.
>
> **Zuerst:** Befunde Enricos einarbeiten – Testphase ab 07.12. (Doc V272 Spalte „Befund“, Kommentare und „@Claude“, Briefkasten). **Danach (Funktion vor Design):** (e) das echte Tagesboard „Prüfliste Testphase · Mo 07.12.“ in Enricos Stand über `lage.plaene` bestätigen; (h) Online-Demo im eingebauten Browser einmal öffnen (Version unten links/Feedback = V325?) und prüfen, ob Briefkasten-Hinweis und Abgleich dort richtig erklärt sind; (g) Test-Browser aufräumen: Desks 2–6 (je 2 Portale, gesammelt; Desk 6 „eigenes Fenster“) auflösen, Testgedanke „Test V325 Parkplatz“ im Eingang löschen.
>
> **Lehren:** wie V324 (26–60). Neu: (61) Test-Browser und Enricos Browser schreiben beide `an-Claude.json` (siehe oben). (62) Bei einer allgemeinen Regel nicht nur das grep-Muster der Übergabe prüfen, sondern die Regel als Test über alle Dateien laufen lassen – das Muster fand 13 Zeitgeber, der Test 29 (andere Ref-Namen). (63) Zeitgeber für Meldungen nur noch über `useNoticeTimer()` (`arm`/`stop`); im Aufräum-Effekt nie `stop()` aufrufen – das vergisst die Meldung genau beim Probeabbau.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte hinter **207** und ins Doc V272 (`(V326) `). `PRUEF_REV` = **9**, `PRUEF_AGAIN` = [142]. `v325.test.ts` prüft `slice(206, 207)`, Länge 207 und APP_VERSION „V325“ – bei neuen Punkten/Version anpassen (`v324.test.ts` prüft nur noch „≥ 206“ und „≥ 324“).
>
> **Werkzeuge:** wie V323; Liste jetzt **170** Dateien: erste Hälfte `head -85`, zweite `tail -n +86`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (bei neuer F-Nummer `gpm.test.ts` Z. 761: 240 / 244); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V325:** **2040** grün (**170** `*.test.ts`, neu `v325.test.ts` 5; `v324` angepasst), `npx tsc --noEmit -p .` sauber.

## Was in V325 geschah

1. **Docs geprüft:** alle 36 ohne neue Kommentare, V272 rev 114 und V320 rev 8 unverändert. Briefkasten ohne offene Einträge; Tagesboard vom 07.12. kann erst morgen entstehen.
2. **(f) Meldungen beim Einhängen:** Ernstfall am Umschalt-Rad (`ArrangedWheel`: erster Sortier-Hinweis im Mount-Effekt, nur einmal je Rad – blieb im Entwicklungsmodus für immer stehen) und Verstoß gegen die 2-s-Regel im Gedankenparkplatz (`ParkingLot`: feste 2600 ms). **Allgemeine Regel:** neuer Hook `components/useNoticeTimer.ts` – merkt sich den laufenden Zeitgeber, startet ihn beim Wiedereinhängen neu; **29 Zeitgeber in 26 Dateien** umgestellt; `v325.test.ts` verbietet `….current = noticeLater(` und feste Meldezeiten in Komponenten. Im Test-Browser: Parkplatz-Meldung nach ~2 s weg, „Rückgängig“ dort geht.
3. **Online-Demo ab 07.12.** (Enrico 20:25/20:26): Geräte und Abgleich per Gist geklärt; geprüft, dass der Abgleich den ganzen Stand mitnimmt (Dateiformat 19, unabhängig von APP_VERSION) und gelöschte Prüfpunkte nicht wiederkommen (V309). Handbuch „Mit der Online-Fassung arbeiten“.
4. Prüfpunkt 207, Doc V272 (rev 116), Handbuch Kap. 5 + Änderungsverzeichnis, Lastenheft „Gebaut V325“, APP_VERSION V325, Live-Projekt V325 (244 F-Punkte: 196 fertig, 18 teilweise, 26 offen).

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (207 Punkte). Neu: **207** Gedankenparkplatz-Meldung verschwindet nach 2 s. Vorher Seite neu laden (Cmd+R).
