# V327 – Übergabe E-Sources

Stand: 07.12.2026 · Chat V327 · Nächster Chat: **V328 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V328 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V327“**, **„Gebaut V326“**, **F-276**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V326_Uebergabe_E-Sources.md` (36 Docs: 28 per `grep` wie V275 plus V245, V247, V272, V282, V303, V311, V312, V320; Kennungen von V245–V312 stehen in `V313_Uebergabe_E-Sources.md` Z. 7). Doc V272 Knoten `6b68f17f-6a96`: **208 Punkte**, **rev 120** (unverändert = „Befund“ leer); Doc V320 `eab4e164-0a06-4dba-80c6-a82b1775bb72` Knoten `bc654bf3-952b` **rev 8**. Lesen per `read` mit `payload: {kind: "search", text: "Punkt 208"}` – `rev` steht oben.
>
> **Enrico arbeitet in der Weiterbildung mit der Online-Demo** (https://schulzenrico.github.io/e-sources/, baut bei jedem Push auf main) – Daten über den **Gist-Abgleich**; **Briefkasten online** nur Chrome/Edge mit „Ordner wählen …“. Zu Beginn Briefkasten-`stand` prüfen – ist er alt, im Chat fragen, ob Abgleich und Briefkasten laufen.
>
> **Briefkasten:** zu Beginn und zwischendurch `docs/Briefkasten/an-Claude.json` (Block `lage` zuerst, `lage.plaene`). Letzte Id **`v322-1`** (keine neue in V323–V327). **Neu V327:** `lage.plaene[]` trägt `eintraege`, `offenOhneTermin` und `ohneTerminTitel` (letzte 3). **Prüfen, sobald Enricos Browser mit V327 schreibt:** „Prüfliste Testphase“ → `eintraege` **208** (dann stehen 201–208 auch in seinem Stand) und `offenOhneTermin` samt `ohneTerminTitel` ablesen (zeigt, ob 201–208 einen Termin haben). Haben 201–208 keinen Termin, Enrico **„Neu verteilen“ vorschlagen** (Planzeile der Prüfliste), nicht selbst tun. **Lehre 61:** ein Stand mit „To-do-Liste“ und 190 Aufgaben stammt vom Test-Browser. Fremder Eintrag bei Hr. Meier fällt am 13.12. weg. Offen bei Enrico: Alt/⌥+N (v312-1), Prüfpunkt 175.
>
> **Zuerst:** Befunde Enricos einarbeiten (Doc V272 Spalte „Befund“, Kommentare und „@Claude“, Briefkasten). **Danach (Funktion vor Design):** (i) wie oben über `eintraege` bestätigen; (j) Tagesboard „Prüfliste Testphase · Di 08.12.“ in `lage.plaene` bestätigen (Unerledigtes von Mo wandert mit); (g) Test-Browser aufräumen (Desks 2–6 je 2 Portale auflösen, Desk 6 „eigenes Fenster“; Testgedanke „Test V325 Parkplatz“ im Eingang löschen) – **erst wenn Enricos Browser danach wieder schreibt** (Lehre 61), nicht abends allein.
>
> **Lehren:** wie V326 (26–65). Neu: (66) Die Lage im Briefkasten ist der Weg, Enricos Stand zu sehen – fehlt dort eine Zahl, die man zur Bestätigung braucht, die Lage allgemein erweitern statt Enrico zu fragen.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte hinter **208** und ins Doc V272 (`(V328) `; Kopf `.43` per `find` „(Punkt 208).“ mit `parentId` anhängen, `.281` „1–208“). `PRUEF_REV` = **9**, `PRUEF_AGAIN` = [142], `PRUEF_OLD_MAX` = 200. `v326.test.ts` prüft `slice(207, 208)`, Länge 208 und Version „≥ 326“; `v327.test.ts` prüft APP_VERSION „V327“ – bei neuen Punkten/Version anpassen.
>
> **Werkzeuge:** wie V323 (Test-Gerüst `sed -n 11,17p docs/uebergaben/V157_Uebergabe_E-Sources.md > $HOME/s.sh; bash $HOME/s.sh`, die beiden `sed -i` aus V301, im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`); Liste jetzt **172** Dateien: erste Hälfte `head -86`, zweite `tail -n +87`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (bei neuer F-Nummer `gpm.test.ts` Z. 761: 240 / 244); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V327:** **2050** grün (**172** `*.test.ts`, neu `v327.test.ts` 3; `v326` angepasst), `npx tsc --noEmit -p .` sauber.

## Was in V327 geschah

1. **Docs geprüft:** alle 36 ohne neue Kommentare, V272 rev 120 („Befund“ leer), V320 rev 8 unverändert.
2. **Briefkasten:** Stand 07.12. 05:03 aus Enricos Browser (App V326), keine offenen Einträge. **(e) bestätigt:** Tagesboard „Prüfliste Testphase · Mo 07.12.“ mit 27 Karten (27 offen), Plan 07.–13.12., nachgeführt am 07.12.
3. **(h)/(i) online** (eingebauter Browser, github.io): neue Fassung läuft, Prüfliste **208 offen**, 201–208 vorhanden.
4. **Allgemeine Ergänzung:** Die Lage im Briefkasten nannte die Länge eines Sheets nicht – 201–208 in Enricos Stand waren so nicht bestätigbar. Jetzt je Sheet mit Plan `eintraege`, `offenOhneTermin`, `ohneTerminTitel` (`mailDiag.ts`).
5. Lastenheft „Gebaut V327“, Handbuch-Änderungsverzeichnis, APP_VERSION V327, Live-Projekt V327 (244 F-Punkte: 196 fertig, 18 teilweise, 26 offen). Kein neuer Prüfpunkt (nur für Claude sichtbar).

## Prüfliste für Enrico

Unverändert **208** Punkte in Task Desk › „Prüfliste Testphase“. Heute stehen 27 auf dem Tagesboard „Mo 07.12.“.
