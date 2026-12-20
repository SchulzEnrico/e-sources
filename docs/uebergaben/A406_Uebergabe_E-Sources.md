# A406 – Übergabe E-Sources (ES-zen: A405 online geprüft, Art einer Medikamenten-Kachel ändern und übernehmen)

Stand: 20.12.2026, früh · Chat A406 · Nächster Chat: **A407 E-Sources** · ein Commit (A406, nach Enricos „cpo“)

## Startanweisung für den neuen Chat
> Das ist Chat **A407 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regel Medikamenten-Kacheln, Stand A406) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (2872 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); Läufe im eingebauten Browser unter github.com/SchulzEnrico/e-sources/actions. In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A406 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` musste in A406 neu angelegt werden; `live_project.py A<n> JJJJ-MM-TT`).

## Auftrag A407
1. **Fett-Ring – Antwort Enrico noch offen** (gefragt in A403–A406): Soll **Fett** als Grenz-Ring auf „Essen“ (DGE-Richtwert etwa 30 % der Energie, „bis … g“ wie Salz)? Vorschlag Claude: Ja. Bei Ja: `fettStd` wie `khStd` in `model/soll.ts` (aus `sollOf(p, 'kcal')`, 9 kcal je g, `max: true`), `'fett'` in `SOLL_IDS`, `KINDS`, `NUT`, `RING_OF.naehr`, `SOLL_AT.essen`; Quelle am Bautag prüfen; Hilfe, Handbuch, Test. Zucker nicht.
2. **A406 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A407“, danach über Profil und Grunddaten › „Dieses Profil löschen …“ › „Endgültig löschen“; auch 390 px): Kachel „Zopiclon“ als Schmerzmittel anlegen → gelb; (a) antippen › Art „Schlaf- und Beruhigungsmittel“ › „Für die Kachel übernehmen“ → „Kachel geändert ✓“ neben dem Knopf, nichts eingetragen, Kachel blauviolett; (b) „Deine Kacheln“ › Stift › Art/Name/Stärke ändern › „Übernehmen“ → „Kachel geändert ✓“ in der Zeile, Fokus auf dem Stift; (c) doppelte Art+Name → „… gibt es schon als Kachel“; (d) „Magnesium 400“ in 390 px mit Trennstrich; (e) Plan-Mittel antippen → „Art im Plan übernehmen“. Per Tastatur erreichbar.
3. Zurückgestellt: Foto-Lesung von Enricos Trainingsblatt (Lehre 193), Kurzbefehl mit Workouts (E12, mit Enrico am iPhone).
4. Am Ende: Übergabe A407, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A406
- **Lauf 489 (A405, 03303e3) grün**, build 2m 3s, deploy 11 s, nur Node-20-Warnungen (build und deploy). „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A405 online** (Prüfprofil „Prüfung A406“, danach gelöscht, Startseite leer): Zopiclon (Schlaf-/Beruhigungsmittel) blauviolett, Omega-3 und Magnesium (Anderes Medikament) beide hellblau ✓; „Farbe = Art:“ nur mit den zwei vorhandenen Arten ✓; Stift › „Wofür“ › Speichern per Tastatur → „Wofür gespeichert ✓“ in der Zeile, Fokus auf dem Stift, nach 2 s weg ✓; 390 px ohne Überstand, „Wofür“ mit Trennstrich ✓.
- **Befund (behoben):** Kachelname „Magnesium 400“ brach in 390 px mitten im Wort um („Magnesiu|m“) – `.tile--med` hatte `hyphens: manual`; jetzt `.tile__name` mit `hyphens: auto` (online per eingefügter Regel geprüft: „Magnesi-um“).

## Gebaut in A406
- **Meldung Enrico 20.12. 06:13** (Screenshots): „Die unterschiedlichen Medikamente dürfen nicht die gleiche Farbe haben. Zopiclon ist ein Schlafmittel und Omega-3 ist als anderes Medikament angelegt. Das Ändern der Medikamentklasse in den Einstellungen der Kachel ist auch nicht möglich. Es fehlt ein Button für Einstellungen übernehmen.“ – Ursache: Beide Kacheln sind in Enricos Daten als **Schmerzmittel** gespeichert (Gelb = Schmerzmittel); im Fenster „Etwas genommen“ gab es nur „Eintragen“ (trägt eine Einnahme ein, ändert die Kachel nicht). Farben je Art sind alle verschieden (jetzt mit Test).
- `editOnceTile` (Art, Name, Stärke; noch nicht umgezogene Kachel aus „Gewohnheiten“ zieht dabei um, nur diese; gleiche Art+Name+Stärke einer anderen Kachel → `'twin'`) und `setMedGroup` (Plan-Mittel, Korrektur ohne neuen Stand) in `model/meds.ts`.
- Fenster „Etwas genommen“ (`OnceSheet`): beim Antippen einer Kachel gibt `MedTiles` `kachel` bzw. `plan` mit; Block `.tileapply` unter „Stärke“ mit „Für die Kachel übernehmen“ / „Art im Plan übernehmen“ (aria-disabled ohne Änderung), Meldung 2 s daneben, Hinweis „eingetragen wird nichts“.
- „Deine Kacheln“ › Stift (`TileFuer`): Art (Auswahl), Name, Stärke, „Wofür“, Knopf „Übernehmen“; Meldung „Kachel geändert ✓“ / „Wofür gespeichert ✓“ in der Zeile, Fokus zurück auf den Stift; Fehler „Bitte einen Namen eintragen.“ bzw. „… gibt es schon als Kachel.“ am Ort.
- Hilfe `me-fuer` (Name „Wofür, Art und Farbe der Kachel“, Ort auch `.tileapply`; ohne Gedankenstrich – Test A366), Handbuch Kap. 15 und Änderungsliste, LIESMICH, Lastenheft F-282, `a406.test.ts` (6). **Ganzer Lauf: 2872 grün** (1354 + 819 + 699), `tsc -p es-zen` sauber, Probebau gelungen, `live_project.py A406 2026-12-20`.

## Für Enrico (seine Daten)
Omega-3 und Zopiclon in seinem ES-zen stehen als „Schmerzmittel“. Nach dem Laden der neuen Fassung: Kachel antippen › richtige Art wählen › „Für die Kachel übernehmen“ (oder „Deine Kacheln“ › Stift › „Übernehmen“). Danach haben sie verschiedene Farben.

## Prüfliste A406 für Enrico (wenn er Zeit hat)
1. Medikamente › Kachel „Zopiclon“ antippen › „Schlaf- und Beruhigungsmittel“ › „Für die Kachel übernehmen“ → Farbe wechselt, nichts eingetragen.
2. Dasselbe für Omega-3 („Anderes Medikament“ oder „Nahrungsergänzung“).
3. „Eigene Kachel anlegen“ › „Deine Kacheln“ › Stift: Art, Name, Stärke ändern › „Übernehmen“.

## Offen
- Fett-Ring (Antwort Enrico), A406 online prüfen (A407), E12 Kurzbefehl am iPhone, Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A406, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.

## Lehren
- **218:** Gleiche Farbe bei verschiedenen Mitteln heißt bei „Farbe je Art“ immer: gleiche gespeicherte Art. Zuerst die Daten prüfen (welche Art hat die Kachel?), dann sorgen, dass Enrico sie selbst ändern kann – nicht die Farblogik umbauen.
- **219:** Ein Fenster, das aus einer Kachel geöffnet wird, braucht neben „Eintragen“ einen eigenen Knopf für Änderungen an der Kachel selbst – sonst wirkt eine Auswahl dort wie eine Einstellung, die nirgends ankommt.
- **220:** `hyphens: manual` auf einer Kachel lässt `overflow-wrap: anywhere` mitten im Wort brechen. Namen als eigenen Block mit `hyphens: auto` setzen; in 390 px mit einem langen Namen prüfen.
