# V303 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V303 · Nächster Chat: **V304 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V304 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V303“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V302_Uebergabe_E-Sources.md` (jetzt **33 Docs**: die 32 bisherigen plus **Doc V303 `93f849f9-0fab-4418-ba4b-aae0b1b76ca6`** „Claude als Person, Mitteilungen und Briefkasten“, Knoten `bc8a5680-7122`, rev 8). Doc V272 Knoten `6b68f17f-6a96`: **jetzt 120 Punkte**, Tabelle `memxwjne4af.2224`, **rev 63** (unverändert = „Befund“ leer). Neue Zeilen: `insert` mit `target {kind:"blocks", ids:[Tabellen-Id]}`, `side:"end"`, `as:"blocks"` und `content` als Liste von `tableRow` (4 Zellen: Nr, Titel, Text, Befund leer) – Pipe-Zeilen gehen nicht. Doc V282 Knoten `49709289-ad07` rev 6.
>
> **Kommentare von Enrico lesen:** Der eingebaute Browser hat einen **eigenen Speicher** – Enricos Kommentare sind dort nicht. **Wichtig:** Was Enrico „Onlineversion“ nennt, war in V303 der **Entwicklungs-Server** (Bildschirmfoto zeigte schon den neuen V303-Text von Prüfpunkt 1; vermutlich `http://192.168.178.126:2910/`). Antwort auf meine Frage nach der Adresszeile abwarten/lesen. Bis der Briefkasten steht: Enrico schreibt den Text in den Chat oder legt „Als Datei speichern …“ nach `docs/Arbeitspakete/`.
>
> **ZUERST – Doc V303 bauen (Enrico 09:55: alle Punkte C1–C8 nach Vorschlag):**
> 1. **C3 Gelesen je Person (G2):** Kommentar `seen: {Person-Id: ms}`, Erwähnung `done: {Person-Id: ms}` im Arbeitsstand (Dateiformat: alte Stände ohne Feld = gelesen); `workspace/commentSeen.ts` (heute G1 je Gerät, `esource.commentSeen.v1`) darauf umstellen, `newsForMe` bleibt die Schnittstelle.
> 2. **C4 Claude als Person:** Eintrag „Claude“, Art „Assistent“ (neue `Person['kind']`), zählt nicht in Auslastung/Kapazität; in „@ Person …“ wählbar.
> 3. **C1/C2 Briefkasten-Ordner** `~/Projects/e-sources/docs/Briefkasten/` (gitignore!): Chrome `showDirectoryPicker` einmal, Handle in IndexedDB; App schreibt je Person `an-<Person>.json` (offene Erwähnungen: Aufgabe, Kommentar-Id, Text, Zeit) und liest `von-<Person>.json` (Antworten → Kommentar „von <Person>“ + `done`). Für **alle Personen**, Claude ist der erste. Rechte: nur Personen aus der Personenliste. Safari/iPad: Hinweis, kein Ordner.
> 4. **C5:** Claude antwortet als Kommentar und setzt „erledigt“; Änderungen an der App nur über den Chat.
> 5. **C7 Mitteilungen:** Glocke rechts in der Kopfleiste, „n neu“ mit Wort, Liste am Ort, Enter springt zur Aufgabe, „gelesen“/„erledigt“/„Alle gelesen“, berechnet aus G2. **Achtung:** Es gibt schon die Glocke **„Neuigkeiten“ im Cockpit-Kopf mit @-Erwähnungen** (V132, `workspace/watch.ts`) – darauf aufbauen bzw. zusammenführen (gleicher Aufbau), nicht doppelt bauen.
> 6. **C8:** dieselben Zeichen (`Signs`, `NewsTicker`) in **Alle Aufgaben, Notizblock, Notiz-Bibliothek**.
> Danach Doc V303 als **PDF nach `docs/Arbeitspakete/`** (in V303 aus Platzgründen nicht exportiert) und Lastenheft-Eintrag.
>
> **Danach (Rückmeldungen Enrico V303):** (a) **Gestreifte Andock-Anzeige überall** (#globalesUXUI): erst alle Stellen mit Ziehen sammeln (Pads auf allen Desks, Slots/Portale, Reiter, Kartenfenster, Cockpit-Radar …), dann eine gemeinsame Anzeige: Rand = andocken/einsetzen, Mitte = tauschen, grau = geht nicht; ohne Ziel Meldung am Ort (V302 `noTarget`). Heute nur `startNoteDrag` in `App.tsx` (Notes & Docs/Task Desk mit ≥ 2 Pads). (b) **Online voll benutzbar** auch für Interessenten (Enrico 10:00): Live-Sperre `liveProject.ts` (`lock`, `keepLive`) überdenken – Vorschlag: nur Claudes Felder gesperrt, eigene Änderungen erlaubt (Kommentare sind seit V303 frei). (c) **Design:** sichtbare innere Rundung im Innern von Pads/Slots stört (Bildschirmfoto 09:42: unten rechts im Inhaltsbereich) – innen eckig. Funktion vor Design.
>
> Schwerpunkt weiter **Recherche, Notizen, Dokumente/Docs, Tasks**; Projektmanagement (F-253 Schritt 6) ruht. **„So automatisiert wie möglich“**, **„Wir bauen nach deinen Vorschlägen“**, nicht nach neuem Wunsch fragen. Prüfliste (F-269): neue Punkte ans Ende von `PRUEFLISTE` (**hinter 120**) und kurz ins Doc V272 (Kopf `(1–120)`, `(V303) `). `PRUEF_REV` = **5**; frühere Fassungen in `PRUEF_ALT` (Text wird nur ersetzt, wenn unverändert). `v303.test.ts` prüft `slice(116, 120)`.
>
> **Browser:** Erster Aufruf `console.log(await browser.tabs.list())`. **Die Online-Version im eingebauten Browser nie offen lassen** (zweite Instanz) – nach dem Lesen Tab schließen. localhost: `var lt = await browser.tabs.create("http://localhost:2910/", {active: true})` liefert eine **sehr große Seitenansicht** (~50 000 Zeichen) – lieber `browser.tabs.create(url)` in einer Variable und danach nur gezielt lesen; ggf. vorher eine kleine Seite öffnen und dann `goto`. Laufband testen: Kommentar mit `at` in der Zukunft in `esource.workspace.v8` legen (erster Start zählt Älteres als gelesen). Kontrast: `const m = await import('/scripts/kontrastMesser.js'); await m.darstellung('dark'|'light', akzent); m.messen(el)` (überspringt `aria-hidden` – zum Messen kurz entfernen); danach `reload`.
>
> **Werkzeuge** wie V302 (Test-Gerüst aus V157 Z. 11–17, `sed`-Zeilen aus V301). Liste **148** Dateien: erste Hälfte `head -74`, zweite `tail -n +75` (mit `KEEP=1`). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`; Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V303:** **1781** grün (**148** `*.test.ts`, neu `v303.test.ts` 19), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert (neue Gerätespeicher-Schlüssel `esource.drafts.v1`, `esource.commentSeen.v1`).

## Was in V303 geschah

1. **Docs geprüft:** alle 32 ohne neue Kommentare, V272 rev 60, V282 rev 6. **Online:** Bau V302 erfolgreich (Lauf #340). Enricos Kommentar im eingebauten Browser nicht auffindbar (eigener Speicher).
2. **Regel „Nichts Getipptes geht verloren“:** `workspace/drafts.ts`, `components/useKeptDraft.ts`, `components/DraftMark.tsx`, `components/draftNet.ts` (in `main.tsx`); Kommentar neu/Bearbeiten (`CardComments.tsx`), Feedback (`FeedbackQuick.tsx`, `FB_DRAFT`), Parkplatz (`ParkingLot.tsx`). Live geprüft.
3. **Regel „Kein Fenster überschreibt ein anderes“:** `workspace/staleMerge.ts`, `storage.ts` (`known`, `noteKnown`, `newerStored`, `saveWorkspace` gibt den zusammengeführten Stand zurück), `useWorkspace.ts` (übernimmt Rückgabe, Aufwachen).
4. **Kommentare am Live-Projekt:** nie gesperrt (`LIVE_FREE`), `refreshLiveProject` behält sie.
5. **Zeichen in der Aufgabenzeile** (`workspace/rowSigns.ts`, `Signs`) und **Laufband „Neu n“** nur für Erwähnte (`workspace/commentSeen.ts`, `NewsTicker`, CSS `.tick`), bei Enge zweite Zeile; Kontrast 0 Fehler (dunkel/hell, 2 Akzente je). Live geprüft.
6. **Prüfpunkt 1 neu** (Tour einmal je Gerät; Zahnrad › Touren › Tour starten; 8 Schritte), `PRUEF_ALT`, `PRUEF_REV` 5. Prüfpunkte **117–120**, Doc V272 rev 63, Handbuch Kap. 5, 10 + Änderungsverzeichnis, Lastenheft „Gebaut V303“, APP_VERSION V303, Live-Projekt V303.
7. **Entscheidungs-Doc V303** angelegt, Enrico 09:55: alles nach Vorschlag (Spalte ausgefüllt).

## Offen für V304

- **ZUERST** Doc V303 bauen (siehe Startanweisung), dann Andock-Anzeige überall, Online voll benutzbar, innere Rundung.
- Fokus-Prüfungen (Punkte 79, 81, 82, 85, 88, 92, 95–120).
- Vorschläge Schwerpunkt aus V302: Dokumente-Liste auch im Portal/Pad; „Mehrere …“ für Dokumente um „Von Notiz lösen“; Sortieren in „Alle Aufgaben“.
- Weitere freie Textfelder mit Speichern-Knopf auf `useKeptDraft` umstellen (z. B. Notiz in `Bookmarks.tsx`); Felder mit onBlur deckt `draftNet` ab.
- F-271 Ende einer Serie erst nach Rückmeldung; Doc V272 Punkte 1–65 an `pruefliste.ts` angleichen; F-268 Graph später; F-253 Schritt 6 ruht.
- Testdaten auf localhost: „V300 Test A/B/C“, „V300 Test A/B.docx“ – dürfen weg.

## Prüfliste für Enrico

In E-Sources: Task Desk › „Prüfliste Testphase“ (120 Punkte). Neu: **1** (umgeschrieben), **117** Entwurf nach Neuladen, **118** Zeichen in der Zeile, **119** Laufband nur für Erwähnte, **120** Kommentare gehen nie verloren.
