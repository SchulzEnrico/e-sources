# A418 – Übergabe E-Sources (ES-zen: A417 online bestätigt, weitere Chip-Reihen in einer Flucht, Doc Nährwertrechner)

Stand: 20.12.2026, Nachmittag · Chat A418 · Nächster Chat: **A419 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A419 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A418: Chip-Raster je Stelle, Haken in der Ecke, Lehre 267) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3022 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. **Doc A418 „Nährwertrechner wie Foodlex“ ist entschieden** (Enrico 15:27 „Das soll wie bei foodlex sein. es muss so genau wie möglich gehen“, C, N1–N9 eingetragen, Abschnitt „Entscheidung“) – bauen ab A419. Prüflisten A379–A418 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` in A418 neu angelegt).

## Auftrag A419
1. **A418 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A419“, danach löschen, dunkel, breit und 390 px): „Kacheln zum Start“ (Willkommen bzw. Menü › „Neues Profil …“) gleich breit, „Mehr zur Auswahl“ volle Zeile; „Plan ändern“ › Gruppen-Chips gleich breit, Haken oben rechts, „Wiederholungen“ einzeilig; „Training heute“ › „Zuletzt benutzt“ (Band); Medikamente › „Zuletzt genommen“ und „Schon eingetragen“ mit ✕ (Einwilligung nötig); Gewohnheiten › Größen; Strichcode › „Wohin gehört es?“ (160 px); Tag › „Etwas festhalten“.
2. **Nährwertrechner bauen (Doc A418, entschieden C, „so genau wie möglich“):** zuerst Nutzungsbedingungen des BLS 4.0 auf blsdb.de lesen (Quellenangabe, Weitergabe in einer App) und die Daten (Download) prüfen; dann BLS als eigenes, erst bei Bedarf geladenes Paket in Suche, „Dazu“ und Zutaten (Reihenfolge eigene › Pool › Schweizer DB › BLS, Quelle am Treffer); danach Fenster „Nährwerte berechnen“ im Menü und dieselbe Tabelle in „Gericht zusammenstellen“ (Big 7 je 100 g, je Portion, gesamt; volle Nachkommastellen, Runden erst in der Anzeige; gegarte Formen; gewogenes Fertiggewicht; „Als Gericht speichern“; „Nährwerttabelle teilen“; folgt `showsNumbers`). Hilfe, Rundgang, Handbuch Kap. 15, Datenschutz (Quelle).
3. Noch nicht umgestellt (im Browser ansehen, nicht nach Gefühl): `.fedask div`, `.invite div`, `.row--hint div`, `.friends__list .row`, `.fb-row`.
4. Rückmeldungen von Enrico (Kurzbefehl „ES-zen-Werte“, Training am iPhone, Prüflisten) bearbeiten. Doc A409b W1–W8, A412 V1–V8, A415 R1–R3 bleiben nach Vorschlag – Widerspruch je Nummer anpassen.
5. Am Ende: Übergabe A419, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A418
- **Online-Lauf 503 zu `89c44c0` (A417)**: build und deploy „success“. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A417 online** (Prüfprofil „Prüfung A418“, danach gelöscht, dunkel): „Wasser“ breit – „Womit zählst du?“ 3 × 113 px, „Nur ein Teil …“ und „Gemischt mit oder dazu“ 152 px gleich; 390 px 115/174 px, kein Überstand ✓. Halbes Glas eingetragen ✓. Menü 390 px: „Synchronisieren“/„Werte aus Health“ je 180 px, bündig ✓. Plan per Namensliste (Kraft: Kniebeuge, Liegestütz; Rumpf: Plank). „Weitere Gruppe“ „Beine“ › Hinzufügen → Fokus im Feld, Feld leer, Chip da ✓. Timer bei Plank: drei Knöpfe je 148 px, „Abbrechen“ 460 px volle Zeile ✓. Rundgang 6 Schritte: „Weiter“ immer 236 px rechts von „Beenden“ im Kasten ✓. „Springen zu“ 2 × 2 je 232 × 36 ✓.

## Gebaut in A418
- **Chip-Reihen je Stelle als Raster** (Block „A418“ am Ende von `zen.css`, vorher online per eingeschobenem `<style>` gemessen, Lehre 264): `.chips--start` (neu in `ui/ProfileSheets.tsx`, vorher 44–84 px nach Text), `.ex__used` (Gruppen 86/90/73 → 152), `.ex__others`, `.habit__recent`, `.owntile__recent` (`.recent__item` flex, Chip füllt), `.chips--size`, `.chips--day`, `.arts` (160 px). Nicht-Chips in diesen Fieldsets volle Zeile.
- **Haken in der Ecke**: In allen gleich breiten Chip-Rastern (auch `chips--even`, `adds-edit`) steht ✓ absolut oben rechts – „Wiederholungen ✓“ brach in 152 px zweizeilig um (53 px hoch), jetzt 44 px.
- Test `src/a418.test.ts` (4). **Ganzer Lauf 3022 grün** (1419 + 833 + 770), E-Sources `src/workspace` nach `live_project.py` 2250 grün, Typprüfung sauber, Probebau gelungen. Handbuch Kap. 15 und Änderungsverzeichnis, LIESMICH, Lastenheft F-282, `live_project.py A418 2026-12-20`.
- **Entscheidungs-Doc „A418 – ES-zen: Nährwertrechner wie Foodlex“** (Enrico 15:15) https://claude.ai/artifact/3szWQGXucABXbdNEFjPyDf, PDF `docs/Arbeitspakete/A418_ES-zen_Naehrwertrechner.pdf` – N1–N9, Vorschlag C.

## Für Enrico
ES-zen neu laden. **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“).

## Prüfliste A418 für Enrico (wenn er Zeit hat)
1. „Plan ändern“: Gruppen-Chips gleich breit, Haken klein oben rechts – gefällt dir der Haken in der Ecke?
2. Neues Profil / Willkommen: „Kacheln zum Start“ in gleich breiten Spalten?
3. Medikamente › „Zuletzt genommen“: Knöpfe gleich breit, ✕ daneben?

## Offen
- Nährwertrechner (Bau ab A419), Knopfreihen in Hinweiskästen (s. Auftrag 3).
- Eigene Produkte geräteweit (Frage), E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A418, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **267:** Ein Haken `::after` als Flex-Kind nimmt in schmalen gleich breiten Chips Platz vom Text – lange Wörter trennen dann („Wiederholun-gen“). In Rastern den Haken absolut in die Ecke setzen; Höhe aller Chips einer Reihe messen, nicht nur die Breite.
