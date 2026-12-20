# A421 – Übergabe E-Sources (ES-zen: A420 online geprüft, Stärke nur bei Wirkstoffen, Potenzen, Fragebögen Schritt 1)

Stand: 20.12.2026, später Nachmittag · Chat A421 · Nächster Chat: **A422 E-Sources** · Zwischenstand `09c7e1d` (Enrico cpo 16:45, Lauf #507 grün, deploy gelaufen), dazu ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A422 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A421: Stärke nur in `WirkList`, Potenzen, Fragebögen `mind.ts`, `summary` gegen `.more summary`, Farbton prüfen, Kacheln ohne Stärke) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3060 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); im eingebauten Browser unter github.com/SchulzEnrico/e-sources/actions. In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A421 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` in A421 neu angelegt – **im Vordergrund installieren**, im Hintergrund bricht `npm i` ab; E-Sources-Tests aus `web` mit `npx vitest run src/workspace`).

## Auftrag A422
1. **A421 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A422“, danach löschen, dunkel, breit und 390 px, Tastatur):
   - Medikamente › **„Eigene Kachel anlegen“**: Knopf „Kachel anlegen“ in der Akzentfarbe, „Schon eingetragen“ mit Art unter dem Namen; Knopf oben sieht aus wie „Etwas genommen“/„Medikamenten-Plan“ (Symbol links, halbe Breite ab 450 px, keine Trennlinie). Kachel mit Wirkstoff + Stärke anlegen → auf der Kachel **nur der Name**; zweite Kachel gleichen Namens mit anderer Stärke → beide zeigen die Stärke.
   - Homöopathisch: „D-Potenz“ vorgewählt, „Arnica“ + 12 → im Fenster „D12“; Ø Urtinktur ohne Zahl.
   - Stift einer Kachel und „Etwas genommen“: keine obere „Stärke“ mehr; alte Kachel mit Stärke „7,5 mg“ → steht in der ersten Wirkstoffzeile, „Änderungen übernehmen“ nicht rot; nur Stärke ändern → rot, speichert.
   - Farbe „Magen und Darm“ zitronengelb, klar anders als Gold (Schmerzmittel); `ColorKey` darunter.
   - Rechner: „Salz“ → zuerst Speisesalz; „Type 405“ vor „Type 1050“; Eigelb mit Richtgewicht: kein „≈“ vor „< 0,5 g“/„0 g“. „Rezept übernehmen“ mit dem Pfannkuchen-Beispiel: „2 Eier“ → Vorschlag Ei (nicht Pfannkuchen), „500 ml Milch“ → zuerst Milch (nicht Buttermilch).
   - **Workbooks › „Fragebögen“**: Einwilligung, WHO-5/Kurztest/PHQ-9/GAD-7 ausfüllen (Antworten 52 px, 390 px), „Auswerten“ → Summe, Bereich, Zitat mit Link, ONLY-Satz, Folgebogen-Knopf; PHQ-9 Frage 9 mit „An einzelnen Tagen“ → sofort Nummern und Halteplan (im Bogen und in der Auswertung), Fokus; „Bisher ausgefüllt“ mit Löschen/Rückgängig; Schalter Anstoß; mit PIN gesperrt nicht erreichbar; Zurücknehmen. Anstoß: 7 Tage Befinden „niedergeschlagen“ im Prüfprofil (Tage zurück) → Satz auf der Seite „Tag“, „Nicht jetzt“.
   Fehler gleich beheben.
