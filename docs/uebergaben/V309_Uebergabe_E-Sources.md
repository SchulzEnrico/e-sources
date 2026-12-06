# V309 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V309 · Nächster Chat: **V310 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V310 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V309“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V306_Uebergabe_E-Sources.md` (**33 Docs**: 28 per `grep` wie V275 plus V245 `2d141367-fad9-4ab4-aa3e-e97179821286`, V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`, V272 `a1559ad3-8709-4c66-8087-308f3f2adfe1`, V282 `5a1a7853-2e38-4010-8ea0-2c33901dc692`, V303 `93f849f9-0fab-4418-ba4b-aae0b1b76ca6`; `mcp__Claude_Docs__query` mit `container: {kind: "project", id}`, `object: "utterance"`; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **153 Punkte**, Tabelle `memxwjne4af.2224` (Spalten Nr | „(Vn) Titel“ | Erwartet | Befund), **rev 72** (unverändert = „Befund“ leer); Kopf `memxwjne4af.43` (Stand), `.281` („1–153“).
>
> **ZUERST – Briefkasten (Enrico 12:48: „ab jetzt werde ich dich nicht mehr darauf hinweisen, dass es Kommentare für dich gibt … jetzt schreibe ich es dir direkt oben in den Bereich der Notiz“):** Zu Beginn und **immer wieder zwischendurch von selbst** `docs/Briefkasten/an-Claude.json` lesen. Arten: „Erwähnung“, „Prüfliste“ (Kommentar am Prüfpunkt) und **neu „Notiztext“** (Absatz mit „@Claude“ im Text einer Notiz; `kommentar` = Schlüssel `text-claude-…`). Jeden offenen Eintrag beantworten in `von-Claude.json` (neue `id`, `aufgabe`, `kommentar` = Kommentar-Id bzw. Text-Schlüssel, `text` „@Enrico …“, `erledigt: true`; **`abhaken: true`**, wenn Enrico schreibt, dass der Punkt passt/abgeschlossen werden kann); mit `python3` erst `.tmp`, dann `os.replace`; bestehende Antworten behalten. Letzte Ids: `v309-1`, `v309-2` (Prüfpunkte 1 und 2 abgehakt). Änderungen an der App nur über den Chat.
>
> **Dann Enricos offene Wünsche aus V309 (Funktion vor Design):**
> 1. **Enrico 12:59:** Bei Projekt-Filter („Nur E-Sources“ oben in der Kopfleiste) sollen die **Namensvorschläge hinter „@“ nur Personen dieses Projekts** zeigen (Kommentarfeld `MentionField` und Notiz-Editor `NoteEditor` `RefHost.persons`; Claude und ich bleiben immer drin). Allgemeine Regel: wo der Desk ein Projekt filtert, gelten Personen dieses Projekts (Projekt-Mitglieder aus dem Projekt – Datenmodell prüfen: `projects`/Rollen/AKV/Stakeholder).
> 2. **Enrico 13:00:** **Tooltip läuft oben aus dem Bild** (Bildschirmfoto: Tooltip zum Projekt-Filter/„Nur E-Sources“ in der Kopfleiste, Text „… gespeicherten Sources; jedes Portal hat zusätzlich seine eigene Auswahl · ? – im Glossar zeigen“ oben abgeschnitten). Allgemeine Regel: Tooltips immer ganz im Fenster (unter dem Element, wenn oben kein Platz).
> 3. Vorschläge aus V308: (a) **Kontrast messen** hell/dunkel (Fokus-Rahmen `.kcm__list`, Glocke, `.kcm__suggest`, neu `.nedit__at`, Kommentare, Rad „Sortieren“ in der schmalen Task-Desk-Leiste); (c) Dokumente-Liste im Portal/Pad, „Von Notiz lösen“, `MentionField` mit `useKeptDraft`; (d) in der Glocke sichtbar machen, was noch offen bei Claude liegt (begonnen: nichts gebaut – `Mb.openFor(ws, claudeOf(ws))` als Abschnitt „Bei Claude offen“ unter den Erwähnungen, Texte `MAIL_TEXT` in `terms.ts` + `terms.en.ts`).
>
> **Lehren:** (1) Dev-Server lädt jede gespeicherte Datei sofort – größere Änderungen als python-Skript, danach `npx tsc --noEmit -p .`. (2) Modul-Variablen an `globalThis`. (3) Eingebauter Browser: **nie `tabs.create("http://…/?klein")` direkt** (Riesen-Snapshot) – `var lt = await browser.tabs.create("http://[::1]:2910/favicon.ico"); var p = lt.page; await p.goto("http://[::1]:2910/?klein")`; nach Gebrauch `await lt.close()`. Source Desk dort: Rad „Arbeitsweise dieses Desks“ fokussieren, `ArrowDown`. Messen per `p.evaluate` statt Snapshot. (4) **Keine Höchstbreite an der Adresszeile** – sonst rücken die Knöpfe der Portal-Leiste nach links (Enrico 12:56 „alles verrutscht“). (5) Meldungen: **`POPUP_MAX` 2 s** in `flash.ts` – nie länger (Regel Enrico 12:55). (6) Text nie unter 12 px; neue `.is-sel`-Flächen in `:is(…).is-sel { --faded: var(--muted-sel); }`.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; F-253 Schritt 6 ruht. „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte ans Ende von `PRUEFLISTE` (**hinter 153**) und ins Doc V272 (`(V310) `). `PRUEF_REV` = **6**, `PRUEF_AGAIN` = [142]. `v309.test.ts` prüft `slice(146, 153)`.
>
> **Werkzeuge** wie V302 (Test-Gerüst V157 Z. 11–17 plus `sed`-Zeilen aus V301; Übersetzen im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`). Liste **154** Dateien: erste Hälfte `head -77`, zweite `tail -n +78` (mit `KEEP=1`). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`; Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V309:** **1860** grün (**154** `*.test.ts`, neu `v309.test.ts` 18, `v281.test.ts` angepasst), `npx tsc --noEmit -p .` sauber.

## Was in V309 geschah

1. **Docs geprüft:** alle 33 ohne neue Kommentare, V272 rev 70 unverändert → jetzt rev 72 (Punkte 147–153, Kopf V309, „1–153“).
2. **Claude hakt ab** (Enrico 12:35): Feld `abhaken: true` in Antworten (`parseReplies` → `check`, `applyReplies` → `checkTask`, einmalig). Prüfpunkte 1 und 2 so abgehakt.
3. **X in der Stack-Liste** mittig (Enrico 12:37), nachgemessen.
4. **Vorschlag b:** Prüflisten-Merker am Arbeitsstand (`Workspace.pruef`, Vereinigung mit dem Gerätemerker und im Abgleich).
5. **„@Name“ im Notiztext** erreicht die Person (Art „Notiztext“), **Namensvorschläge hinter „@“ im Notiz-Editor** (Enrico 12:48) – im Browser geprüft.
6. **Portal-Kopfzeile:** Griff ⠿ neben dem Namen (12:53); Adresszeile flacher, schmal ein kurzes Feld, das beim Fokus über die Leiste aufklappt (12:54); Knöpfe wieder an ihrem Platz (12:56).
7. **Pad-Kopf** (13:04): Art-Zeichen neben dem Griff ausgeblendet – nur noch ⠿ zum Verschieben.
8. **Meldungen höchstens 2 s** (12:55), allgemein in `flash.ts`.
9. Prüfpunkte **147–153**, Handbuch Kap. 4 + Änderungsverzeichnis, Lastenheft „Gebaut V309“, APP_VERSION V309, Live-Projekt V309 (241 F-Punkte, 193 fertig, 18 teilweise, 26 offen).

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (153 Punkte). Neu: **147** Claude hakt ab, **148** X in der Stack-Liste, **149** „@Claude“ im Notiztext, **150** Namensvorschläge im Notiztext, **151** Griff in der Kopfzeile, **152** kleine Adresszeile, **153** Meldungen höchstens 2 s. Befunde als Kommentar am Prüfpunkt oder als „@Claude …“ im Notiztext – danach **Speichern**.
