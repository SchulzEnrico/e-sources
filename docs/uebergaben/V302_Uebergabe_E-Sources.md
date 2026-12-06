# V302 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V302 · Nächster Chat: **V303 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V303 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V302“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V301_Uebergabe_E-Sources.md` (32 Docs: 28 Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md` plus Doc V245 `2d141367-fad9-4ab4-aa3e-e97179821286`, V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`, V272 `a1559ad3-8709-4c66-8087-308f3f2adfe1`, V282 `5a1a7853-2e38-4010-8ea0-2c33901dc692`; `query` mit `container: {kind: "project", id}`, `object: "utterance"`, Blöcke zu 10 – leere `items` = keine Kommentare; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **jetzt 116 Punkte**, Tabelle `memxwjne4af.2224`, **rev 60** (unverändert = „Befund“ leer; Kopf mit `read`, `engine: "prose"`, `payload: {kind: "view", outline: true}`). Doc V282 Knoten `49709289-ad07` rev 6.
>
> **Feedback auch in den Kommentaren der Aufgaben lesen:** Enrico schreibt Befunde jetzt als Kommentar an die Prüflisten-Aufgaben (z. B. „@claude cmd+R …“ an Punkt 1). Im Arbeitsstand `JSON.parse(localStorage.getItem('esource.workspace.v8'))` die Notizen mit Kommentaren durchsuchen (Feld der Kommentare in `types.ts` nachsehen) – alle mit „@claude“.
>
> **ZUERST – Wunsch Enrico 06.12. 09:30 (Grundsatzfrage → erst Entscheidungs-Doc an der Seite, dann Lastenheft, dann bauen):**
> 1. **Claude als ansprechbare Person:** In „@ Person …“ und in Kommentaren als „@claude“ erwähnbar (eigener Eintrag in den Personen, z. B. Art „Assistent“); Claude sieht die dadurch entstehenden Aufgaben/Erwähnungen und erledigt sie (Ablauf: am Chat-Anfang alle offenen @claude-Erwähnungen lesen, beantworten per Kommentar, erledigt markieren – wie kommt die Antwort in den Arbeitsstand? über den eingebauten Browser in die App schreiben oder über eine Datei im Repo/Import).
> 2. **Anzeige „neuer Kommentar“ direkt in den Aufgabenlisten** (To-do, Kanban, Matrix, Alle Aufgaben, Notizblock, Bibliothek) – gelesen/ungelesen je Person.
> 3. **Mitteilungen:** eine gesammelte Anzeige aller Erwähnungen (Glocke/„Mitteilungen“ an fester Stelle, ungelesen gezählt, Klick springt zur Aufgabe, gelesen markieren).
> Im Doc: Optionen mit Vor-/Nachteilen (Datenmodell Kommentar `read`-Stand je Person, Erwähnungs-Index, wie Claude schreibt), was später davon abhängt (Mehrbenutzer, Sync), Fragen mit Vorschlag und Spalte „Antwort Enrico“. PDF nach `docs/Arbeitspakete/`.
>
> **Vorher, klein und dringend – Enrico 09:32 „Das Kommentar ist jetzt auch weg“:** Sein Kommentar zu Prüfpunkt 1 stand nur im Eingabefeld (Bildschirmfoto: „Kommentare 0“, Text im Feld, noch nicht gespeichert); meine Änderungen an `App.tsx`/`terms.ts` lösten auf localhost ein volles Neuladen aus, dabei ging der Entwurf verloren. **Allgemeine Regel bauen:** ungespeicherte Eingaben in Kommentarfeldern (und anderen freien Textfeldern ohne Entwurf, z. B. Feedback) je Notiz im Gerätespeicher halten und nach dem Neuladen wiederherstellen; beim Speichern bzw. Verwerfen löschen. Test + Prüfpunkt.
>
> **Danach Befunde Enrico:** (a) **Prüfpunkt 1 Starttour**: Kommentar „cmd+R … lädt nicht so weit neu, dass die Starttour anläuft“ – die Tour ist nicht abgeschaltet, sie kommt nur **einmal je Gerät** (`esource.tour.v2`), dazu Menü-Schalter „Touren automatisch“ (`autoTours` in `App.tsx`). → Prüfpunkt 1 umschreiben (wie man sie erneut sieht, z. B. Hilfe › Tour oder Gerätespeicher-Schlüssel zurücksetzen) und Enrico per Kommentar antworten. (b) **Streifen beim Pad-Ziehen**: Antwort auf meine Frage abwarten/lesen (welcher Desk, wie viele Pads). Streifen gibt es nur im Notes & Docs/Task Desk mit ≥ 2 Pads (`startNoteDrag` in `App.tsx`); auf localhost liegt dort je 1 Pad.
>
> Schwerpunkt weiter **Recherche, Notizen, Dokumente/Docs, Tasks**; Projektmanagement (F-253 Schritt 6) ruht. **„So automatisiert wie möglich“** (Browser selbst nach vorn: `await browser.show()`), **„Wir bauen nach deinen Vorschlägen“**, nicht nach neuem Wunsch fragen. Prüfliste (F-269): neue Punkte ans Ende von `PRUEFLISTE` (**hinter 116**) und kurz ins Doc V272 (`insert` am Ende der Tabelle, Kopf per `replace` `(1–116)`→…, `(V302) `→…, `with: {text}`). `PRUEF_REV` = 4. `v302.test.ts` prüft `slice(112, 116)`.
>
> **Browser (spart Platz):** Erster Aufruf `console.log(await browser.tabs.list())`; ist keiner offen, `var tab = await browser.tabs.create("https://github.com/SchulzEnrico/e-sources/actions/workflows", {active: true})` (kleine Seite; `about:blank` geht nicht, solange der Browser zu ist), dann `tab.page.goto(...)`. Online-Bau: `tab.page.getByRole('listitem').filter({hasText:'V302'}).first().getAttribute('aria-label')`. Cockpit-Rad `.overview__mode` Reihenfolge: **Library, Aufgaben, Notizen, Entscheidungen, Portale, Personen …**; nach `reload` startet es auf „Portale“ (→ Notizen = 2× `ArrowUp`, Library = 4×), im selben Laden bleibt es, wo es war. **Räder übernehmen erst nach kurzer Ruhe** – nach einem Tastendruck mit `waitForFunction` auf das Ergebnis warten. Dokumente: Notizen-Cockpit, Rad `.ncp__show [role]` `ArrowDown`. Kontrast: `const m = await import('/scripts/kontrastMesser.js'); await m.darstellung(mode, akzent); m.messen(el)`; danach `reload`. Zeiger-Ziehen nachspielen per `PointerEvent` (pointerdown am Element, pointermove/pointerup auf `window`) – **Vorsicht vor den Größen-Griffen `.pad__grip--*`**.
>
> **Werkzeuge** wie V301 (Test-Gerüst aus V157 Z. 11–17, `sed`-Zeilen aus V301). Liste **147** Dateien: erste Hälfte `head -73`, zweite `tail -n +74` (mit `KEEP=1`). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`; Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V302:** **1762** grün (**147** `*.test.ts`, neu `v302.test.ts` 12), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert (neue Aktionen nur im Reducer; Sortierung je Gerät in `esource.listSort.v1`).

## Was in V302 geschah

1. **Docs geprüft:** alle 32 ohne neue Kommentare, „Befund Enrico“ leer (V272 rev 55), V282 rev 6, Feedback leer. **Online:** Bau V301 erfolgreich (Lauf #339).
2. **Dokumente-Liste wie die Notiz-Bibliothek** (Cockpit „Notizen“ › „Dokumente“, `components/NoteDocs.tsx` `DocsList`, `workspace/docBulk.ts`): Feld „Projekt“ (+ „Ohne Projekt“, Projekt je Zeile), „Mehrere …“ mit „Projekt zuordnen“ (Vorgang fällt beim Wechsel weg) und „An Notiz hängen“ (Titel tippen, Enter = erste), Meldung unter der Leiste mit Fokus auf „Rückgängig“, Auswahl bleibt, Esc beendet. Aktionen `docProjectMany`, `docAttachMany`, `docsBack`. Live bestätigt, Kontrast 0 Fehler.
3. **Regel:** neues Dokument an einer Notiz mit Projekt erbt das Projekt (`addDoc`).
4. **Rad „Sortieren“** (eine Bauart `components/SortWheel.tsx`, `workspace/listSort.ts`): Notiz-Bibliothek (Wie angelegt / Zuletzt geändert / Titel A–Z / Zustand), Dokumente-Liste (Neueste / Name A–Z / Art); je Gerät gespeichert. Live bestätigt.
5. **Notizblock** zeigt das Projekt je Notiz – nur wo es unterscheidet (`.nblock__proj`). Live bestätigt.
6. **Rückmeldung Enrico 09:25:** fester **Griff ⠿** in Pad-Kopf und Slot-Titel (`.hold`), **Ziehen ohne Ziel** meldet sich am Ort (`noTarget` in `App.tsx`). Live: Pad mit dem Griff verschoben (danach wieder an alte Stelle/Breite x=8, w=404).
7. Prüfpunkte **113–116**, Doc V272 (rev 60, „(1–116)“, „(V302)“), Handbuch Kap. 2, 4, 5 + Änderungsverzeichnis, Hilfe „Library“ und „Dokumente“ (de/en), Lastenheft „Gebaut V302“, APP_VERSION V302, Live-Projekt V302.

## Offen für V303

- **ZUERST** Wunsch Enrico 09:30 (siehe Startanweisung) und seine Befunde (Starttour, Streifen).
- Fokus-Prüfungen (Punkte 79, 81, 82, 85, 88, 92, 95–116); Notiz-Bibliothek „Source“, „Projekt“, „Mehrere …“, „Sortieren“ im **Portal** durchspielen.
- Vorschläge Schwerpunkt: Dokumente-Liste auch als Ansicht im Portal/Pad (gleicher Aufbau); „Mehrere …“ für Dokumente um „Von Notiz lösen“ ergänzen; Sortieren auch in „Alle Aufgaben“ mit demselben Rad.
- Lesbarkeit: `.libnotes__src`, `.kcard.is-picked`, `.ktab tr.is-picked` im echten Rahmen über 15 Darstellungen; Mischfarben aus `--lo`.
- F-271 Ende einer Serie erst nach Rückmeldung; Doc V272 Punkte 1–65 an `pruefliste.ts` angleichen; F-268 Graph später; F-253 Schritt 6 ruht.
- Fragen an Enrico (so lassen): „+“ im neuen Tab immer mit Adresszeile? „Prüfliste Testphase“ als Ziel in „Punkte als Aufgaben“ ausnehmen?
- Testdaten auf localhost: „V300 Test A/B/C“ (Notizblock 3, ColorGentlemen), Dokumente „V300 Test A.docx“, „V300 Test B.docx“ – dürfen weg.

## Prüfliste für Enrico

In E-Sources: Task Desk › „Prüfliste Testphase“ (116 Punkte). Befunde als Kommentar mit „@claude“ an der Aufgabe, ins Doc **„V272 – Start-Prüfliste“** oder über Feedback (Alt/⌥+F). Neu: **113** Dokumente-Liste: Projekt-Filter und „Mehrere …“, **114** Rad „Sortieren“, **115** Notizblock zeigt das Projekt / neues Dokument erbt das Projekt, **116** Griff ⠿ zum Verschieben.
