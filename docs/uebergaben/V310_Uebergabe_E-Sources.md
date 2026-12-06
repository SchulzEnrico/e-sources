# V310 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V310 · Nächster Chat: **V311 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V311 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V310“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V306_Uebergabe_E-Sources.md` (**33 Docs**: 28 per `grep` wie V275 plus V245 `2d141367-fad9-4ab4-aa3e-e97179821286`, V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`, V272 `a1559ad3-8709-4c66-8087-308f3f2adfe1`, V282 `5a1a7853-2e38-4010-8ea0-2c33901dc692`, V303 `93f849f9-0fab-4418-ba4b-aae0b1b76ca6`; `mcp__Claude_Docs__query` mit `container: {kind: "project", id}`, `object: "utterance"`; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **157 Punkte**, Tabelle `memxwjne4af.2224`, **rev 73** (unverändert = „Befund“ leer); Kopf `memxwjne4af.43` (Stand V310), `.281` („1–157“).
>
> **ZUERST – Briefkasten:** zu Beginn und **immer wieder zwischendurch von selbst** `docs/Briefkasten/an-Claude.json` lesen (Arten „Erwähnung“, „Prüfliste“, „Notiztext“). Jeden offenen Eintrag in `von-Claude.json` beantworten (neue `id`, `aufgabe`, `kommentar` = Kommentar-Id bzw. Text-Schlüssel, `text` „@Enrico …“, `erledigt: true`, **`abhaken: true`**, wenn Enrico schreibt, dass es passt); mit `python3` erst `.tmp`, dann `os.replace`; bestehende Antworten behalten. Letzte Ids: **`v310-1`** (Punkt 3 abgehakt), **`v310-2`**, **`v310-3`** (Punkt 4, Rückfrage). Stand bei Übergabe: **nichts offen**. Änderungen an der App nur über den Chat.
>
> **Offen:**
> 1. **Prüfpunkt 4 (Alt/⌥+N):** Enrico 13:20 „Da passiert weiterhin nichts“. Bei mir (eingebauter Browser, Fokus auf dem Portal-Tab) legt Alt/⌥+N jetzt die Notiz an. Vermutung: Fokus stand in der Webseite (fremdes iframe schluckt die Taste). Rückfrage v310-3 gestellt (Tab anklicken, ging das Menü „New“ auf?). Je nach Antwort weiter: ggf. aktives Portal beim Klick auf den Tab prüfen (`active`), `pageOfActive` in `App.tsx`.
> 2. Vorschläge: (a) **Kontrast hell** messen (dunkel gemessen: alles ≥ 4,5 : 1; Mess-Skript `scan` in der Chat-Mitschrift V310: Farbe gegen gestapelte Hintergründe); unter 12 px nur Zeichen/Zahlen (Lineal, Zähler, „PULL TO SEARCH“ 8 px) – mit Enrico klären. (c) Dokumente-Liste im Portal/Pad, „Von Notiz lösen“, `MentionField` mit `useKeptDraft`. (e) Namensvorschläge: auch die Auswahl „Zuständig“ dem Projekt-Filter folgen lassen? (gleiche Regel, `mentionScope.ts`).
>
> **Lehren:** (1) Dev-Server lädt jede gespeicherte Datei sofort – größere Änderungen als python-Skript, danach `npx tsc --noEmit -p .`. (2) Modul-Variablen an `globalThis`. (3) Eingebauter Browser: `var lt = await browser.tabs.create("http://[::1]:2910/favicon.ico"); var p = lt.page; await p.goto("http://[::1]:2910/?klein")`; Source Desk: Rad „Arbeitsweise dieses Desks“ fokussieren, `ArrowDown` **langsam** (900 ms Pause je Schritt, sonst überspringt das Rad). Tasten: `p.keyboard.press('Alt+n')` (nicht `Alt+KeyN`). (4) **Der eingebaute Browser schreibt denselben Briefkasten** – `keepForeign` behält Fremdes; seit V310 kennt ein Stand auch Text-Schlüssel (`text-…`). (5) Test-Skript `run.sh` mit `KEEP=1` nimmt alte Übersetzungen – nach Änderungen an Tests ohne `KEEP` laufen lassen. (6) Tests nur aus `src/workspace/*.ts` – reine Logik dorthin (z. B. `tipPlace.ts`). (7) `POPUP_MAX` 2 s, Text nie unter 12 px, keine Höchstbreite an der Adresszeile.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; F-253 Schritt 6 ruht. „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte ans Ende von `PRUEFLISTE` (**hinter 157**) und ins Doc V272 (`(V311) `). `PRUEF_REV` = **7**, `PRUEF_AGAIN` = [142]. `v310.test.ts` prüft `slice(153, 157)`.
>
> **Werkzeuge** wie V302 (Test-Gerüst V157 Z. 11–17 plus `sed`-Zeilen aus V301; Übersetzen im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`). Liste **155** Dateien: erste Hälfte `head -77`, zweite `tail -n +78` (mit `KEEP=1`). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`; Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V310:** **1871** grün (**155** `*.test.ts`, neu `v310.test.ts` 11, `v307`/`v308` angepasst), `npx tsc --noEmit -p .` sauber.

## Was in V310 geschah

1. **Docs geprüft:** alle 33 ohne neue Kommentare, V272 rev 72 unverändert → jetzt rev 73 (Punkte 154–157, Kopf V310, „1–157“).
2. **Briefkasten:** Punkt 3 beantwortet und abgehakt; Punkt 4 zweimal beantwortet (Fix + Rückfrage).
3. **Fehler „beantwortete @Claude im Notiztext kommt zurück“:** `keepForeign` kennt jetzt Text-Schlüssel (Absatz-Prüfsumme oder vermerkte Antwort) – im Briefkasten bestätigt.
4. **Alt/⌥+N im Source Desk** legt sofort die Notiz zur Seite an (`pageOfActive`, `newNoteHere`); Prüfpunkt 4 neu formuliert (`PRUEF_ALT[4]`, `PRUEF_REV` 7), Hilfe „New › Note“ de/en.
5. **Namensvorschläge folgen dem Projekt-Filter** (Enrico 12:59): `mentionScope.ts` `mentionPersons` in `MentionField` und `NoteTab`.
6. **Tooltips immer ganz im Fenster** (Enrico 13:00): `tipPlace.ts`, genutzt in `Tooltip.tsx` und `AbbrevTips.tsx`.
7. **Glocke „Bei Claude offen (n)“** (Vorschlag d), Texte de/en.
8. **Kontrast dunkel gemessen** (Vorschlag a): ohne Befund.
9. Prüfpunkte **154–157**, Handbuch Kap. 4 + Änderungsverzeichnis, Lastenheft „Gebaut V310“, APP_VERSION V310, Live-Projekt V310 (241 F-Punkte, 193 fertig, 18 teilweise, 26 offen).

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (157 Punkte). Neu: **154** Alt/⌥+N zur Seite, **155** Namensvorschläge nur fürs Projekt, **156** Tooltip ganz im Fenster, **157** Bei Claude offen. Befunde als Kommentar am Prüfpunkt oder als „@Claude …“ im Notiztext – danach **Speichern**.
