# V304 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V304 · Nächster Chat: **V305 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V305 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V304“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V302_Uebergabe_E-Sources.md` (**33 Docs**: 28 per `grep` wie V275 plus V245 `2d141367-…`, V247 `f9023c68-…`, V272 `a1559ad3-8709-4c66-8087-308f3f2adfe1`, V282 `5a1a7853-…`, V303 `93f849f9-0fab-4418-ba4b-aae0b1b76ca6`). Doc V272 Knoten `6b68f17f-6a96`: **127 Punkte**, Tabelle `memxwjne4af.2224`, **rev 64** (unverändert = „Befund“ leer). **Neue Zeilen (Grammatik geändert):** `update` mit `engine: "prose"`, `payload: {ops: [{op: "insert", target: {kind: "blocks", ids: [Tabellen-Id]}, side: "end", source: {from: {kind: "inline", content: [tableRow …]}, as: "blocks"}}]}`.
>
> **ZUERST:** (1) **Briefkasten-Test** abschließen: Enrico verbindet in Chrome Glocke › „Ordner wählen …“ › `docs/Briefkasten`; `von-Claude.json` (Antwort `v304-test-1` an `pruef-1`) liegt bereit. Prüfen, ob `an-Claude.json` entstanden ist; Erwähnungen an Claude darin **beantworten** (neue `id`, `erledigt: true`, `kommentar` = Kommentar-Id) – C5: nur antworten, Änderungen an der App nur über den Chat. (2) **Doc V303 als PDF** nach `docs/Arbeitspakete/V303_Claude_als_Person.pdf` (in V304 nicht geschafft; `export` braucht als `file` die Tab-Id **`ff3908ff-f203`**, nicht den Knoten). (3) Enricos Profil: Kennzeichen „ES“ rot kommt aus dem Profilnamen „Enrico Schulz“ + Farbe Rot – nachfragen, ob gesetzt.
>
> **Danach (offen aus V303/V304):** (a) **Gestreifte Andock-Anzeige überall** (#globalesUXUI): alle Zieh-Stellen sammeln, eine gemeinsame Anzeige (Rand = andocken, Mitte = tauschen, grau = geht nicht; ohne Ziel Meldung am Ort). (b) **Online voll benutzbar** auch für Interessenten: Live-Sperre `liveProject.ts` (`lock`, `keepLive`) – nur Claudes Felder sperren. (c) **Design:** **innerer Rahmen** um den Titel in jeder Aufgabenzeile weg (Enrico 10:15: „macht das Design nicht hochwertig“) und **innere Rundung** in Pads/Slots – innen eckig. Funktion vor Design.
>
> **WICHTIG – Lehre aus dem Datenverlust 10:16:** Der Dev-Server lädt jede gespeicherte Datei sofort in Enricos localhost. **Nie einen halbfertigen Zwischenstand speichern**, der beim Laden wirft (Aufruf vor Import, Funktion zwischen Dateien verschieben): erst vollständig schreiben, dann speichern. Seit V304 schützt `loadGuard.ts`, aber Fehler beim Rendern bleiben möglich.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; F-253 Schritt 6 ruht. „So automatisiert wie möglich“, „Wir bauen nach deinen Vorschlägen“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte ans Ende von `PRUEFLISTE` (**hinter 127**) und ins Doc V272 (`(V305) `). `PRUEF_REV` = 5. `v304.test.ts` prüft `slice(120, 127)`.
>
> **Browser:** erster Aufruf `console.log(await browser.tabs.list())`; leere Sitzung → `var lt = await browser.tabs.create("http://localhost:2910/?klein", {active: true})` (große Seitenansicht). Der eingebaute Browser hat **kein `showDirectoryPicker`** (zeigt „Briefkasten geht nur in Chrome …“) und keinen Abgleich.
>
> **Werkzeuge** wie V302 (Test-Gerüst V157 Z. 11–17, `sed`-Zeilen V301, `tp.js`). Liste **149** Dateien: erste Hälfte `head -74`, zweite `tail -n +75` (mit `KEEP=1`). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`; Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen. **Dateien schreiben:** `device_commit_files` verlangt bei vorhandenen Dateien vorher `device_stage_files` (mtime); kleine Änderungen lieber mit `python3` in `device_bash`.

**Tests V304:** **1798** grün (**149** `*.test.ts`, neu `v304.test.ts` 17), `npx tsc --noEmit -p .` sauber. Dateiformat: `NoteEvent.seen`/`done` (optional), `Person.kind` `assistant`; neue Gerätespeicher `esource.workspace.rescue.<ms>`, IndexedDB `esource.mailbox`.

## Was in V304 geschah

1. **Docs geprüft:** alle 33 ohne neue Kommentare, V272 rev 63, V282 rev 6.
2. **Doc V303 gebaut:** C3 gelesen/erledigt je Person (`comments.ts`, `notes.ts` Laden, `staleMerge.unionTrail`), C4 Claude als Person (`persons.ts` `CLAUDE_ID`, `CLAUDE_INITIALS` „AC“, Farbe 4 Orange; `focusLoad.ts`, `PersonCockpit.tsx`), C1/C2/C5 Briefkasten (`workspace/mailbox.ts`, Aktion `mailIn`), C7 Glocke „Mitteilungen“ (`NewsBell.tsx` in `App.tsx` `.tb-end`, aus `Overview.tsx` entfernt), C8 `CommentSigns` (TaskDesk, Pad-Notizblock, LibraryNotes).
3. **Wünsche Enrico:** Erwähnung läuft auch selbst geschrieben bis „Erledigt“ (`commentSeen.newsForMe`, Knopf in `CardComments.tsx`); Laufband nur bei Platzmangel, ~40 px/s, Abstand = ganze Breite (`TickerRun` in `SheetViews.tsx`), Kennzeichen je Kommentar; Cockpit öffnet in der Ansicht, aus der es kommt (`toggleOverview`); Glas-Design für Glocke (`.tb-bell`), Cockpit-Knopf (`.focus-meter`), Desk-Punkt und alle Personen-Kennzeichen (`:root .avatar.kenn`).
4. **Datenverlust 10:16 (Ursache Claude) und Rettung:** Zwischenstand in `notes.ts` warf beim Laden → `loadWorkspace` fiel auf leeren Stand zurück und speicherte → Gist verteilte ihn. Neu: `loadGuard.ts` (nie speichern/senden nach Ladefehler, Rettungskopie, Meldung), `useGistSync` `shrinks` (nie still < ½ Notizen übernehmen/senden; „Trotzdem von dort holen“), **„Frühere Fassungen …“** im Abgleich (`gist.ts` `listVersions`/`fetchVersion`, `useGistSync.restoreVersion`, „Laden“ in der Zeile). Enrico hat die Fassung **10:14 (485 Notizen)** geladen – Stand wieder da. Prüfliste wird bei Fehlen samt Punkten neu angelegt (`pruefliste.ts`).
5. Prüfpunkte **121–127**, Doc V272 rev 64, Handbuch Kap. 5, 11 + Änderungsverzeichnis, Lastenheft „Gebaut V304“, APP_VERSION V304, Live-Projekt V304.

## Offen für V305

- Siehe Startanweisung (Briefkasten-Test, PDF Doc V303, Profil ES; Andock-Anzeige, Online voll benutzbar, innerer Rahmen/innere Rundung).
- Fokus-Prüfungen (79, 81, 82, 85, 88, 92, 95–127); Kontrast der neuen Glocke/Liste in hell messen.
- „Trotzdem von dort holen“ und die Texte der Fassungen-Liste noch nach `terms.ts` (+ `terms.en.ts`) holen.
- Vorschläge aus V302/V303: Dokumente-Liste im Portal/Pad; „Mehrere …“ für Dokumente um „Von Notiz lösen“; Sortieren in „Alle Aufgaben“; weitere Felder auf `useKeptDraft`.

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (127 Punkte). Neu: **121** Erwähnung bis erledigt, **122** Glocke „Mitteilungen“, **123** „@Claude“, **124** Briefkasten, **125** Zeichen in weiteren Listen, **126** Cockpit-Ansicht, **127** Ladefehler/Frühere Fassungen.
