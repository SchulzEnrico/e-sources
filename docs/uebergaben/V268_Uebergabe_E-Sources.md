# Übergabe V268 → V269 E-Sources

Stand: 05.12.2026 · Chat V268 · Nächster Chat: **V269 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V269 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V268“**, **„Gebaut V267“**, **F-253** (Schritt 5: R7 fertig, R8 gebaut mit Resten, weiter R9–R10), **F-116** (✓, Prüfung Enrico offen), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V263_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie in `V253_Uebergabe_E-Sources.md` plus Doc V245 `2d141367-fad9-4ab4-aa3e-e97179821286` und Doc V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`). Stand V268 (geprüft 05.12.): neueste Kommentare weiter vom 28./29.11. (Docs 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33), alle verarbeitet; die übrigen 25 ohne Kommentare.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt. Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1) mit dem Kontrast-Messer. Enrico: **„wir bauen nach deinen Vorschlägen“** – Vorschläge ohne Rückfrage umsetzen.
>
> **Danach: F-253 Schritt 5 weiter** – **R8-Reste** (Ziele: Oberziel als Zwischenzeile; Abnahme: Haken „abgenommen“ als Wort „offen/abgenommen“; Rollen: Code aus dem Stakeholder-Code, z. B. SH-IN 01; Phasen: Schwerpunkt und Phasenziel in einer Zelle, Dauer (Monat) aus Beginn/Ende; Meilensteine: SOLL (Wochen) ab Projektstart), **R9** Risiken 5.1/5.2/5.3 aus denselben Daten mit neuen Feldern Kosten Präventiv/Korrektiv und Entscheidung, Stakeholder-Bewertungen als Wort (negativ, hoch …), **R10** Kapitel/Untertitel/„Tabelle n“/„Abbildung n“ und 18.2–18.4 Verzeichnisse nach der Gliederung; danach Schritt 6. Doc V225 als Text: `pdftotext -layout docs/Arbeitspakete/F-232_V225_ICB4_Blaetter_gegen_Report.pdf` (Befund 2–4 ab Z. 180). Spalten-Vorgaben stehen in `formKit.ts` `R2020_COLS` (Mechanik `FormDef.hide` + `hiddenOf`). Funktion vor Design. Neue Oberflächen gleich in allen 15 Darstellungen messen; neue Funktionen bekommen ihren **Erklär-Katalog-Eintrag** (`explain.ts`, DE/EN). **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178` vor `npx tsc`, `timeout_ms: 180000`; Summe `grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. Der Test-Ersatz kennt **kein `expect.any`**. **Löschen im Projektordner ist gesperrt.** Dateien direkt per `device_bash` (Python-Anker, Skripte außerhalb des Repos) schreiben. Neue deutsche Texte in Vorlagen und Feldern (Beschriftungen, Hilfen, Gedankenstützen) brauchen einen Eintrag in `formWords.en.ts` (sonst `lang.test.ts` rot).
>
> **Browser (eingebauter Browser):** `var T = (await browser.tabs.list())[0]; var tb = await browser.tabs.switch(T.id); var p = tb.page;` – ist kein Tab offen: `browser.tabs.create("http://localhost:2910/?test=voll&lang=de")`. `setViewportSize({width:1440,height:900})`, am Ende `null`. Im selben Aufruf anlegen (mit `var`): `messAlle(sels)` (wie V267, liefert `{ n, out }`), `setup()` (Knopf „Beispielprojekt „ColorGentlemen“ anlegen“ › Rad „Ansicht des gewählten Projekts“ ArrowRight je 2 s bis „Formulare“ › Knopf „Kopf der Ansicht: n weitere …“ › Rad „Vorlage“ **Home**, 1,8 s warten, **einmal ArrowRight** = Report 2020, per `waitForFunction` auf `aria-valuetext` warten, Escape) und `blatt(name)` (`p.locator('.paper__side').getByText(name).first().click()`). **Jede Änderung an `formKit.ts`/`types.ts`/`terms*.ts`/`App.tsx` lädt die Seite neu – Testdaten weg, `setup()` erneut.** Felder in Tabellen: `art.getByLabel('Ressourcengruppe – 4', {exact: true})`, Zeile 1 ist „Ich“ (ohne Stundensatz).
>
> Sonst wie V267: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V268:** **1425** grün (**113** `*.test.ts`, neu `reportRates.test.ts` 7), `npx tsc --noEmit -p .` sauber. **Dateiformat 19** (unverändert – `Person.group/surcharge`, `FormDef.sign/suggest/hide` und Texte `<id>--sign-…` sind optional).

## Was in V268 geschah

1. **Docs geprüft** (05.12.): alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico.
2. **R7 Verrechnungssatz:** Ressourcengruppe und Zuschläge (%) an jeder Ressource; Verrechnungssatz = Stundensatz × (1 + Zuschläge), alle Einsatz-Kosten rechnen damit (`billRate`); Blatt **11.1 Verrechnungssatz** (gerechnet aus den Ressourcen, `rateGroups`), Erläuterung „Vorgehen der Kostenermittlung“ jetzt an 11.1; Earned Value 11.2, Beschaffung 11.3.
3. **R7 Unterschrift:** `FormDef.sign` – Block „Ort, Datum und Unterschrift“ unter einem Blatt (Tinte wie Freigabe, Name in Schreibschrift), im Bericht `formSignHtml`; gesetzt an 16.
4. **R7 Vorschlag:** `FormDef.suggest` – „Aus dem Steckbrief übernehmen“ am leeren Kapitel 1.1 (Meldung mit Rückgängig am Ort).
5. **Kopieren:** Erläuterung eines Blatts wandert mit `copyForm` mit.
6. **R8:** `FormDef.hide` + `hiddenOf`; Report 2020 zeigt bei Ziele, Abnahme, Stakeholder, Rollen, Phasen, Meilensteine die Spalten des Reports (Reihenfolge, Beschriftung), der Rest ist über „Felder“ zuschaltbar.
7. **Lesbarkeit (allgemeine Regeln):** Tabellenkopf aller Blätter (4,17 → 4,74 : 1), Hilfezeilen unter Feldern (4,48 → #5f5f5f), „×“ an Erinnerungen am Blatt; Schreibschrift im Unterschriftsblock.
8. **Erklär-Katalog:** `formSign`, `formSuggest`. APP_VERSION V268, Handbuch 7.1, 11 + Änderungsverzeichnis, Lastenheft „Gebaut V268“ und F-253, Live-Projekt V268 (234 F-Punkte, 187 fertig, 17 teilweise, 26 offen).
9. **Gemessen ohne Befund in allen 15 Darstellungen:** 10 Ressourcen, 11.1, 1.1 mit Vorschlag und Meldung, 16 leer und ausgefüllt, 2.2, 3.1, 4, 6.2, 7 Meilensteine, 7 Phasenplan (Grafik). Tastatur im Unterschriftsblock durchgängig (Ort › Datum › Unterschreiben › Name).

## Offen für V269

- **F-253 Schritt 5:** R8-Reste, R9, R10 – siehe Startanweisung; Bericht-Ausgabe von 11.1 und 16 am Bildschirm/PDF einmal ansehen (Unit-Tests decken das HTML ab).
- **Aus V260/V267 weiter offen:** `ktag--plain` in erledigter Karte nur per Regel; Notizen mit Erinnerung/Quelle/Dokument am Chip messen; Portal mit eigener Akzentfarbe in den übrigen 14 Darstellungen; „Space: …“ im Dokument-Dialog.
- **Fragen an Enrico (nur mit seiner Antwort):** Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“ ändern?; Amiga-Signalrot fast weiß (`#fff2ef`) – reicht das?; erledigte Karten auf dunklem Silber – so lassen?

## Prüfliste für Enrico (zusätzlich zu V77–V267, ab 07.12.)

- **Ressourcen:** bei einer Ressource „Ressourcengruppe“ und „Zuschläge (%)“ eintragen – in **11.1 Verrechnungssatz** steht die Gruppe mit Stundensatz, Zuschlag und Verrechnungssatz; die Kosten der Arbeitspakete steigen entsprechend.
- **16 Eigenständigkeitserklärung:** Ort, Datum, Name eintragen und „Unterschreiben“ – im Bericht stehen Ort/Datum und die Unterschrift über der Linie.
- **1.1 Projekterfolg:** am leeren Kapitel „Aus dem Steckbrief übernehmen“ – Nutzen, Erfolgskriterien, Business Case stehen als Absätze im Text; „Rückgängig“ daneben.
- **Spalten wie im Report:** 2.2 Ziele, 3.1 Abnahme, 4 Stakeholder, 6.2 Rollen, 7 Meilensteine zeigen die Spalten des Reports; über „Felder“ lässt sich z. B. „Besetzt mit“ bei den Rollen wieder einblenden.
- **Lesbarkeit:** Kopfzeilen der Tabellen und die kleinen grauen Hilfezeilen auf den Blättern sind etwas dunkler.
