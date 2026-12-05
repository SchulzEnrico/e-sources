# Übergabe V269 → V270 E-Sources

Stand: 05.12.2026 · Chat V269 · Nächster Chat: **V270 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V270 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V269“**, **„Gebaut V268“**, **F-253** (Schritt 5: R7, R8, R9 fertig, weiter **R10**), **F-116** (✓, Prüfung Enrico offen), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V263_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie in `V253_Uebergabe_E-Sources.md` plus Doc V245 `2d141367-fad9-4ab4-aa3e-e97179821286` und Doc V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`). Stand V269 (geprüft 05.12.): neueste Kommentare weiter vom 28./29.11. (Docs 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33), alle verarbeitet; die übrigen 25 ohne Kommentare.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt. Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1) mit dem Kontrast-Messer. Enrico: **„wir bauen nach deinen Vorschlägen“** – Vorschläge ohne Rückfrage umsetzen.
>
> **Danach: F-253 Schritt 5 R10** – Report führt jedes Blatt mit drei Ebenen (Doc V225 Befund 4, `pdftotext -layout docs/Arbeitspakete/F-232_V225_ICB4_Blaetter_gegen_Report.pdf`, ab Z. 330): Hauptkapitel mit ICB-Bezug („2. Anforderung und Ziele [4.5.2]“ – gibt es im Inhaltsverzeichnis des Berichts schon), Unterkapitel im Wortlaut des Leitfadens (`FormDef.sub`), fortlaufend **„Tabelle n: …“ / „Abbildung n: …“** – E-Sources zählt selbst, in Report-Reihenfolge, nur Blätter im Bericht (heute steht im Bericht „Abbildung: Name“ ohne Nummer, Tabellen ohne Beschriftung); daraus **18.2 Abbildungsverzeichnis, 18.3 Tabellenverzeichnis, 18.4 Anlagenverzeichnis** automatisch mit Seitenzahl im Druck (Paged.js wie das Inhaltsverzeichnis, `toc__pg`). Wortlaut der Beschriftungen im Report: `$HOME/cg.txt` neu erzeugen mit `pdftotext -layout docs/Hintergrund/ColorGentlemen_Report.pdf` (z. B. „Tabelle 4: Stakeholderanalyse“, „Tabelle 5 - Risikotabelle 1“, „Abbildung 6: Stakeholder Portfolio“). Formularname bleibt im Kapitel-Rad und in der Suche. Danach **Schritt 6** (Durchgang am Bildschirm, Bericht von 5.1–5.3, 11.1, 16 als PDF ansehen). Funktion vor Design. Neue Oberflächen gleich in allen 15 Darstellungen messen; neue Funktionen bekommen ihren **Erklär-Katalog-Eintrag** (`explain.ts` + `terms.ts`/`terms.en.ts`). **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17 (`sed -n 11,17p … > /tmp/s.sh; bash /tmp/s.sh`), dann `sed -i 's/^npx tsc/timeout 178 npx tsc/' $HOME/vt2/run.sh`; `timeout_ms: 180000`; Summe `grep -v "^== \|^   \|^FAIL" | awk '{g+=$1; r+=$3} END {print g, r}'`. Der Test-Ersatz kennt **kein `expect.any`** und gibt bei rotem `toContain` den ganzen Text aus – große HTML-Prüfungen mit `includes(...)).toBe(true)` schreiben; im Bericht sind Abkürzungen verlinkt (`<a class="abk">EW</a>`), vorher herausnehmen. **Löschen im Projektordner ist gesperrt.** Dateien per `device_bash` mit Python-Ankern ändern (Skripte außerhalb des Repos, `assert s.count(old)==1`). Neue deutsche Texte in Vorlagen/Feldern brauchen einen Eintrag in `formWords.en.ts` (sonst `lang.test.ts` rot).
>
> **Browser (eingebauter Browser):** `var tb = await browser.tabs.create("http://localhost:2910/?test=voll&lang=de", { active: true }); var p = tb.page;` (bzw. vorhandenen Tab per `browser.tabs.switch`), `setViewportSize({width:1440,height:900})`, am Ende `null`. Rendert nur bei sichtbarem Fenster sauber – bei Hängern `browser.show()`. `messAlle(sel)` (V269, in einem Aufruf mit `var` anlegen): `page.evaluate` mit **String**, importiert `/scripts/kontrastMesser.js?v=…`, je Design `m.darstellung(t)` und `m.messen(root,{max:400})`, Fehler gruppiert nach `wo` (letzte 2 Glieder) + `schrift/grund`, liefert `{ n, out }`; höchstens zwei je Aufruf. Projekt: Knopf „Beispielprojekt „ColorGentlemen“ anlegen“ › Rad „Ansicht des gewählten Projekts“ (`getByLabel`) je 2 s ArrowRight bis „Formulare“ › Knopf „Kopf der Ansicht: n weitere …“ › Rad `[aria-label="Vorlage"]`: **fokussieren (nicht klicken – Klick dreht weiter)**, `press('ArrowRight')` von „GPM Level D“ auf „Report 2020“ (2 von 7), dann bis zu 10 s auf `aria-valuetext` warten, Escape. Blatt: `p.locator('.paper__side').getByText(name).first().click()` („Phasenplan“ mit `{ exact: true }`). Breite prüfen: `table.style.minWidth` und `scrollWidth`/`clientWidth` des Elternelements (`.pjs__left`). **Jede Änderung an `formKit.ts`/`types.ts`/`terms*.ts`/`App.tsx` lädt die Seite neu – Testdaten weg; `ProjectForms.tsx`/`App.css` nicht.**
>
> Sonst wie V268: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V269:** **1435** grün (**114** `*.test.ts`, neu `reportR8.test.ts` 10), `npx tsc --noEmit -p .` sauber. **Dateiformat 19** (unverändert – `FormColumn.words/join/lead/scale`, `FormDef.band/sum` sind optional; Maßnahmen nutzen das vorhandene `risk.measures`).

## Was in V269 geschah

1. **Docs geprüft** (05.12.): alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico.
2. **Allgemeine Regeln für Blätter** (jede Vorlage, auch Kopien): `words` (Ja/Nein als Wort), `join` (weitere Felder in derselben Zelle, einzeln bearbeitbar, nicht doppelt, durchsuchbar), `lead` (Vorsilbe), `scale` (Zahl als Wort), `band` (Zwischenzeilen, `bandRows`), `sum` (Summenzeile am Blatt und im Bericht, `sumRow`).
3. **R8-Reste:** 2.2 Oberziele als Zwischenzeile; 3.1 „offen/abgenommen“; 6.2 Code aus dem Stakeholder (`roleCode`); 7 Phasen „Ziel:“ in der Zelle, „Dauer (Monat)“ (`monthsBetween`); 7 Meilensteine „SOLL (Wochen)“ (`weeksBetween`). In GPM Level D sind die gerechneten Spalten ab Werk ausgeblendet.
4. **R9:** Risiken ohne neue Datenfelder – die Blätter schreiben in `risk.measures` (dieselben Maßnahmen wie in der Steuerung): `prevText/corrText`, `prevCost/corrCost`, `prevOk/corrOk`, `ewAfter` (`measureValue`, `setMeasure`). Report 2020: **5.1** Ursache und Auswirkung, **5.2** Bewertung und Maßnahmen (Querformat, Summenzeile – im Beispiel 28.000 € / 2.000 € wie im Report), **5.3** Chance. Stakeholder: zusammengefasste Zellen, Bewertungen als Wort, Hochformat.
5. **Spaltenbreiten** (beim Messen gefunden, allgemeine Regeln in `ProjectForms.tsx`): Wort-Spalten nach dem längsten Wort; Zellen mit weiteren Textfeldern = Textspalten; Zahl mit Zahl darunter = feste Spalte nach dem längsten Betrag; feste Spalten 7 px je Zeichen (vorher 8); lange Texte min. 120 px und nur bis 7 Spalten; Vorsilben rutschen in schmalen Zellen über das Feld, Wörter nie mitten im Wort getrennt.
6. **Erklär-Katalog:** `formBand`, `formJoin`, `formScale`, `formSum`. APP_VERSION V269, Handbuch 7.1 + Änderungsverzeichnis, Lastenheft „Gebaut V269“ und F-253, Live-Projekt V269 (234 F-Punkte, 187 fertig, 17 teilweise, 26 offen).
7. **Gemessen ohne Befund in allen 15 Darstellungen:** 2.2, 3.1, 4, 5.1, 5.2, 5.3, 7 Phasenplan. Breite geprüft: alle geänderten Blätter passen; Earned Value rollt wie bisher seitlich (11 Betragsspalten).

## Offen für V270

- **F-253 Schritt 5 R10**, dann **Schritt 6** – siehe Startanweisung.
- **Aus V260/V267 weiter offen:** `ktag--plain` in erledigter Karte nur per Regel; Notizen mit Erinnerung/Quelle/Dokument am Chip messen; Portal mit eigener Akzentfarbe in den übrigen 14 Darstellungen; „Space: …“ im Dokument-Dialog.
- **Fragen an Enrico (nur mit seiner Antwort):** Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“ ändern?; Amiga-Signalrot fast weiß (`#fff2ef`) – reicht das?; erledigte Karten auf dunklem Silber – so lassen?

## Prüfliste für Enrico (zusätzlich zu V77–V268, ab 07.12.)

- **Stakeholder (Report 2020):** Name unter dem Code, „Befürchtungen:“ unter den Interessen, Maßnahmen unter der Strategie; Einstellung/Konfliktpotenzial/Macht als Wort auswählen – das Stakeholder-Portfolio rechnet weiter.
- **2.2 Ziele:** Oberziele (z. B. L1) stehen als Zwischenzeile über ihren Unterzielen.
- **3.1 Abnahme:** Status zeigt „offen“ bzw. „abgenommen“, das Kästchen schaltet um.
- **6.2 Rollen:** Spalte „Code“ zeigt den Stakeholder-Code derselben Person.
- **7 Phasenplan / Meilensteine:** „Ziel:“ unter dem Schwerpunkt, Dauer in Monaten; SOLL in Wochen ab Starttermin.
- **5.1–5.3:** dieselben Risiken dreimal; in 5.2 Kosten eintragen und „präventiv/korrektiv“ ankreuzen – in der Steuerung am Risiko stehen dieselben Maßnahmen; Summenzeile unten.
