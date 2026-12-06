# V305 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V305 · Nächster Chat: **V306 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V306 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V305“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V304_Uebergabe_E-Sources.md` (**33 Docs**: 28 per `grep` wie V275 plus V245 `2d141367-…`, V247 `f9023c68-…`, V272 `a1559ad3-8709-4c66-8087-308f3f2adfe1`, V282 `5a1a7853-…`, V303 `93f849f9-0fab-4418-ba4b-aae0b1b76ca6`; die alten Kommentarlisten in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **136 Punkte**, Tabelle `memxwjne4af.2224`, **rev 66** (unverändert = „Befund“ leer). Neue Zeilen: `update` mit `engine: "prose"`, `payload: {ops: [{op: "insert", target: {kind: "blocks", ids: ["memxwjne4af.2224"]}, side: "end", source: {from: {kind: "inline", content: [{type: "tableRow", content: [tableCell × 4]}]}, as: "blocks"}}]}`; Kopf: Absätze `memxwjne4af.43` (Stand) und `.281` („(1–136)“) per `search` mit `blocks: {first, last}` lesen, dann `replace` mit `ifHash`/`ifRev`, `as: "markdown"`.
>
> **ZUERST:** (1) **Briefkasten** lesen: `docs/Briefkasten/an-Claude.json` – offene Erwähnungen an Claude **beantworten** in `von-Claude.json` (neue `id`, `aufgabe`, `kommentar` = Kommentar-Id, `text`, `erledigt: true`); C5: nur antworten, Änderungen an der App nur über den Chat. Datei mit `python3` schreiben (erst `.tmp`, dann `os.replace`). Der Briefkasten verbindet sich seit V305 **von selbst** über den Dev-Server (`/__briefkasten/`). (2) Enricos Rückmeldung zu den Kennzeichen abwarten (Rahmen ≈ 10 %, Bild ohne Farbring, Kennzeichen neben dem Logo, in den Mitteilungen).
>
> **Danach (Vorschläge, „Wir bauen nach deinen Vorschlägen“):** (a) Kennzeichen auch in Zuständig-Auswahl, Ressourcentabelle, Kommentarliste am Kartenfenster prüfen (alles nutzt `PersonBadge` → `KennFace`); `Avatar` in der Begrüßung. (b) Englische Texte für `MAIL_TEXT` (Briefkasten, `boxAuto`) und die Fassungen-Liste nach `terms.en.ts`. (c) Kontrast der Glocke/Liste und der neuen Kennzeichen-Auswahl in hell messen. (d) Vorschläge aus V302/V303: Dokumente-Liste im Portal/Pad; „Mehrere …“ für Dokumente um „Von Notiz lösen“; Sortieren in „Alle Aufgaben“; weitere Felder auf `useKeptDraft`. Funktion vor Design.
>
> **WICHTIG – Lehren:** (1) Der Dev-Server lädt jede gespeicherte Datei sofort in Enricos localhost – **nie einen halbfertigen Zwischenstand speichern**; größere Änderungen erst ganz schreiben (python-Skript mit allen Ersetzungen auf einmal). (2) **Im eingebauten Browser nie Knöpfe per Textsuche anklicken** (V305: ein „Profil“-Treffer war der Erledigt-Kreis von Prüfpunkt 48 – sofort zurückgesetzt). Gezielt über Klasse/Rolle gehen (Profil: `button.tb-gear` → Menü „Profil …“ bzw. jetzt `button.tb-me`). (3) Kopfleisten-Knopfregeln greifen auf alles in `.toolbar` durch – Fenster an der Kopfleiste stehen jetzt in den `:not(.news__panel *, …)`-Listen; neue Fenster dort ebenso ausnehmen. (4) Das Claude-Logo (Anthropic) nicht nachbauen – Enrico kann ein Bild unter Personen › Claude selbst setzen.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; F-253 Schritt 6 ruht. „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte ans Ende von `PRUEFLISTE` (**hinter 136**) und ins Doc V272 (`(V306) `). `PRUEF_REV` = 5. `v305.test.ts` prüft `slice(127, 136)`.
>
> **Browser:** erster Aufruf `console.log(await browser.tabs.list())`; leere Sitzung → `var lt = await browser.tabs.create("http://localhost:2910/?klein", {active: true})`. Der eingebaute Browser hat eigene Daten (nicht Enricos Chrome) – dort nichts an Enricos Inhalten ändern; Darstellung lieber mit eingefügten Testelementen prüfen und wieder entfernen.
>
> **Werkzeuge** wie V302 (Test-Gerüst V157 Z. 11–17). Liste **150** Dateien: erste Hälfte `head -75`, zweite `tail -n +76` (mit `KEEP=1`). Der Ersatz kennt kein `.not.toHaveProperty` – `expect('x' in o).toBe(false)`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`; Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V305:** **1811** grün (**150** `*.test.ts`, neu `v305.test.ts` 13), `npx tsc --noEmit -p .` sauber. Dateiformat neu: `Profile.hex`/`photo`, `Person.hex`/`photo` (optional).

## Was in V305 geschah

1. **Docs geprüft:** alle 33 ohne neue Kommentare, V272 rev 64. Doc V303 als PDF nach `docs/Arbeitspakete/V303_Claude_als_Person.pdf`.
2. **Briefkasten automatisch** (Enrico 11:02): Dev-Server-Middleware in `vite.config.ts`, `mailbox.ts` nutzt sie zuerst; Test bestanden (Antwort kam an, „Erledigt“ nimmt sie aus den Mitteilungen). Zweiter Testkommentar `v305-1` an `pruef-1` liegt in `von-Claude.json`.
3. **Kennzeichen** (Enrico 11:08–11:24): eigene Farbe per Farbmischer, Profilbild (rund, Glasrand ≈ 10 %, ohne Farbring), gleiche Auswahl für jede Person (`KennPick.tsx`), Claude „C“, eigenes Kennzeichen neben dem Logo (`.tb-me`), Absender in den Mitteilungen. Profil „ES“ rot hatte Enrico selbst zurückgestellt.
4. **Mitteilungen ohne „Ei“** und gleich breite Knöpfe; **Laufband** läuft wieder (Messfehler).
5. **Andock-Anzeige überall** (gemeinsame CSS-Variablen; feste Main Stage grau; „kein Ziel“ am Ort in Slots, Pads, Cockpit-Radar, Layout-Modus).
6. **Design:** innerer Rahmen in Aufgabenzeilen weg, Pads/Slots innen eckig.
7. **Online voll benutzbar:** nur Claudes Angaben an `es-n-…` geschützt (`CLAUDE_FIELDS`), eigene Ergänzungen überleben neue Fassungen.
8. Prüfpunkte **128–136**, Doc V272 rev 66, Handbuch Kap. 5 + Änderungsverzeichnis, Lastenheft „Gebaut V305“, APP_VERSION V305, Live-Projekt V305.

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (136 Punkte). Neu: **128** Briefkasten von selbst, **129** eigene Kennfarbe, **130** Profilbild, **131** Kennzeichen je Person / Claude „C“, **132** Ziehen ohne Ziel, **133** Zeilen ohne inneren Rahmen, **134** Laufband, **135** Mitteilungen ohne „Ei“, **136** Online voll benutzbar.
