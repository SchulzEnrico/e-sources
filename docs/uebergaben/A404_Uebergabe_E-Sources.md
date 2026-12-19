# A404 – Übergabe E-Sources (ES-zen: A403 online geprüft, Medikamenten-Kacheln mit eigener Farbe und „Wofür“, ohne Art)

Stand: 19.12.2026, abends · Chat A404 · Nächster Chat: **A405 E-Sources** · ein Commit (A404, nach Enricos „cpo“)

## Startanweisung für den neuen Chat
> Das ist Chat **A405 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (letzte Regel A404: Medikamenten-Kacheln) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (2861 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188). Läufe liest man im eingebauten Browser unter github.com/SchulzEnrico/e-sources/actions (die API ist aus Container und VM gesperrt). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A404 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` ggf. neu anlegen; `live_project.py A<n> JJJJ-MM-TT`).

## Auftrag A405
1. **Offene Frage Fett-Ring** (seit A403, in A404 um 20:0x erneut gestellt, noch ohne Antwort): Soll **Fett** als Grenz-Ring auf „Essen“ (DGE-Richtwert etwa 30 % der Energie, „bis … g“ wie Salz)? Vorschlag Claude: Ja. Bei Ja: wie `khStd` aus dem Energieziel, `max: true`, Quelle am Bautag prüfen, Hilfe, Handbuch. Zucker nicht (siehe A403).
2. **A404 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A405“, danach löschen; auch 390 px): Medikamente-Einwilligung, zwei eigene Kacheln (eine mit „Wofür“ und Quelle „Packung“, eine ohne) → Kacheln ohne Art, verschiedene Farbränder, „Wofür“ unter dem Namen (höchstens 2 Zeilen); „Deine Kacheln“: farbiger Punkt, „Wofür: noch nichts eingetragen“, Stift öffnet das Feld, Speichern → steht auf der Kachel, Meldung am Ort; eine Kachel entfernen → Farben der anderen bleiben; Tastatur: Stift und Speichern erreichbar.
3. Zurückgestellt: Foto-Lesung von Enricos Trainingsblatt (Lehre 193), Kurzbefehl mit Workouts (E12, mit Enrico am iPhone).
4. Am Ende: Übergabe A405, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A404
- **Lauf 487 (A403, 4bb0396) grün**, build 1m 39s, deploy 11 s, nur Node-20-Warnungen (build und deploy), keine Anmerkung aus dem ES-zen-Schritt. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A403 online** (Prüfprofil „Prüfung A404“, frischer Tab, kein „Jetzt laden“ nötig; danach über „Endgültig löschen“ gelöscht, Startseite leer): Essen-Ringe Eiweiß, Kohlenhydrate (20 von 306 g = 50 % von 2.450 kcal), Ballaststoffe, Salz ohne Quellenzeile, kein „Mahlzeiten“ ✓; Trinken-Ring ohne Quelle ✓; Tagesablauf neueste oben, auch im Fenster ✓; Löschen → „„Brot“ gelöscht · Rückgängig“ genau an der Stelle, Rückgängig holt zurück, nach 2 s weg ✓; „Schon eingetragen“ zeigt Zopiclon bei „Anderes Medikament“, Antippen setzt Schlaf- und Beruhigungsmittel ✓; doppelt → „Zopiclon 7,5 mg gibt es schon als Kachel“, Felder bleiben ✓; Kachel „7,5 mg“ in einer Zeile, Art darunter ✓; „Profil löschen“ → „mit Einträgen an 1 Tag“ ✓; 390 px ohne Überstand (Essen, Medikamente) ✓. **Ohne Befund.**

## Befunde Enrico (19.12. 20:04, Bildschirmfoto) und gebaut in A404
- **„Das da Homöopathisch steht ist nicht gut“** – auf seinem Gerät klebte die Art sogar am Namen („D12Homöopathisch“, „CompHomöopathisch“, Silbentrennung). Neu `MedTile`: nur Name mit Stärke, Art nur im Vorlesetext (`aria-label`).
- **„unterschiedliche Medikamente andere Akzentfarben“:** `TILE_COLORS` (Chakren-Farben ohne Rot, dazu Silber), `tileColors(p)` fest nach Anlegedatum über Plan-Mittel und eigene Kacheln (auch entfernte zählen mit); Rand der Kachel (`--med`), Punkt in „Deine Kacheln“. Gewählt: je Mittel (wörtlich), nicht je Art – kann leicht umgestellt werden, falls Enrico Farbe je Art möchte.
- **„es fehlt die Angabe, wogegen das hilft“:** `OnceTile.fuer` (Text + Quelle, `cleanInfo`), `fuerOf` (Kachel › gleichnamiges Mittel im Plan, gleiche Stärke zuerst; nie geraten), `setTileFuer`; UI `FuerField` (mit `ASK_THERE`, „Woher steht das?“) beim Anlegen und `TileFuer` über den Stift in „Deine Kacheln“. Auf der Kachel neutral nur der Text (kein „hilft“), Quelle im Vorlesetext und Tooltip, in „Deine Kacheln“ sichtbar („Wofür (laut Packung): …“).
- Hilfe `me-fuer`, Handbuch Kap. 15, LIESMICH, Lastenheft F-282, `a404.test.ts` (7). **Ganzer Lauf: 2861 grün** (1357 + 819 + 685), `tsc -p es-zen` sauber, Probebau gelungen, `live_project.py A404 2026-12-19`.

## Prüfliste A404 für Enrico (wenn er Zeit hat)
1. Medikamente: deine Kacheln ohne „Homöopathisch“, jede mit eigener Randfarbe.
2. „Eigene Kachel anlegen“ › „Deine Kacheln“ › Stift bei „Arsenicum Album D12“ → „Wofür“ so eintragen, wie es auf der Packung steht, Quelle „Packung“ › Speichern → steht auf der Kachel.

## Offen
- Fett-Ring (Frage an Enrico), A404 online prüfen (A405), E12 Kurzbefehl am iPhone, Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A404, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.

## Lehren
- **212:** Farben zum Auseinanderhalten fest an etwas Bleibendes binden (Anlegedatum, auch Entferntes mitzählen) – nie an die Stelle in der sichtbaren Liste, sonst wechselt ein Mittel seine Farbe, wenn ein anderes wegkommt.
- **213:** Kleine Zusatzzeilen auf Kacheln mit `hyphens: auto` und Inline-Anschluss kleben auf manchen Geräten am Namen – Zusatzangaben als eigenen Block bauen oder weglassen.
- **214:** Online-Läufe sind über die GitHub-API aus dem Container gesperrt (403) – im eingebauten Browser unter /actions lesen.
