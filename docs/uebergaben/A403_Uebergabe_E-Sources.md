# A403 – Übergabe E-Sources (ES-zen: A402 online geprüft, Ringe mit Kohlenhydraten und ohne Quellenzeile, Tagesablauf neueste oben)

Stand: 19.12.2026, abends · Chat A403 · Nächster Chat: **A404 E-Sources** · ein Commit (A403, nach Enricos „cpo“)

## Startanweisung für den neuen Chat
> Das ist Chat **A404 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (letzte Regeln A403: Ringe ohne Quelle, Kohlenhydrate, kein Platzhalter Mahlzeiten, Tagesablauf umgedreht) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (2854 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A403 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` ggf. neu anlegen; `live_project.py A<n> JJJJ-MM-TT` – Datum im ISO-Format).

## Auftrag A404
1. **Offene Frage an Enrico (19:50):** Soll **Fett** als Grenz-Ring dazukommen (DGE-Richtwert etwa 30 % der Energie, „bis … g“ wie Salz)? Zucker als Ring wurde nicht empfohlen (Packungsangabe „davon Zucker“ enthält Obst- und Milchzucker, die WHO-Grenze gilt nur für zugesetzten Zucker). Antwortet er mit Ja: wie `khStd` aus dem Energieziel rechnen, `max: true`, Quelle prüfen (am Bautag), Hilfe und Handbuch.
2. **A403 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A404“, zuerst „Jetzt laden“, danach löschen; auch 390 px):
   - Essen: Ringe ohne Quellenzeile; Ring „Kohlenhydrate“ nur mit Energieziel (Grunddaten ausfüllen); kein Platzhalter „Mahlzeiten“.
   - Tagesablauf: neueste oben, auch im Fenster „Ganzen Tagesablauf zeigen“; Eintrag löschen → „Rückgängig“ steht an der richtigen Stelle.
   - Medikamente › „Eigene Kachel anlegen“: „Schon eingetragen“ zeigt Zopiclon auch bei „Anderes Medikament“; Antippen stellt die Art um; doppelt → „… gibt es schon als Kachel“; Kachel: „7,5 mg“ in einer Zeile, Art darunter.
   - Profil löschen mit nur einem Medikamenten-Eintrag: „mit Einträgen an 1 Tag löschen?“.
   - „Training gestern“ klein – in A402 und A403 nicht online geprüft (kein Training im Prüfprofil), durch Tests abgedeckt.
3. Zurückgestellt: Foto-Lesung von Enricos Trainingsblatt (Lehre 193), Kurzbefehl mit Workouts (E12, mit Enrico am iPhone).
4. Am Ende: Übergabe A404, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A403
- **Lauf 486 (A402, 6935747) grün**, build und deploy erfolgreich, nur die bekannte Node-20-Warnung. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A402 online** (Prüfprofil „Prüfung A403“, frischer Tab ohne „Jetzt laden“, danach gelöscht): Einwilligung ✓; Seite Medikamente ohne „So oft genommen“ ✓; „Eigene Kachel anlegen“ → Kachel oben, „Schon eingetragen“ danach leer ✓; Papierkorb + „Rückgängig“ ✓; Überblick Woche: Karte da, „Ausblenden“ weg, „Hinweise einstellen“ › „So oft genommen (Medikamente)“ wieder an ✓; Berichtsauswahl nennt Medikamente ✓; 390 px ohne Überstand ✓.
- **Befunde (gleich behoben):** „Schon eingetragen“ nur bei passend gewählter Art (ab Werk „Anderes Medikament“ → Zopiclon unsichtbar); doppelt anlegen still ohne Wirkung; Kachel brach „7,5 / mg“ um und klebte die Art an („mgSchlaf-“); „Profil löschen“ ohne Tage trotz Medikamenten-Eintrag.

## Befunde Enrico (19.12. 19:50/19:54) und gebaut in A403
- **„Die Quellen brauchen wir hier nicht aufführen, das kostet nur Platz“:** `SollRing` zeigt die Herkunft nur bei „ärztlich festgelegt“/„dein Ziel“; Quelle bleibt im Vorlesetext und in „Soll und Grenzen“.
- **„Wichtiger ist aber, dass dort auch Kohlenhydrate mit aufgeführt werden“:** `kh` in `SOLL_IDS`, `KINDS`, `NUT`; `khStd` (> 50 % des Energieziels, 4 kcal je g, Quelle DGE-Positionspapier, BfR bestätigt, geprüft 19.12.2026); Reihenfolge Essen: Eiweiß, Kohlenhydrate, Ballaststoffe, Salz (auch Karte „Nährwerte“).
- **„Die Mahlzeiten machen irgendwie keinen Sinn … sagt gar nichts aus“:** `OPEN_IDS` ohne `essen`; eigenes Mahlzeiten-Ziel bleibt als Ring.
- **„Der Tagesablauf muss chronologisch andersrum angezeigt werden. Oben das letzte“:** `dayList` umgedreht, `FragmentRow` mit `after`.
- Dazu: `MedOwnTile` (alle Arten, `twin`, `tileTitle`, `.tile .tile__sub`), `dropDays` mit `meds.once`/`meds.takes`, Hilfe `me-ownrecent`.
- `a403.test.ts` (11), a401/meds375/soll374 an die Entscheidungen angepasst. **Ganzer Lauf: 2854 grün** (1350 + 812 + 692), `tsc -p es-zen` sauber, Probebau gelungen. Handbuch Kap. 15, LIESMICH, Lastenheft F-282, `live_project.py A403`.

## Prüfliste A403 für Enrico (wenn er Zeit hat)
1. Essen: Ringe ohne „Quelle: …“, neuer Ring „Kohlenhydrate“, kein „Mahlzeiten“.
2. Tag: neuester Eintrag oben.
3. Medikamente › „Eigene Kachel anlegen“: Zopiclon steht gleich unter „Schon eingetragen“ – antippen › „Anlegen“.

## Offen
- Fett-Ring (Frage an Enrico), A403 online prüfen (A404), E12 Kurzbefehl am iPhone, Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A403, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.

## Lehren
- **209:** Eine Auswahl „Schon eingetragen“ darf nicht von einer Vorwahl abhängen, die der Nutzer erst ändern muss – sonst sieht er nichts. Alles zeigen und beim Antippen die Vorwahl mitsetzen.
- **210:** Ein Knopf, der still nichts tut (z. B. Doppeltes anlegen), wirkt kaputt: immer am Ort sagen, warum.
- **211:** `live_project.py` will das Datum als `JJJJ-MM-TT` – ein deutsches Datum schreibt es ungeprüft in `LIVE_STAND`.