2. **Fragebögen Schritt 2 (Doc A420b):** F8 Bericht und Arzttermin – Kategorie nur auf Auswahl (wie `PRIVATE`/`REPORT_ONLY`), je Bogen Datum, Summe und Satz aus der Quelle, einzelne Antworten nur mit eigenem Haken; nie Einordnung durch ES-zen. F4 Kurve auf Antippen (ohne Grenzlinien). Hilfe-Themen für die neuen Bedienelemente (`TOPICS`) und Rundgang.
3. Rückmeldungen von Enrico bearbeiten. Doc A409b W1–W8, A412 V1–V8, A415 R1–R3, A420b F1–F8 bleiben nach Vorschlag – Widerspruch je Nummer anpassen.
4. Am Ende: Übergabe A422, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A421
- **Online-Lauf zu `8ea29f1` (A420)** #506: build und deploy „success“, nur Node-20-Hinweise. **Zwischenstand `09c7e1d`** #507 ebenso. „2 Aus ES-zen“ leer, Briefkasten `offen` leer (Anfang und Ende).
- **A420 online** (Prüfprofil „Prüfung A421“, danach gelöscht, dunkel, 390 px): Suchfeld im Rechner 471 px breit ✓, „Weizenmehl“ → BLS „Weizen Mehl, Type …“ ✓; Eigelb: Rad „2 Stück · etwa 34 g“, Quelle FDC 172184 ✓, „Selbst gewogen“ 18 → Rad ohne „etwa“, Tabelle ohne „≈“ ✓; Olivenöl EL 13,5 g / TL 4,5 g ✓; Speisesalz TL 6 g / Prise 0,4 g („Prisen“) ✓; „Rezept übernehmen“ liest Name, 4 Portionen, Zeilen ✓ (Vorschläge schlecht, behoben); Arten 53 px, 390 px nichts über den Rand ✓; Zwischenstand: eigene Kachel „Arnica D12“ (D vorgewählt) und „Ibuprofen 400 mg“ ✓. Nicht mehr geprüft: Zubereitung unter „Das ist drin“, Wirkstoffe im Plan-Formular, Foto eines Rezepts.
- **Befunde und behoben:** (1) „Type 1050“ vor „405“ → `numeric`. (2) „Salz“ zeigte Salzstangen statt Speisesalz → Grundwort-Rang. (3) „≈ < 0,5 g“ → `approxText`. (4) Rezept: „2 Eier“ → Pfannkuchen (über „Eierkuchen“), „Milch“ → Buttermilch → `singulars`, `foundAs` nach hinten, „beginnt mit dem Wort“ vor Grundwort.

## Gebaut in A421
- **Stärke nur bei den Wirkstoffen** (Enrico 16:30, 16:34, 16:37/16:38): `strOfWirks`, `wirksFromStr`, `mergeStr` in `meds.ts`; Stärke ohne Wirkstoffnamen gültig (`cleanWirks`) – dadurch reagiert „Änderungen übernehmen“ auf eine Stärke allein. Alle vier Stellen mit `WirkList`: „Etwas genommen“, Plan-Formular (Wirkstoffe stehen dort jetzt unter der Indikation, nicht mehr unter „Mehr zum Mittel“; Foto füllt Wirkstoff und Stärke), **„Eigene Kachel anlegen“** und Stift. Nicht lesbare alte Stärke bleibt als Feld „Stärke (bisher)“ (`loose`). `addOnceTile` nimmt `wirks`, `herst`.
- **Potenzen** (Enrico 16:32, Quellen HAB, aponet, Ärzte Zeitung): `POT_UNITS` D, C, LM, Q vor der Zahl, `Ø` Urtinktur, `WIRK_UNIT_NAME`; bei `homoe` vorn.
- **„Eigene Kachel anlegen“** als großer Knopf (Enrico 16:39, 16:50 Bildschirmfoto): `summary.add.owntile__open`, Regeln mit `.more.owntile >` gegen `.more summary`, `@container` 50 %.
- **„Kachel anlegen“** (Enrico 17:03): Knopf heißt so und ist Hauptknopf `.btn.btn--go` in der Akzentfarbe (auch „Auswerten“); „Schon eingetragen“: Art unter dem Namen statt daneben (Chips waren schmal gequetscht).
- **Kacheln ohne Stärke** (Enrico 16:57): `MedTile` nur Name, `twin` bei gleichem Namen.
- **Farbe „Magen und Darm“** (Enrico 16:48): `#f2e20c` statt `#856b2c`.
- **Suche**: Grundwort/Wortanfang/Zahlen (`searchPool`), `singulars` für Rezepte, `approxText`.
- **Fragebögen Schritt 1** (Doc A420b, Nachtrag Enrico 16:25/16:26): `model/mind.ts`, `ui/Mind.tsx`, `profile.mind` (`cleanMind` in `cleanProfile`, `s/mind` in `merge.ts`, nicht in `outFile`), `wipeMindAll` in `sync.ts`, `Win` `{ k: 'mind' }` in `Books.tsx`, Knopf auf der Seite Workbooks, `MindNudge` in `App.tsx`, `PHONES` exportiert, Hilfe-Orte „Fragebögen Befinden“ und „Fragebogen ausfüllen“ (der Ort „Fragebögen“ gehört dem AUDIT), Datenschutz (`PRIVACY_DATE` 20.12.2026), CSS `.mind__*`.
  - **Quellen am 20.12.2026 aufgerufen:** phqscreeners.com (Pfizer): PHQ-9 „German for Germany“, GAD-7 nur „German for Austria“/„Switzerland“ (Österreich genommen), **kein deutscher PHQ-4** → Kurztest aus PHQ-2 + GAD-2 wörtlich; Nutzung „keine Genehmigung erforderlich“. Auswertung PHQ-9: PHQ-D Manual 2002 Abschnitt 4.2 (Uni Heidelberg). GAD-7/Kurztest: englische „Instructions“ (Schwellen 5/10/15; PHQ-2/GAD-2 ab 3 → ganzer Bogen), englisch zitiert. WHO-5 deutsch 1998 (Hillerød): Seite psykiatri-regionh.dk und die INEE-Kopie stehen hinter Sicherheitsprüfungen (nicht umgangen) – Wortlaut aus dem Text des Originalformulars (Suchindex), Prozent ×4 und Schwelle „raw score below 13“ aus WHO 2024 (englisch). PDFs im eingebauten Browser mit pdf.js (cdnjs) im Seitenkontext gelesen (WebFetch gibt Wortlaut nicht heraus).
