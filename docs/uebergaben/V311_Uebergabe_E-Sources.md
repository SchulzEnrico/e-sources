# V311 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V311 · Nächster Chat: **V312 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V312 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V311“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V306_Uebergabe_E-Sources.md` (**34 Docs**: 28 per `grep` wie V275 plus V245 `2d141367-fad9-4ab4-aa3e-e97179821286`, V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`, V272 `a1559ad3-8709-4c66-8087-308f3f2adfe1`, V282 `5a1a7853-2e38-4010-8ea0-2c33901dc692`, V303 `93f849f9-0fab-4418-ba4b-aae0b1b76ca6`, **neu V311 `a4dd93e3-ba1e-4482-886b-cd722d22421e`**; `mcp__Claude_Docs__query` mit `container: {kind: "project", id}`, `object: "utterance"`; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **161 Punkte**, Tabelle `memxwjne4af.2224`, **rev 76** (unverändert = „Befund“ leer); Kopf `memxwjne4af.43` (Stand V311), `.281` („1–161“; Zahl per `find`-Ersetzung „(1–161)“ ändern).
>
> **ZUERST – Entscheidungs-Doc V311 bauen** „Notiz zur Seite: Stelle, Bedeutung und Notizbuch“ (Knoten `8f646690-7185`, Tab `bb937f2b-80fb`, rev 13): **entschieden** – Enrico 13:48 „Die Dinge aus dem Doc machen wir nach deinen Vorschlägen“, alle 6 Antworten „Wie Vorschlag“. Erst als F-Punkt ins Lastenheft, dann bauen: (1) Markierung per Cmd+C beim Klick auf „+ Notiz“/Alt/⌥+N als Zitat oben in die Notiz und als Stelle an die Quelle (`navigator.clipboard.readText` nur im Klick; Frage 2: Browser fragt einmal; Frage 3: kein Feld „Was ist es“ – die erste Zeile der Notiz sagt es), (2) eingefügter „Link zu Markierung“ (`#:~:text=`) wird Quelle + Stelle, (3) neue Notizen zur Seite in Notizblock „Recherche“ je Projekt (ohne Filter „Recherche“), aufrufbar über Pad-Reiter, Notiz-Bibliothek und Portal-Kopf „»“; vorhandene „Notizblock 2–4“ bleiben (Frage 5). Heute bekommt jede Notiz ohne Sheet beim Öffnen einen neuen „Notizblock N“ (`pads.ts` `blockName`, `App.tsx` `openNoteHit`/`noteForPage`-Ereignis Z. ~3350). Am Ende das Doc um „Gebaut V312“ ergänzen und als PDF neu nach `docs/Arbeitspakete/`.
>
> **Briefkasten:** zu Beginn und **immer wieder zwischendurch von selbst** `docs/Briefkasten/an-Claude.json` lesen (Arten „Erwähnung“, „Prüfliste“, „Notiztext“). Jeden offenen Eintrag in `von-Claude.json` beantworten (neue `id`, `aufgabe`, `kommentar`, `text` „@Enrico …“, `erledigt: true`, `abhaken: true` wenn es passt); mit `python3` erst `.tmp`, dann `os.replace`. Letzte Id: **`v311-1`** (Notiztext „Verweis auf den Bereich der Seite“ → Doc V311). Der Eintrag kann noch in `an-Claude.json` stehen, bis die App abgleicht – er ist beantwortet. Änderungen an der App nur über den Chat.
>
> **Offen danach:** (a) **Alt/⌥+N** kam bei Enrico „gar nicht“ an – bei mir nicht nachzustellen; seit V311 sperren nur sichtbare modale Fenster (`shownModal()`); Prüfpunkt 159 prüft das. Kommt nichts, ggf. ein Kontroll-Ereignis (Notiz „Alt/⌥+N angekommen“ höchstens 2 s) bauen. (b) **Kontrast hell** messen (dunkel: alles ≥ 4,5 : 1). (c) Dokumente-Liste im Portal/Pad, „Von Notiz lösen“.
>
> **Lehren:** wie V310 (Dev-Server lädt sofort – python-Skript, dann `npx tsc --noEmit -p .`; Modul-Variablen an `globalThis`; eingebauter Browser: `var lt = await browser.tabs.create("http://[::1]:2910/favicon.ico"); var p = lt.page; await p.goto("http://[::1]:2910/?klein")`; ein schwebendes Pad kann Portal-Knöpfe verdecken – dann `p.evaluate(() => el.click())`; `keepForeign`; Tests nur aus `src/workspace/*.ts`; `POPUP_MAX` 2 s, Text nie unter 12 px). Neu: (8) Docs-Export als PDF ist zu groß für die Antwort – Datei in `/tmp/claude-tool-results/…` mit python (`data.bytes_b64`) nach `/mnt/user-data/outputs/` schreiben, dann `device_commit_files`.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; F-253 Schritt 6 ruht. „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte ans Ende von `PRUEFLISTE` (**hinter 161**) und ins Doc V272 (`(V312) `). `PRUEF_REV` = **8**, `PRUEF_AGAIN` = [142]. `v311.test.ts` prüft `slice(157, 161)` (158–161).
>
> **Werkzeuge** wie V302 (Test-Gerüst V157 Z. 11–17 plus `sed`-Zeilen aus V301; Übersetzen im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`). Liste **156** Dateien: erste Hälfte `head -78` (ohne `KEEP` nach Änderungen), zweite `tail -n +79` mit `KEEP=1`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`; Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V311:** **1879** grün (**156** `*.test.ts`, neu `v311.test.ts` 8, `v310` angepasst), `npx tsc --noEmit -p .` sauber.

## Was in V311 geschah

1. **Docs geprüft:** alle 33 ohne neue Kommentare, V272 rev 73 unverändert → jetzt rev 76 (Kopf V311, Punkte 158–161, „1–161“).
2. **Knopf „+ Notiz“** im Portal-Kopf (Enrico 13:29 an Prüfpunkt 4): legt die Notiz zur Seite an, egal wo der Fokus steht; immer sichtbar (`data-ovf-keep`), Tooltip mit Alt/⌥+N, Erklär-Modus, de/en; im eingebauten Browser geprüft. Prüfpunkt 4 neu (`PRUEF_REV` 8).
3. **Alt/⌥+N:** bei mir nicht nachzustellen; vorsorglich sperren nur noch sichtbare modale Fenster (`shownModal()`).
4. **„Zuständig“ nach Projekt** (Vorschlag e): Projektpersonen zuerst, Rest unter „Weitere Personen (nicht in diesem Projekt)“.
5. **Entscheidungs-Doc V311** zu Enricos Notiztext (13:38, Stelle/Bedeutung) und Chat (13:40, „Notizblock 4“), PDF in `docs/Arbeitspakete/`, Briefkasten v311-1; 13:48 entschieden „nach deinen Vorschlägen“.
5a. **Laufband im Notizblock zitterte** (Enrico 13:48): Zeichen-Zeile `.csigns` wuchs mit dem Laufband (Einträge `align-items: flex-start`) – jetzt so breit wie der Eintrag; im Browser nachgemessen. Prüfpunkt 161.
6. Prüfpunkte **158–161**, Handbuch Kap. 4 + Änderungsverzeichnis, Hilfe „Notiz und Quelle“ de/en, Lastenheft „Gebaut V311“, APP_VERSION V311, Live-Projekt V311 (241 F-Punkte, 193 fertig, 18 teilweise, 26 offen).

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (161 Punkte). Neu bzw. geändert: **4** „+ Notiz“ im Portal-Kopf, **158** „+ Notiz“ mit der Tastatur, **159** Alt/⌥+N bei offenem Fenster anderswo, **160** „Zuständig“ nach Projekt, **161** Laufband im Notizblock. Befunde als Kommentar am Prüfpunkt oder „@Claude …“ im Notiztext – danach **Speichern**.
