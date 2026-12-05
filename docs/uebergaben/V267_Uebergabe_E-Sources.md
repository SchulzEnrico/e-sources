# Übergabe V267 → V268 E-Sources

Stand: 05.12.2026 · Chat V267 · Nächster Chat: **V268 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V268 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V267“**, **„Gebaut V266“**, **F-253** (Schritt 5 R7 gebaut, weiter R8–R10), **F-116** (✓, Prüfung Enrico offen), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V263_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie in `V253_Uebergabe_E-Sources.md` plus Doc V245 `2d141367-fad9-4ab4-aa3e-e97179821286` und Doc V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`). Stand V267 (geprüft 05.12.): neueste Kommentare weiter vom 28./29.11. (Docs 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33), alle verarbeitet; die übrigen 25 ohne Kommentare.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt. Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1) mit dem Kontrast-Messer. Enrico: **„wir bauen nach deinen Vorschlägen“** – Vorschläge ohne Rückfrage umsetzen.
>
> **Danach:** **F-253 Schritt 5 weiter** – R7-Reste (Tabelle „Verrechnungssatz“ unter 11.1: Ressourcengruppe, Stundensatz, Zuschläge; Unterschrift in Schreibschrift unter 16 wie bei der Freigabe; 1.1 zieht Nutzen/Erfolgskriterien/Business Case aus dem Steckbrief als Vorschlag), **R8** Spalten je Blatt aus der Vorlage (Befund 3 im Doc V225: Ziele, Abnahme, Stakeholder, Rollen, Phasen, Meilensteine), **R9** Risiken 5.1/5.2/5.3 aus denselben Daten mit neuen Feldern Kosten Präventiv/Korrektiv und Entscheidung, Stakeholder-Bewertungen als Wort, **R10** Kapitel/Untertitel/„Tabelle n“/„Abbildung n“ und 18.2–18.4 Verzeichnisse nach der Gliederung; danach Schritt 6. Doc V225 als Text: `pdftotext -layout docs/Arbeitspakete/F-232_V225_ICB4_Blaetter_gegen_Report.pdf` (Befund 2–4 ab Z. 180). Funktion vor Design. Neue Oberflächen gleich in allen 15 Darstellungen messen; neue Funktionen bekommen ihren **Erklär-Katalog-Eintrag** (`explain.ts`, DE/EN). **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178` vor `npx tsc`, `timeout_ms: 180000`; Summe `grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. Der Test-Ersatz kennt **kein `expect.any`**. **Löschen im Projektordner ist gesperrt.** Dateien direkt per `device_bash` (Python-Anker) schreiben. Neue deutsche Texte in Vorlagen (Kapitelnamen, Gedankenstützen) brauchen einen Eintrag in `formWords.en.ts` (sonst `lang.test.ts` rot).
>
> **Browser (eingebauter Browser):** wie V266. In V267 hielt `globalThis.tab` nicht – stattdessen `var T = (await browser.tabs.list())[0]; var tb = await browser.tabs.switch(T.id); var p = tb.page;` und `var messAlle = …` im selben Aufruf (Variablen mit `var` bleiben). `messAlle(sels)` liefert `{ n, out }`. Formulare: Rad „Arbeitsweise“ Home + 2 × ArrowRight = Projects; „Beispielprojekt „ColorGentlemen“ anlegen“; Rad „Ansicht des gewählten Projekts“ so lange ArrowRight (je 2,3 s), bis „Formulare“; Vorlage: Knopf „Kopf der Ansicht: n weitere …“ › Rad „Vorlage“ ArrowRight bis „Report 2020“; Blatt über die Inhaltsliste anklicken. Portal-Farbe: Knopf „Portal-Kopf: …“ › „Portal-Optionen“ › „Farben …“ › „Akzent: 6. Ajna“ › „Fertig“. **Änderungen an `terms*.ts`/`App.tsx` laden die Seite neu – Testdaten weg.**
>
> Sonst wie V266: Enricos Daten nicht verändern (Dokumente im Testmodus landen in seinem echten IndexedDB-Speicher – daher „Space: …“ im Dokument-Dialog noch nicht gemessen); vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V267:** **1418** grün (**112** `*.test.ts`, neu `accentVars.test.ts` 6, `reportChapters.test.ts` 4), `npx tsc --noEmit -p .` sauber. **Dateiformat 19** (unverändert – `FormDef.note` und Texte `<id>--note` sind optional).

## Was in V267 geschah

1. **Docs geprüft** (05.12.): alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico.
2. **Feierabend im Task Desk:** Hinweis bietet „Neue To-do-Liste“ (eigenes Pad ohne Space, bleibt sichtbar) – im Browser geprüft und gemessen.
3. **Allgemeine Regel Akzent-Variablen:** `look.ts` `accentVars` für Desk, Portal/Slot/Kategorie mit eigener Akzentfarbe (`PanelFrame` `tintVars`) und Kontrast-Messer; erledigt den V260-Rest „Panel-Akzent rechnet Chip-Töne nicht neu“.
4. **Allgemeine Regel Signal-Schrift:** Befund Stechuhr „da“ in 11 hellen Retro-Designs; `inkFor`, `signalVars`, `--ok-text` neu, 8 Stellen auf `--…-text`, Hell `--warn-text` #7c5a0e.
5. **F-253 Schritt 5 R7:** Erläuterungs-Absätze am Blatt (`FormDef.note`, `NoteBlock`, `reportNote`) an 6.1, PSP, 10, 11; neue Kapitel 1.1, 9.1 Vorgangsliste, 16 Eigenständigkeitserklärung im Report 2020.
6. **Erklär-Katalog:** `formNote`; `afterWorkDesk` ergänzt.
7. APP_VERSION V267, Handbuch Kap. 2, 7.1, 11 + Änderungsverzeichnis, Lastenheft „Gebaut V267“ und F-253, Live-Projekt V267 (234 F-Punkte, 187 fertig, 17 teilweise, 26 offen).
8. **Gemessen ohne Befund in allen 15 Darstellungen:** Feierabend-Hinweis mit „Neue To-do-Liste“, Kalender Wochenansicht mit Aufgabe und Erinnerung, Stechuhr „da“/„Pause“ bei laufender Zeit, Erläuterung 6.1 am Blatt; Portal mit eigener Akzentfarbe in Dunkel.

## Offen für V268

- **F-253 Schritt 5:** R7-Reste (Verrechnungssatz-Tabelle, Unterschrift unter 16, 1.1 aus Steckbrief vorschlagen), R8, R9, R10 – siehe Startanweisung. Erläuterungen wandern beim Kopieren eines Blatts in ein anderes Projekt (`projectCopyForms.ts`) noch nicht mit.
- **Aus V260 weiter offen:** `ktag--plain` in erledigter Karte nur per Regel.
- **Noch nicht gemessen:** Notizen mit Erinnerung/Quelle/Dokument am Chip; Portal mit eigener Akzentfarbe in den übrigen 14 Darstellungen (der Messer schaltet nur die Wurzel um – Portal-Variablen rechnet erst die App beim echten Wechsel); „Space: …“ im Dokument-Dialog.
- **Fragen an Enrico (nur mit seiner Antwort):** Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“ ändern?; Amiga-Signalrot fast weiß (`#fff2ef`) – reicht das?; erledigte Karten auf dunklem Silber – so lassen?

## Prüfliste für Enrico (zusätzlich zu V77–V266, ab 07.12.)

- **Leerer Task Desk im Feierabend:** „Neue To-do-Liste“ im Hinweis – die Liste erscheint als eigenes Pad und bleibt sichtbar.
- **Portal-Farbe:** einem Portal „Farben …“ › eigene Akzentfarbe geben – Portalname und Hervorhebungen bleiben in Hell und Dunkel gut lesbar.
- **Stechuhr in einem hellen Retro-Design** (z. B. BeOS, Mac OS 9): „Kommen“ – „da · heute …“ ist gut lesbar.
- **Report 2020:** Vorlage „GPM Level D – Report 2020“ wählen – Kapitel 1.1, 9.1 Vorgangsliste und 16 stehen im Inhalt; an 6.1 (über dem Organigramm), am PSP (darunter), an Ressourcen und Kostenganglinie (darüber) einen Absatz schreiben – im Bericht steht er an derselben Stelle.
- **Erklär-Modus** (Alt/⌥+?): Erläuterungs-Absatz am Blatt erklärt sich.