- Test `src/a421.test.ts` (19), `a405.test.ts` angepasst. **Ganzer Lauf 3060 grün** (1440 + 840 + 780), E-Sources `src/workspace` 2250 grün, Typprüfung sauber, Probebau gelungen. Handbuch Kap. 15 und Änderungsverzeichnis, LIESMICH, Lastenheft F-282, `live_project.py A421 2026-12-20`.

## Für Enrico
ES-zen neu laden. **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“ und das Training prüfst du selbst am iPhone.

## Prüfliste A421 für Enrico (wenn er Zeit hat)
1. Medikamente › „Eigene Kachel anlegen“: Schmerzmittel mit Wirkstoff und Stärke anlegen – Kachel zeigt nur den Namen?
2. Globuli: „D-Potenz“ + 12 → „D12“ im geöffneten Fenster?
3. Workbooks › „Fragebögen“: WHO-5 einmal ausfüllen – ist die Auswertung verständlich und ruhig genug?

## Offen
- Fragebögen F8 (Bericht/Arzttermin auf Auswahl), F4 Kurve, Hilfe-Themen/Rundgang (Auftrag 2).
- Richtgewichte beim normalen Eintragen von BLS-Kacheln; weitere Richtgewichte nur mit Quelle.
- Eigene Produkte geräteweit (Frage), E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A421, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **275:** Eine allgemeine Regel wie `.more summary { display: list-item; padding: 10px 0 }` schlägt eine Knopfklasse (`.add`) am `summary`. Knöpfe als `summary` immer mit dem Elternteil im Selektor (`.more.owntile > summary…`) und im Browser ansehen.
- **276:** ΔE reicht nicht: zwei Farben mit gleichem Farbton und nur anderer Helligkeit (Gold `#ecb85c`, Ocker `#856b2c`) sehen auf dunklen, getönten Kacheln gleich aus. Neue Farben auch nach Farbton-Abstand wählen.
- **277:** Grundwort-Rang allein („Speisesalz“ vor „Salzstangen“) schiebt „Milch 3,5 %“ hinter „Buttermilch“ – ein Name, der mit dem Wort beginnt, gehört davor. Suchregeln immer mit Salz, Milch, Mehl, Eier testen.
- **278:** Wortlaut fremder Bögen: WebFetch gibt ihn nicht heraus, PDFs liest der eingebaute Browser mit pdf.js im Kontext der Herausgeberseite (gleiche Herkunft). Sicherheitsprüfungen („Just a moment…“, security-check) nie umgehen – andere amtliche Quelle suchen und das im Code vermerken.
- **279:** `npm i` im Hintergrund (`( … &)`) überlebt den `device_bash`-Aufruf nicht – im Vordergrund installieren.
