# V326 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V326 · Nächster Chat: **V327 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V327 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V326“**, **F-276**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V324_Uebergabe_E-Sources.md` (28 per `grep` wie V275 plus V245, V247, V272, V282, V303, V311, V312, V320; `mcp__Claude_Docs__query` mit `container: {kind: "project", id}`, `object: "utterance"` – leere `items` = keine Kommentare; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **208 Punkte**, Tabelle `memxwjne4af.2224`, **rev 120** (unverändert = „Befund“ leer; Auswertung: Datei per `re.S` nach `<row` zerlegen, letzte Zelle); Kopf `.43` (Stand V326; neuen Satz per `find` „(Punkt 208).“ mit `parentId` anhängen), `.281` („1–208“). Doc V320 `eab4e164-0a06-4dba-80c6-a82b1775bb72` Knoten `bc654bf3-952b` **rev 8**.
>
> **Enrico arbeitet ab 07.12. in der Weiterbildung mit der Online-Demo** (https://schulzenrico.github.io/e-sources/, baut bei jedem Push auf main) – Mac (Chrome/Edge, Safari), iPad, iPhone; Daten über den **Gist-Abgleich**; **Briefkasten online** nur Chrome/Edge mit „Ordner wählen …“. Zu Beginn: (1) Briefkasten-`stand` prüfen – ist er alt, im Chat fragen, ob Abgleich und Briefkasten laufen. (2) Spalte „Befund“ im Doc V272 geht immer.
>
> **Briefkasten:** zu Beginn und zwischendurch `docs/Briefkasten/an-Claude.json` (Block `lage` zuerst, `lage.plaene`). Letzte Id **`v322-1`** (keine neue in V323–V326). **Prüfen:** In `lage.plaene` bei „Prüfliste Testphase“ ein Board mit `tag: "2026-12-07"` (Stand 06.12. 19:36: Plan 07.–13.12., 188 Plan-Aufgaben, `boards: []`). **Lehre 61:** ein Stand mit „To-do-Liste“ und 190 Aufgaben stammt vom Test-Browser. Fremder Eintrag bei Hr. Meier fällt am 13.12. weg. Offen bei Enrico: Alt/⌥+N (v312-1), Prüfpunkt 175.
>
> **Zuerst:** Befunde Enricos einarbeiten (Doc V272 Spalte „Befund“, Kommentare und „@Claude“, Briefkasten). **Danach (Funktion vor Design):** (e) echtes Tagesboard „Prüfliste Testphase · Mo 07.12.“ über `lage.plaene` bestätigen; (i) **neu:** prüfen, dass die Punkte **201–208** jetzt in Enricos Prüfliste stehen (lokal und online; im eingebauten Browser github.io: vorher gemerkt 1–207, vorhanden 1–200) – und ob die nachgelegten Punkte 201–207 einen Termin brauchen (sie haben keinen; Plan endet 13.12. – ggf. „Neu verteilen“ vorschlagen, nicht selbst tun); (h) Online-Demo nach dem Push: Version V326?; (g) Test-Browser aufräumen (Desks 2–6 je 2 Portale auflösen, Desk 6 „eigenes Fenster“; Testgedanke „Test V325 Parkplatz“ im Eingang löschen) – **erst wenn Enricos Browser danach wieder schreibt** (Lehre 61), nicht abends allein.
>
> **Lehren:** wie V325 (26–63). Neu: (64) Grenzen in `notes.ts` (`VIEW_MAX`, jetzt 1000) scheitern **still** (`addTask` → `null`) – wer anlegt und sich etwas merkt, merkt erst **nach** dem Erfolg. (65) Ein neuer Wiederherstellungs-Mechanismus muss den V309-Test „gelöscht bleibt weg“ bestehen – darum die enge Bedingung „Liste steht genau auf 200“.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte hinter **208** und ins Doc V272 (`(V327) `). `PRUEF_REV` = **9**, `PRUEF_AGAIN` = [142], neu `PRUEF_OLD_MAX` = 200. `v326.test.ts` prüft `slice(207, 208)`, Länge 208 und APP_VERSION „V326“ – bei neuen Punkten/Version anpassen (`v325.test.ts` prüft nur noch „≥ 207“ und „≥ 325“).
>
> **Werkzeuge:** wie V323 (Test-Gerüst aus V157 Z. 11–17, die beiden `sed -i` aus V301, `node $HOME/tp.js`); Liste jetzt **171** Dateien: erste Hälfte `head -85`, zweite `tail -n +86`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (bei neuer F-Nummer `gpm.test.ts` Z. 761: 240 / 244); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V326:** **2047** grün (**171** `*.test.ts`, neu `v326.test.ts` 7; `v325` angepasst), `npx tsc --noEmit -p .` sauber.

## Was in V326 geschah

1. **Docs geprüft:** alle ohne neue Kommentare, V272 rev 116 („Befund“ leer) und V320 rev 8 unverändert. Briefkasten ohne offene Einträge (Stand 19:36 aus Enricos Browser).
2. **(h) Online-Demo** im eingebauten Browser: V325 läuft, Briefkasten-Hinweis „Ordner wählen …“ vorhanden. Dabei gefunden: Prüfliste nur 1–200.
3. **Ursache und allgemeine Regel:** Ein Sheet fasste höchstens 200 Einträge (`VIEW_MAX`); `seedPruefliste` merkte 201–207 trotzdem als angelegt – sie kamen nie an, auch nicht in Enricos Stand. Jetzt `VIEW_MAX = 1000`, Merken erst nach dem Anlegen, und einmaliges Nachlegen fehlender Punkte hinter dem höchsten vorhandenen, wenn die Liste genau auf 200 steht (`again`).
4. Prüfpunkt 208, Doc V272 (rev 120), Handbuch Kap. 5 + Änderungsverzeichnis, Lastenheft „Gebaut V326“, APP_VERSION V326, Live-Projekt V326 (244 F-Punkte: 196 fertig, 18 teilweise, 26 offen).
5. (g) Test-Browser bewusst nicht aufgeräumt – er hätte abends die `an-Claude.json` mit seinem Stand überschrieben (Lehre 61).

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ – nach dem Neuladen (Cmd+R) **208** Punkte. Neu: **208** Prüfliste vollständig, auch online.
