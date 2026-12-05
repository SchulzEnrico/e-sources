# Übergabe V270 → V271 E-Sources

Stand: 05.12.2026 · Chat V270 · Nächster Chat: **V271 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V271 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V270“**, **„Gebaut V269“**, **F-253** (Schritt 5 fertig: R7–R10; offen **Schritt 6**), **F-116** (✓, Prüfung Enrico offen), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V263_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie in `V253_Uebergabe_E-Sources.md` plus Doc V245 `2d141367-fad9-4ab4-aa3e-e97179821286` und Doc V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`). Stand V270 (geprüft 05.12.): neueste Kommentare weiter vom 28./29.11. (Docs 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33), alle verarbeitet; die übrigen 25 ohne Kommentare.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt. Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1) mit dem Kontrast-Messer. Enrico: **„wir bauen nach deinen Vorschlägen“** – Vorschläge ohne Rückfrage umsetzen.
>
> **Danach: F-253 Schritt 6** – Durchgang am Bildschirm, jedes Blatt von „Report 2020“ neben der Report-Seite (`$HOME/cg.txt` neu: `pdftotext -layout docs/Hintergrund/ColorGentlemen_Report.pdf $HOME/cg.txt`). In V270 schon im Druckbild angesehen: 5.1–5.3, 11.1, 16, Verzeichnisse 18.2–18.4 (alle Seitenzahlen gesetzt). Weiter mit 2.1–4.3, 6.x–10.x, 12.x–15.x: Abstände, Spaltenbreiten, Beschriftungen. Mögliche Punkte dabei: Statusberichte 12.1 erzeugen je Arbeitspaket eine Abbildung (Report zeigt eine „für das gewählte Arbeitspaket“) – ggf. Auswahl im Blatt; lange Einträge im Abbildungsverzeichnis umbrechen unter dem Text. Funktion vor Design. Neue Oberflächen gleich in allen 15 Darstellungen messen; neue Funktionen bekommen ihren **Erklär-Katalog-Eintrag** (`explain.ts` + `terms.ts`/`terms.en.ts`). **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17 (`sed -n 11,17p … > /tmp/s.sh; bash /tmp/s.sh`), dann `sed -i 's/^npx tsc/timeout 178 npx tsc/' $HOME/vt2/run.sh`; `timeout_ms: 180000`; Ausgabe in Datei umleiten (sonst zu lang), Summe `grep -v "^== \|^   \|^FAIL" | awk '{g+=$1; r+=$3} END {print g, r}'`. Der Test-Ersatz kennt **kein `expect.any`**; große HTML-Prüfungen mit `includes(...)).toBe(true)` bzw. Regex `.test()`; im Bericht sind Abkürzungen verlinkt (`<a class="abk">EW</a>`), vorher herausnehmen. **Löschen im Projektordner ist gesperrt.** Dateien per `device_bash` mit Python-Ankern ändern (Skripte außerhalb des Repos, `assert s.count(old)==1`). Neue deutsche Texte in Vorlagen (Name, Gedankenstütze, **Untertitel, Beschriftung, Hauptkapitel**) brauchen einen Eintrag in `formWords.en.ts` (sonst `lang.test.ts` rot).
>
> **Bericht ansehen ohne Klicken (neu V270):** nach `run.sh` liegt alles kompiliert in `$HOME/vt2/out`; per `node -e` `addSampleProject` + `setTemplate(…, REPORT_2020_ID)` + `reportHtml(…, { day, paged: 'http://localhost:2910/node_modules/pagedjs/dist/paged.polyfill.js' })` nach `web/node_modules/.r10/p.html` schreiben (gitignored, Vite liefert es aus) und im eingebauten Browser `http://localhost:2910/node_modules/.r10/p.html` öffnen; **vorher `browser.show()`**, dann `waitForFunction("document.documentElement.dataset.paged==='fertig'")`, Seite per `evaluate(… .closest('.pagedjs_page').scrollIntoView())`.
>
> **Browser (eingebauter Browser):** vorhandenen Tab per `browser.tabs.list()` / `browser.tabs.switch(id)` (`tabs.get` braucht die Id als Text), sonst `browser.tabs.create("http://localhost:2910/?test=voll&lang=de", { active: true })`. `setViewportSize({width:1440,height:900})`, am Ende `null`. Kontrast: `page.evaluate` mit **String**, `import('/scripts/kontrastMesser.js?v=…')` und `import('/src/workspace/look.ts')`, über `L.THEMES` (16 Einträge – **„system“ auslassen**, wirft; die 15 echten Darstellungen messen), je Design `m.darstellung(t.id)` und `m.messen(el,{max:400})`, am Ende `m.darstellung('dark')`. Projekt: Knopf „Beispielprojekt „ColorGentlemen“ anlegen“ › Rad „Ansicht des gewählten Projekts“ (zwei Treffer – `.first()`) bis „Formulare“ › Knopf „Kopf der Ansicht: n weitere …“ › Rad `[aria-label="Vorlage"]` **fokussieren, nicht klicken**, `ArrowRight` = Report 2020, auf `aria-valuetext` warten, Escape. Blatt: `p.locator('.paper__side').getByText(name).first().click()`. **Jede Änderung an `formKit.ts`/`types.ts`/`terms*.ts`/`App.tsx` lädt die Seite neu – Testdaten weg.**
>
> Sonst wie V269: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V270:** **1444** grün (**115** `*.test.ts`, neu `reportR10.test.ts` 9), `npx tsc --noEmit -p .` sauber. **Dateiformat 19** (unverändert – `FormDef.caption`, `FormTemplate.chapters` sind optional).

