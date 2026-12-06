# V308 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V308 · Nächster Chat: **V309 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V309 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V308“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V306_Uebergabe_E-Sources.md` (**33 Docs**: 28 per `grep` wie V275 plus V245 `2d141367-fad9-4ab4-aa3e-e97179821286`, V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`, V272 `a1559ad3-8709-4c66-8087-308f3f2adfe1`, V282 `5a1a7853-2e38-4010-8ea0-2c33901dc692`, V303 `93f849f9-0fab-4418-ba4b-aae0b1b76ca6`; `mcp__Claude_Docs__query` mit `container: {kind: "project", id}`, `object: "utterance"` – leere `items` = keine Kommentare; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **146 Punkte**, Tabelle `memxwjne4af.2224`, **rev 70** (unverändert = „Befund“ leer). Neue Zeilen und Kopf wie in V306 beschrieben (`memxwjne4af.43` Stand, `.281` „(1–146)“).
>
> **ZUERST – neue Arbeitsweise (Enrico 12:16/12:17 „Ich möchte, dass wir zukünftig auf diese Weise arbeiten … finde einen Weg, wie das automatisch geht“):** Enrico schreibt seine Befunde als **Kommentar direkt an den Prüfpunkt** in E-Sources. Seit V308 landet **jeder Kommentar an einem Prüfpunkt** (Sheet „Prüfliste Testphase“, auch ohne „@Claude“) in `docs/Briefkasten/an-Claude.json` (Feld `art`: „Prüfliste“ oder „Erwähnung“). **Zu Beginn jedes Chats und immer, wenn Enrico einen Kommentar erwähnt:** `an-Claude.json` lesen, **jeden offenen Eintrag beantworten** in `von-Claude.json` (neue `id`, `aufgabe`, `kommentar` = Kommentar-Id, `text` mit „@Enrico …“, `erledigt: true`; mit `python3` erst `.tmp`, dann `os.replace`; bestehende Antworten behalten). Nur antworten – Änderungen an der App nur über den Chat (C5). Enricos Browser holt die Antworten beim Zurückkehren ins Fenster oder nach ≤ 60 s.
>
> **WICHTIG – Briefkasten und eigener Browser-Tab:** Der eingebaute Browser hat einen **eigenen Stand** (andere Notizen, ohne Enricos Kommentare). Seit V308 löscht er Enricos Einträge nicht mehr (`keepForeign`), aber er schreibt mit – localhost-Tabs nach Gebrauch schließen (`await lt.close()`). Enricos eigenen Stand kann Claude nicht lesen (Claude in Chrome war nicht verbunden) – der Briefkasten ist der Weg.
>
> **Danach (Vorschläge, „Wir bauen nach deinen Vorschlägen“):** (a) **Kontrast messen** in hell und dunkel: neue Fokus-Rahmen `.kcm__list:focus-visible`, Glocke/Liste, Kennzeichen-Auswahl, `.kcm__suggest`, Kommentare im Pad und im Kartenfenster, Rad „Sortieren“ in der schmalen Task-Desk-Leiste (bricht die Leiste um?). (b) **Prüflisten-Merker in den Arbeitsstand:** `esource.pruefliste.v2` liegt je Gerät getrennt vom Stand – besser als Feld am Sheet speichern (mit dem Stand gespeichert und abgeglichen); `parseWorkspace` für Views prüfen. Modul-Variablen geprüft: nur `storage.ts` `pruefNew` (Hinweis-Flag), `mailbox.ts` `state/handle/server` und `useGistSync.ts` `state/runner/restore*` – die richten ihre Bausteine beim Neuladen selbst neu ein, kein Datenrisiko. (c) V302/V303: Dokumente-Liste im Portal/Pad; „Mehrere …“ für Dokumente um „Von Notiz lösen“; `MentionField` mit eigenem Entwurf (`useKeptDraft`). (d) In der Glocke „Mitteilungen“ für Claude sichtbar machen, welche Prüfpunkt-Kommentare noch offen bei Claude liegen (z. B. Zeichen „an Claude“ am Kommentar). Funktion vor Design.
>
> **Lehren:** (1) Dev-Server lädt jede gespeicherte Datei sofort – nie halbfertig speichern; größere Änderungen als python-Skript, danach `npx tsc --noEmit -p .`. (2) Modul-Variablen, die etwas über Speichervorgänge hinweg merken, an `globalThis` (Muster `HOLD` in `storage.ts`, `__esMailOut` in `mailbox.ts`). (3) Im eingebauten Browser nie Knöpfe per Textsuche anklicken; `tabs.create` druckt einen riesigen Snapshot – mit `about:blank` öffnen und dann `page.goto(…)`, das spart Chat-Platz. Frischer Speicher zum Testen: `http://[::1]:2910/?klein` (eigener Ursprung). (4) Kommentare stehen im Pad als **Kartenfenster** (`.cardwin__box > .kcm`), im Notizblock unter `.nblock__main > .kcm`. (5) Claudes Zeichen aus `web/src/assets/claude-mark.png`. (6) Neue getönte `.is-sel`-Flächen in die Regel `:is(…).is-sel { --faded: var(--muted-sel); }`; Text nie unter 12 px.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; F-253 Schritt 6 ruht. „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte ans Ende von `PRUEFLISTE` (**hinter 146**) und ins Doc V272 (`(V309) `). `PRUEF_REV` = **6**, `PRUEF_AGAIN` = [142]. `v308.test.ts` prüft `slice(143, 146)`.
>
> **Browser:** erster Aufruf `console.log(await browser.tabs.list())`; dann `var lt = await browser.tabs.create("about:blank"); await lt.page.goto("http://localhost:2910/?klein")`. Eigene Daten, nicht Enricos.
>
> **Werkzeuge** wie V302 (Test-Gerüst V157 Z. 11–17, `sed`-Zeilen aus V301; Übersetzen im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`). Liste **153** Dateien: erste Hälfte `head -77`, zweite `tail -n +78` (mit `KEEP=1`). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`; Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V308:** **1842** grün (**153** `*.test.ts`, neu `v308.test.ts` 10, `v303.test.ts` angepasst), `npx tsc --noEmit -p .` sauber.

## Was in V308 geschah

1. **Docs geprüft:** alle 33 ohne neue Kommentare, V272 rev 69 → 70 (Punkte 144–146, Kopf V308, „1–146“). Briefkasten beim Start leer.
2. **Enricos Kommentar gefunden** (Prüfpunkt 1, 12:16 „@Claude Die Starttour erschein weiterhin nicht“). Ursache, warum er fehlte: Claudes Browser-Tab (anderer Stand) hatte `an-Claude.json` leer überschrieben.
3. **Allgemeine Regeln:** Kommentare an Prüfpunkten gehen immer an Claude (`pruefCommentsForClaude`, `openFor`, Feld `art`); **Kein Fenster löscht, was es nicht kennt** (`keepForeign`, `lastOut` am `globalThis`); **„@ich“ nur für mich** (`mentionsFor`).
4. **Kommentare rollen** (Enrico 12:23): im Kartenfenster und Notizblock höchstens die halbe Höhe, Liste rollt für sich, per Tab erreichbar – im Browser geprüft.
5. **Starttour:** funktioniert (frischer Browser und nach Zurücksetzen geprüft); neu Zahnrad › Touren › „Starttour beim nächsten Laden zeigen“; Prüfpunkt 1 neu (`PRUEF_REV` 6). Antwort an Enrico im Briefkasten (erledigt).
6. Prüfpunkte **144–146**, Handbuch Kap. 5 + Änderungsverzeichnis, Lastenheft „Gebaut V308“, APP_VERSION V308, Live-Projekt V308 (241 F-Punkte, 193 fertig, 18 teilweise, 26 offen).

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (146 Punkte). Neu: **144** Kommentar an einem Prüfpunkt erreicht Claude, **145** durch Kommentare rollen, **146** „@Name“ meint nur diese Person; **1** neu formuliert. **Befunde ab jetzt am besten als Kommentar direkt am Prüfpunkt.**
