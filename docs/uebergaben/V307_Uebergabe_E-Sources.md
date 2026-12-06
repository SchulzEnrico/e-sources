# V307 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V307 · Nächster Chat: **V308 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V308 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V307“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V306_Uebergabe_E-Sources.md` (**33 Docs**: 28 per `grep` wie V275 plus V245 `2d141367-fad9-4ab4-aa3e-e97179821286`, V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`, V272 `a1559ad3-8709-4c66-8087-308f3f2adfe1`, V282 `5a1a7853-2e38-4010-8ea0-2c33901dc692`, V303 `93f849f9-0fab-4418-ba4b-aae0b1b76ca6`; `mcp__Claude_Docs__query` mit `container: {kind: "project", id}`, `object: "utterance"` – leere `items` = keine Kommentare; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **143 Punkte**, Tabelle `memxwjne4af.2224` (Spalten Nr · Punkt · Erwartet · Befund), **rev 69** (unverändert = „Befund“ leer). Neue Zeilen und Kopf wie in V306 beschrieben (`memxwjne4af.43` Stand, `.281` „(1–143)“; Suche mit `{kind: "search", text: "…"}`).
>
> **ZUERST:** (1) **Briefkasten** `docs/Briefkasten/an-Claude.json` – offene Erwähnungen in `von-Claude.json` beantworten (wie V306). (2) Enricos Rückmeldungen zu **V306 und V307** (Claude-Zeichen, Rahmen, @-Vorschläge; Kommentare im Pad, Sortieren in „Alle Aufgaben“, Prüfpunkt 142 zurück).
>
> **Danach (Vorschläge, „Wir bauen nach deinen Vorschlägen“):** (a) **Kontrast messen** in hell und dunkel: Glocke/Liste, Kennzeichen-Auswahl, `.kcm__suggest`, die Kommentare im Pad (`.nblock__main .kcm`) und das Rad „Sortieren“ in der schmalen Task-Desk-Leiste (Platz prüfen – bricht die Leiste um?). (b) **Merker in den Arbeitsstand:** Der Prüflisten-Merker `esource.pruefliste.v2` liegt je Gerät getrennt vom Stand – besser als Feld am Sheet speichern (wird mit dem Stand zusammen gespeichert und abgeglichen); dabei `parseWorkspace` für Views prüfen. Weitere Modul-Variablen in `storage.ts`/`useWorkspace.ts`, die beim Neuladen von Modulen verloren gehen könnten, suchen (`^let ` in `src/workspace`). (c) V302/V303: Dokumente-Liste im Portal/Pad; „Mehrere …“ für Dokumente um „Von Notiz lösen“; weitere Felder auf `useKeptDraft` (MentionField hat noch keinen eigenen Entwurf – Entwurf hängt am Aufrufer). (d) `MentionField` für weitere Stellen nutzen, sobald es dort Personen-Erwähnungen gibt (Feedback hat keine). Funktion vor Design.
>
> **WICHTIG – Lehren:** (1) Der Dev-Server lädt jede gespeicherte Datei sofort in Enricos localhost – **nie einen halbfertigen Zwischenstand speichern**; größere Änderungen als ein python-Skript, danach sofort `npx tsc --noEmit -p .`. (2) **V307: Modul-Variablen gehen beim Neuladen eines Moduls verloren** – wer sich etwas über Speichervorgänge hinweg merken muss, hängt es an `globalThis` (Muster `HOLD` in `storage.ts`). (3) Im eingebauten Browser nie Knöpfe per Textsuche anklicken; gezielt über Klasse/Rolle. `browser.tabs.list()` zeigt nur Tabs, auf die diese Sitzung schon gewirkt hat – ein alter localhost-Tab kann unsichtbar weiterlaufen. (4) Kopfleisten-Knopfregeln greifen auf alles in `.toolbar` durch. (5) Claudes Zeichen kommt aus `web/src/assets/claude-mark.png` – nicht nachbauen. (6) Neue getönte `.is-sel`-Flächen in die Regel `:is(…).is-sel { --faded: var(--muted-sel); }`; Text nie unter 12 px.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; F-253 Schritt 6 ruht. „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte ans Ende von `PRUEFLISTE` (**hinter 143**) und ins Doc V272 (`(V308) `). `PRUEF_REV` = 5, `PRUEF_AGAIN` = [142]. `v307.test.ts` prüft `slice(141, 143)`.
>
> **Browser:** erster Aufruf `console.log(await browser.tabs.list())`; leere Sitzung → `var lt = await browser.tabs.create("http://localhost:2910/?klein", {active: true})`. Eigene Daten, nicht Enricos Chrome.
>
> **Werkzeuge** wie V302 (Test-Gerüst V157 Z. 11–17; `run.sh` mit `KEEP=1`). Liste **152** Dateien: erste Hälfte `head -76`, zweite `tail -n +77`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`; Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V307:** **1832** grün (**152** `*.test.ts`, neu `v307.test.ts` 13), `npx tsc --noEmit -p .` sauber.

## Was in V307 geschah

1. **Docs geprüft:** alle 33 ohne neue Kommentare, V272 rev 68 → 69 (Punkte 142–143, Kopf V307, „1–143“). Briefkasten: nichts offen. Keine Rückmeldung zu V306 im Chat.
2. **@-Vorschläge überall:** Baustein `MentionField.tsx`; `CardComments` nutzt ihn; Kommentare jetzt auch im **Pad** und in der **Aufgaben-Bühne** (im Browser geprüft).
3. **Rad „Sortieren“ in „Alle Aufgaben“:** Termin · Wichtig zuerst · Titel A–Z · Nach Sheet, je Gerät gemerkt, auch in der schmalen Leiste.
4. **Datenverlust-Fund:** Prüfpunkt 142 ging verloren, weil der Dev-Server `storage.ts` neu lud und die Modul-Variable `known` auf `null` fiel → Seite überschrieb ohne Zusammenführen. Regel „Ein Neuladen von Modulen vergisst nichts“ (`globalThis`), Punkt 142 kommt einmal wieder (`PRUEF_AGAIN`).
5. Prüfpunkte **142–143**, Handbuch Kap. 5 + Änderungsverzeichnis, Lastenheft „Gebaut V307“, APP_VERSION V307, Live-Projekt V307.

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (143 Punkte). Neu: **142** Kommentieren im Pad und in der Aufgaben-Bühne, **143** „Alle Aufgaben“ sortieren. Falls 142 bei dir fehlte: nach dem Neuladen ist er wieder da.
