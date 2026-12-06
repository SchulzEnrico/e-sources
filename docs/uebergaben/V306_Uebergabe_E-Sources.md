# V306 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V306 · Nächster Chat: **V307 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V307 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V306“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V305_Uebergabe_E-Sources.md` (**33 Docs**: 28 per `grep` wie V275 plus V245 `2d141367-fad9-4ab4-aa3e-e97179821286`, V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`, V272 `a1559ad3-8709-4c66-8087-308f3f2adfe1`, V282 `5a1a7853-2e38-4010-8ea0-2c33901dc692`, V303 `93f849f9-0fab-4418-ba4b-aae0b1b76ca6`; `mcp__Claude_Docs__query` mit `container: {kind: "project", id}`, `object: "utterance"` – leere `items` = keine Kommentare; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **141 Punkte**, Tabelle `memxwjne4af.2224`, **rev 68** (unverändert = „Befund“ leer). Neue Zeilen: `update` mit `engine: "prose"`, `payload: {ops: [{op: "insert", target: {kind: "blocks", ids: ["memxwjne4af.2224"]}, side: "end", source: {from: {kind: "inline", content: [tableRow × n, je 4 tableCell mit paragraph]}, as: "blocks"}}]}`; Kopf: `read` mit `payload: {kind: "search", blocks: {first: "memxwjne4af.43", last: "memxwjne4af.281"}}` liefert `forms` (replace mit `ifHash`/`ifRev`, `as: "markdown"`, **Feedback** und **Alt/⌥+F** fett).
>
> **ZUERST:** (1) **Briefkasten** lesen: `docs/Briefkasten/an-Claude.json` – offene Erwähnungen an Claude **beantworten** in `von-Claude.json` (neue `id`, `aufgabe`, `kommentar` = Kommentar-Id, `text`, `erledigt: true`); C5: nur antworten, Änderungen an der App nur über den Chat. Datei mit `python3` schreiben (erst `.tmp`, dann `os.replace`). (2) Enricos Rückmeldungen zu V306 (Claude-Zeichen 80 %, Rahmen 6,5 % hell, @-Vorschläge).
>
> **Danach (Vorschläge, „Wir bauen nach deinen Vorschlägen“):** (a) **@-Vorschläge überall**, wo man Kommentare oder Erwähnungen schreibt (Notizblock/Pad-Kommentare, Feedback?) – Logik liegt fertig in `comments.ts` (`mentionQuery`, `mentionMatches`, `applyMention`), Editor in `CardComments.tsx` als Vorlage → in einen Baustein `MentionField` ziehen. (b) Kontrast der Glocke/Liste, der Kennzeichen-Auswahl und der neuen Vorschlagsliste `.kcm__suggest` in hell messen. (c) `NOTES_LAYOUT_TEXT` hat EN über `NOTES_LAYOUT_EN` (ok); Rest-Lücken in `terms.en.ts` nur bei Bedarf. (d) Vorschläge aus V302/V303: Dokumente-Liste im Portal/Pad; „Mehrere …“ für Dokumente um „Von Notiz lösen“; Sortieren in „Alle Aufgaben“; weitere Felder auf `useKeptDraft`. Funktion vor Design.
>
> **WICHTIG – Lehren:** (1) Der Dev-Server lädt jede gespeicherte Datei sofort in Enricos localhost – **nie einen halbfertigen Zwischenstand speichern**; größere Änderungen erst ganz schreiben (python-Skript mit allen Ersetzungen auf einmal) und gleich danach `npx tsc --noEmit -p .` (V306: drei überzählige Importe standen kurz offen). (2) **Im eingebauten Browser nie Knöpfe per Textsuche anklicken**; gezielt über Klasse/Rolle (`button.tb-me` = Profil). (3) Kopfleisten-Knopfregeln greifen auf alles in `.toolbar` durch – neue Fenster dort in die `:not(.news__panel *, …)`-Listen. (4) Claudes Zeichen kommt aus Enricos Datei `web/src/assets/claude-mark.png` – nicht nachbauen oder ersetzen. (5) Neue getönte `.is-sel`-Flächen in die Regel `:is(…).is-sel { --faded: var(--muted-sel); }` aufnehmen (Test `zurueckgenommen`); Text nie unter 12 px (Test `v286`).
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; F-253 Schritt 6 ruht. „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte ans Ende von `PRUEFLISTE` (**hinter 141**) und ins Doc V272 (`(V307) `). `PRUEF_REV` = 5. `v306.test.ts` prüft `slice(136, 141)`.
>
> **Browser:** erster Aufruf `console.log(await browser.tabs.list())`; leere Sitzung → `var lt = await browser.tabs.create("http://localhost:2910/?klein", {active: true})`. Der eingebaute Browser hat eigene Daten (nicht Enricos Chrome) – dort nichts an Enricos Inhalten ändern.
>
> **Werkzeuge** wie V302 (Test-Gerüst V157 Z. 11–17; `run.sh` mit `KEEP=1` überspringt das Übersetzen). Liste **151** Dateien: erste Hälfte `head -75`, zweite `tail -n +76`. Der Ersatz kennt kein `.not.toHaveProperty` – `expect('x' in o).toBe(false)`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`; Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V306:** **1819** grün (**151** `*.test.ts`, neu `v306.test.ts` 8), `npx tsc --noEmit -p .` sauber.

## Was in V306 geschah

1. **Docs geprüft:** alle 33 ohne neue Kommentare, V272 rev 66 → 68 (Punkte 137–141, Kopf V306, „1–141“). Briefkasten: nichts offen.
2. **Claude-Zeichen** (Enrico 11:40/11:41): Enricos Icon als Maske im Kennzeichen, 80 % groß, Schriftfarbe auf Kennfarbe; eigenes Bild geht vor.
3. **Rahmen um Profilbilder** (11:42): ein Drittel schmaler (≈ 6,5 %), heller.
4. **Namensvorschläge hinter „@“** (11:45): Liste direkt unter dem Kommentarfeld, voller Name + Kennzeichen, Tastatur und Klick, „Keine Person …“ am Ort; Claude auch in „@ Person …“.
5. **Kennzeichen des Verfassers** in der Kommentarliste am Kartenfenster.
6. **Englisch:** Mitteilungen/Briefkasten (`MAIL_TEXT`), Fassungen-Liste im Abgleich (`GIST_VERSIONS_TEXT`), Glocke R/D.
7. Prüfpunkte **137–141**, Handbuch Kap. 5 + Änderungsverzeichnis, Lastenheft „Gebaut V306“, APP_VERSION V306, Live-Projekt V306.

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (141 Punkte). Neu: **137** Claude-Zeichen, **138** Rahmen um Profilbilder, **139** @-Vorschläge, **140** Kennzeichen in der Kommentarliste, **141** Mitteilungen und Fassungen auf Englisch.