## Was in V270 geschah

1. **Docs geprüft** (05.12.): alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico.
2. **F-253 Schritt 5 R10 fertig – allgemeine Regeln für jede Vorlage (auch Kopien):**
   - `FormTemplate.chapters` = Titel der Hauptkapitel (sonst wie bisher GPM Level D), `FormDef.caption` = Beschriftung (sonst Name). `parseFormTemplates` liest beide.
   - Überschrift eines Blatts = `sub` (Unterkapitel im Wortlaut des Leitfadens), sonst Name (`headingOf`). `reportHeads` setzt das Hauptkapitel (`<h2 class="chap">`) vor das erste Blatt und das Unterkapitel nur einmal je gleicher Nummer und Überschrift; allein im Hauptkapitel (16, 17) nur die Kapitelzeile. Gleiche Regel im Inhaltsverzeichnis (`tocEntries` nimmt jetzt die Vorlage).
   - Beschriftungen als Platzhalter (`data-cap`), `numberCaptions` zählt „Abbildung n: …“ (unter Grafiken; mehrseitige Grafik behält die Nummer) und „Tabelle n: …“ (über Tabellen; Werte-Tabelle unter einer Grafik: „– Werte zur Abbildung n“). Inhalte von Anlagen zählen nicht.
   - `captionLists`: Abbildungs-, Tabellen- und Anlagenverzeichnis nach dem Glossar (`listNumbers`: 18.1 → 18.2–18.4; GPM Level D 17.2–17.4), Einträge verlinkt, Seitenzahl mit Paged.js (`toc__pg`), auch im Inhaltsverzeichnis.
   - Erläuterung, deren Zwischenüberschrift dem Unterkapitel gleicht, steht ohne doppelte Überschrift (z. B. 10.1). Tabellen-Beschriftung bleibt bei ihrer Tabelle (`KEEP_SCRIPT` `.tcap`). Doppelte Teile im Titel eines Eintrags fallen weg („30.06.2021 30.06.2021“).
   - Methoden-Vorlagen: alter Blattname ist jetzt die Beschriftung statt Untertitel (sonst wäre er die Überschrift geworden).
3. **Report 2020:** Hauptkapitel wie im Report (u. a. 13 Selbstreflexion und Selbstmanagement [4.4.1], 14 Persönliche Kommunikation [4.4.3], 15 Vielseitigkeit, 18 Anhang), Unterkapitel und Beschriftungen wie dort; Kapitel 4 in Report-Reihenfolge 4.1 Umfeld-Portfolio, 4.2 Stakeholderanalyse, 4.3 Stakeholder-Portfolio; 7.1 Phasenplan/Phasen/Meilensteine, 7.2 MTA; 8.1 PSP/Arbeitspakete; 10.1 Ressourcen/Einsatz, 10.2 Auslastung.
4. Untertitel am Blatt wird übersetzt (EN), 70 neue Einträge in `formWords.en.ts`; `lang.test.ts` prüft jetzt auch Untertitel, Beschriftungen und Hauptkapitel.
5. **Erklär-Katalog** `formSub` (`.paper__sub`). APP_VERSION V270, Handbuch 7.1 + Änderungsverzeichnis, Lastenheft „Gebaut V270“ und F-253, Live-Projekt V270 (234 F-Punkte, 187 fertig, 17 teilweise, 26 offen).
6. **Gemessen:** Blattkopf und Unterkapitel in allen 15 Darstellungen ohne Befund. **Druckbild** (Paged.js, 154 Seiten im Beispiel): alle Seitenzahlen in Inhalt und Verzeichnissen gesetzt; 5.1–5.3, 11.1, 16 angesehen – passen.

## Offen für V271

- **F-253 Schritt 6** – siehe Startanweisung.
- **Aus V260/V267 weiter offen:** `ktag--plain` in erledigter Karte nur per Regel; Notizen mit Erinnerung/Quelle/Dokument am Chip messen; Portal mit eigener Akzentfarbe in den übrigen 14 Darstellungen; „Space: …“ im Dokument-Dialog.
- **Fragen an Enrico (nur mit seiner Antwort):** Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“ ändern?; Amiga-Signalrot fast weiß (`#fff2ef`) – reicht das?; erledigte Karten auf dunklem Silber – so lassen?

## Prüfliste für Enrico (zusätzlich zu V77–V269, ab 07.12.)

- **Bericht „Report 2020“:** vor jedem Hauptkapitel die rote Kapitelzeile wie im Report („2. Anforderung und Ziele [4.5.2]“), darunter das Unterkapitel im Wortlaut des Leitfadens; Ziele, Nicht-Ziele und Zielhierarchie stehen unter **einer** Überschrift 2.2.
- **„Tabelle n: …“** über jeder Tabelle, **„Abbildung n: …“** unter jeder Grafik, fortlaufend; der Balkenplan über zwei Seiten hat auf beiden Seiten dieselbe Nummer.
- **18.2 Abbildungsverzeichnis, 18.3 Tabellenverzeichnis, 18.4 Anlagenverzeichnis** nach dem Glossar – Eintrag anklicken springt an die Stelle; im Druck mit Seitenzahl; auch im Inhaltsverzeichnis.
- **Kapitel 4** in „Report 2020“: 4.1 Umfeld-Portfolio, 4.2 Stakeholderanalyse, 4.3 Stakeholder-Portfolio (wie im Report).
- **Am Blatt** steht unter der Überschrift das Unterkapitel des Leitfadens; im Kapitel-Rad bleibt der kurze Name.
