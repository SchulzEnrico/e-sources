# V328 – Übergabe E-Sources

Stand: 07.12.2026 · Chat V328 · Nächster Chat: **V329 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V329 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V328“**, **„Gebaut V327“**, **F-276**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V327_Uebergabe_E-Sources.md` (36 Docs: 28 per `grep` wie V275 plus V245, V247, V272, V282, V303, V311, V312, V320; Kennungen V245–V312 in `V313_Uebergabe_E-Sources.md` Z. 7; leere `items` = keine Kommentare; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **209 Punkte**, Tabelle `memxwjne4af.2224`, **rev 124** (unverändert = „Befund“ leer); Doc V320 `eab4e164-0a06-4dba-80c6-a82b1775bb72` Knoten `bc654bf3-952b` **rev 8**. Lesen per `read` mit `payload: {kind: "search", text: "Punkt 209"}` – `rev` steht oben.
>
> **Enrico arbeitet in der Weiterbildung mit der Online-Demo** (https://schulzenrico.github.io/e-sources/, baut bei jedem Push auf main) – Daten über den **Gist-Abgleich**; **Briefkasten online** nur Chrome/Edge mit „Ordner wählen …“. Zu Beginn Briefkasten-`stand` prüfen – ist er alt, im Chat fragen, ob Abgleich und Briefkasten laufen.
>
> **Briefkasten:** zu Beginn und zwischendurch `docs/Briefkasten/an-Claude.json` (Block `lage` zuerst: `lage.pruef`, `lage.plaene`). Letzte Id **`v322-1`** (keine neue in V323–V328). **Neu V328:** `lage.pruef` = `{punkte, imStand, fehlen?, weg?}` (Bereiche wie „203–208“). Stand V328 (06:02, Enricos Browser lokal, App V328): **209/209 im Stand**, Sheet 207 Einträge (2 Punkte aus dem Sheet genommen – so lassen), **14 offen ohne Termin** (u. a. 203–209). **Lehre 61:** ein Stand mit „To-do-Liste“ und 190 Aufgaben stammt vom Test-Browser. Fremder Eintrag bei Hr. Meier fällt am 13.12. weg. Offen bei Enrico: Alt/⌥+N (v312-1), Prüfpunkt 175.
>
> **Zuerst:** Befunde Enricos einarbeiten (Doc V272 Spalte „Befund“, Kommentare und „@Claude“, Briefkasten). **Danach (Funktion vor Design):** (k) **online bestätigen:** sobald Enrico mit der Online-Fassung V328 schreibt (`app` „V328“ und Gist), muss `lage.pruef.imStand` 209 sein; (l) Enrico in der Antwort **„Neu verteilen“** (Planzeile der Prüfliste) für die 14 Punkte ohne Termin vorschlagen, nicht selbst tun – wenn noch offen; (j) Tagesboard „Prüfliste Testphase · Di 08.12.“ in `lage.plaene` bestätigen (Unerledigtes von Mo wandert mit); (g) Test-Browser aufräumen (Desks 2–6 je 2 Portale auflösen, Desk 6 „eigenes Fenster“; Testgedanke „Test V325 Parkplatz“ im Eingang löschen) – **erst wenn Enricos Browser danach wieder schreibt** (Lehre 61), nicht abends allein. Im eingebauten Browser ist noch ein Tab der Online-Demo offen (Schließen wurde abgelehnt – stehen lassen).
>
> **Lehren:** wie V327 (26–66). Neu: (67) **Ein Merker sagt nie allein, dass etwas gelöscht ist** – wer „fehlt“ als „gelöscht“ deutet, braucht einen ausdrücklichen Vermerk am Stand; und jede Übernahme eines ganzen Stands (Gist `replace`) muss dieselben Nachlege-Regeln laufen lassen wie das Laden. (68) Der lokale Dev-Server lädt geänderten Code sofort in Enricos Browser – sein Briefkasten bestätigt eine Korrektur oft noch im selben Chat.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte hinter **209** und ins Doc V272 (`(V329) `; Kopf `.43` per `find` „(Punkt 209).“ mit `parentId` anhängen, `.281` „1–209“, „Stand 07.12.2026 (V328)“). `PRUEF_REV` = **9**, `PRUEF_AGAIN` = [142], `PRUEF_OLD_MAX` = 200, **`PRUEF_WEG_AB` = 201**. `v328.test.ts` prüft `slice(208, 209)`, Länge 209 und APP_VERSION „V328“; `v326`/`v327` prüfen „≥“ – bei neuen Punkten/Version anpassen.
>
> **Werkzeuge:** wie V323 (Test-Gerüst `sed -n 11,17p docs/uebergaben/V157_Uebergabe_E-Sources.md > $HOME/s.sh; bash $HOME/s.sh`, die beiden `sed -i` aus V301, im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`); Liste jetzt **173** Dateien: erste Hälfte `head -87`, zweite `tail -n +88`. Ohne `KEEP=1` übersetzt `run.sh` neu (nach Änderungen nötig). Neue Testdateien über `/mnt/user-data/outputs` + `device_commit_files` ablegen. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (bei neuer F-Nummer `gpm.test.ts` Z. 761: 240 / 244); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V328:** **2059** grün (**173** `*.test.ts`, neu `v328.test.ts` 9; `v326`, `v327` angepasst), `npx tsc --noEmit -p .` sauber.

## Was in V328 geschah

1. **Docs geprüft:** alle 36 ohne neue Kommentare, V272 rev 120 („Befund“ leer), V320 rev 8 unverändert.
2. **Briefkasten** (Stand 05:47, App V327, Enricos Browser): keine offenen Einträge. **(i) nicht bestätigt:** Prüfliste nur 200 Einträge mit 201/202, aber ohne 203–208 – selbst 208 fehlte.
3. **Ursache (allgemein):** Gist-Abgleich ersetzt den ganzen Stand ohne Prüflisten-Prüfung; der vereinigte Merker hielt 203–208 für angelegt = gelöscht. Test-Browser als Quelle ausgeschlossen (kein Gist, `syncedAt` 0).
4. **Gebaut:** `pruef.weg` (Lösch-Vermerk am Stand, `markPruefGone` im Reducer, nicht bei `replace`/`remote`/`exchange`), ab 201 kommt Fehlendes ohne Vermerk wieder, `reseedPruefliste` nach jedem Gist-Holen, `lage.pruef` im Briefkasten (`nrRanges`).
5. **Bestätigt lokal** (Briefkasten 06:02, App V328): 209/209 im Stand, 203–209 am Ende. Online nach dem Push.
6. Prüfpunkt 209, Doc V272 rev 124, Handbuch Kap. 5 + Änderungsverzeichnis, Lastenheft „Gebaut V328“, APP_VERSION V328, Live-Projekt V328 (244 F-Punkte: 196 fertig, 18 teilweise, 26 offen).

## Prüfliste für Enrico

**209** Punkte in Task Desk › „Prüfliste Testphase“. Neu: **209** (Prüfliste nach dem Abgleich vollständig). Die Punkte 203–209 haben noch keinen Termin – „Neu verteilen“ in der Planzeile verteilt sie mit.
