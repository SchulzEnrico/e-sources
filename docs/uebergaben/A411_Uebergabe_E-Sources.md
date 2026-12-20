# A411 – Übergabe E-Sources (ES-zen: A410 online geprüft, Rot ruhiger, Hinweis zur Art, globale Suche W7, Vorschlag beim Befinden W8, App-Symbol Z; E-Sources: im Kopf nur das E)

Stand: 20.12.2026, vormittags · Chat A411 · Nächster Chat: **A412 E-Sources** · ein Commit hier (A411, nach Enricos „cpo“); im Portfolio-Repo nichts zu tun (der Knopf lädt `es-zen/favicon.svg` direkt)

## Startanweisung für den neuen Chat
> Das ist Chat **A412 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A411: Rot ruhig, `ArtHint`, Suche `search.ts`, `moodHits`/`MoodBox`, Symbol Z, Produkte geräteweit) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (2952 Tests, davon ES-zen-Teil in `a411.test.ts`) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); im eingebauten Browser unter github.com/SchulzEnrico/e-sources/actions. In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A411 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` in A411 neu angelegt).

## Auftrag A412
1. **A411 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A412“, danach löschen – **eigene Produkte bleiben dabei geräteweit stehen, selbst wegräumen**; Darstellung „Dunkel“, auch 390 px und Tastatur):
   - **Suche:** Lupe oben neben dem Fragezeichen und Alt/⌥+S; Treffer für Kachel, Eintrag mit Notiz, Kurznotiz, „Was mir guttut“, Workbook (mit PIN gesperrt: nur „Wenn es zu viel wird“), Mittel über Indikation/„Hilft auch bei“/Erfahrung; Schlafmittel ganz zuletzt mit festem Satz, nie Menge oder Uhrzeit; Treffer öffnet die Stelle (anderer Tag, Kachel, Mittel, Workbook-Seite), zurück bleibt das Suchwort.
   - **Kasten beim Befinden:** „angespannt“ eintragen → Kasten über der Tagesliste mit eigenem Eintrag aus „Was mir guttut“ (Stichwort Unruhe/Stress) und pflanzlichem Mittel, **nie** Zopiclon; „Ausblenden“, „Nicht mehr zeigen“ (Schalter unter „Hinweise einstellen“), bei „hoffnungslos“ zusätzlich „Wenn es zu viel wird“.
   - **Rot:** dunkelroter Ton mit Schatten nach innen, hell und dunkel, Fokusrahmen sichtbar.
   - **Hinweis zur Art:** „Husten und Erkältung“ in „Eigene Kachel anlegen“ und „Etwas genommen“ → „mit Codein … unter „Opioide““.
   - **Symbol:** ES-zen-Kopf zeigt das Z, Tab-Favicon Z, Portfolio-Knopf Z, E-Sources-Kopf nur das E, Library-Eintrag ES-zen mit Z; das ganze Logo nur im leeren Portal/Pad.
2. **Offene Grundsatzfrage** (beim Prüfen bemerkt): Eigene Produkte (`state.foods`) liegen geräteweit, nicht je Profil – „Profil löschen“ nimmt sie nicht mit. Nur ansprechen, wenn Enrico danach fragt oder es ihn stört; sonst in der Liste lassen.
3. Doc A409b: W1–W8 jetzt alle nach Vorschlag gebaut (Spalte „Antwort Enrico“ leer); widerspricht Enrico bei einer Nummer, anpassen.
4. Zurückgestellt: Foto-Lesung (Lehre 193), Kurzbefehl mit Workouts (E12, am iPhone; Signieren nur am Mac, Lehre 190).
5. Am Ende: Übergabe A412, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A411
- **Lauf 494 (A410, a358c8d) grün**, build 2 m 45 s, deploy 11 s, nur Node-20-Hinweise. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A410 online** (Prüfprofil „Prüfung A411“, danach gelöscht, `dunkel`): alle 19 Arten in „Eigene Kachel anlegen“, fünf Kacheln angelegt, „Farbe = Art:“ ✓; Mischwarnung Zopiclon + Cetirizin ✓; „Über dieses Mittel“: Indikation mit Quelle, Wirkung „macht müde, beruhigend“, „Hilft auch bei“ mit Komma, Knopf erst rot, per Tastatur „Für dieses Mittel gespeichert ✓“, danach gesperrt, Fokus bleibt ✓; ✕ am selben Tag entfernt ganz (Absicht, Verlauf erst ab dem Folgetag) ✓; Erfahrung an eigener Kachel ✓; „Frühere Notizen“ › „Als Indikation übernehmen“ ✓. K4 Brot: Knopf erst nach Änderung rot, „Eigenes Produkt angelegt ✓“, Fenster bleibt ✓; Liste: Pool-„Brot“ „Name schon als Kachel“ ✓. „Plan ändern“: nach „Plan geändert ✓“ nicht mehr rot, „Fertig“ schließt ✓. E-Sources: leeres Pad mit ganzem Logo ✓. 390 px ohne Überstand ✓.

## Behoben in A411
- **Hinweis zur Art fehlte im Bereich Medikamente:** `H.GROUPS[].hint` (z. B. „mit Codein oder Dihydrocodein bitte unter „Opioide““) stand seit dem Umzug (MB6) nur noch bei den Gewohnheiten. Jetzt `ArtHint` unter beiden Auswahlen in „Eigene Kachel anlegen“/Stift und im Fenster „Etwas genommen“.
- Reste der Prüfung A410 (zwei „Brot“ von „Testbäcker“) lagen noch im Speicher des eingebauten Browsers – mit den eigenen Prüf-Produkten weggeräumt (kein Profil mehr vorhanden).

## Gebaut in A411
- **Rot ruhiger** (Enrico 08:50 „viel zu rot … gerne einen dunkelroten Schatten nach innen oder einen allgemein dunkelroten Ton … bloß nicht so ein Alarmbutton“): `tile--red` dunkel `color-mix(--med 22 %, #140507)` + `inset 0 0 16px`, hell 14 % + Schatten, Rahmen 2 px.
- **App-Symbol Z** (Enrico 08:51–08:57 „Favicon und AppSymbol passt noch nicht … Es soll das Z sein, was wie bei E-Sources das E ist … Das Z gab es doch schon … Es soll auch hier hin … nur bei diesen Hintergründen soll E-Sources als gesamtes Logo aufgeführt sein“): Z aus dem Schriftzug „zen“ (Pfad aus `es-zen-logo.svg`) mit roter Fläche und Chromrand wie das E; `public/favicon.svg`, `favicon-32x32.png`, `app-icon.svg` (Vorlage), `icon-192/512.png`, `apple-touch-icon.png`. `Logo` zeigt im Kopf nur noch das Z. **E-Sources:** `brand-logo` im Kopf zeigt `favicon.svg` (das E), Imports der Logo-SVGs in `App.tsx` entfallen; `.esmark` behält das ganze Logo als Hintergrund.
- **Doc A409b W7** (nach Vorschlag A): `model/search.ts` (`findAll`, `grouped`, Gruppen Kacheln · Was mir guttut · Einträge und Notizen · Workbooks · Mittel · Mittel, die abhängig machen können), `ui/Search.tsx` (`SearchSheet`), Lupe `.find-open` und Alt/⌥+S in `App.tsx`, `goTo` öffnet die Stelle, `findQ` bleibt; `GoodSheet start`. Hilfe: Ort „Suchen“, `al-find`, `fd-list`, `fd-q`.
- **Doc A409b W8** (nach Vorschlag B): `MOOD_TAGS`, `MOOD_HALT`, `moodKey`, `moodHits` in `good.ts`; `MoodBox` in `ui/Good.tsx` über der Tagesliste (nur heute, letzter Befinden-Eintrag), Schalter `guttut` in `SWITCHES`, Hilfe `tag-mood` (auch im Rundgang).
- Tests `es-zen/src/model/a411.test.ts` (10). Handbuch Kap. 15 und Änderungsliste, LIESMICH, Lastenheft F-282. **Ganzer Lauf 2952 grün**, beide Typprüfungen sauber, Probebau gelungen, `live_project.py A411 2026-12-20`.

## Für Enrico
ES-zen und E-Sources neu laden. Oben die **Lupe** sucht in allem. Nach „angespannt“ & Co. steht ein ruhiger Kasten mit deinen eigenen Einträgen aus „Was mir guttut“. Im Kopf jetzt nur das Z bzw. E; das Symbol auf dem Home-Bildschirm aktualisiert iOS erst, wenn du ES-zen dort einmal entfernst und neu hinzufügst.

## Prüfliste A411 für Enrico (wenn er Zeit hat)
1. Schlafmittel-Kachel: dunkelrot mit Schatten nach innen – ruhig genug, aber noch erkennbar?
2. Lupe › „Unruhe“: Treffer sinnvoll geordnet, Schlafmittel ganz unten?
3. „angespannt“ eintragen: Kasten zeigt, was du unter „Was mir guttut“ dazu notiert hast?
4. Z im Kopf, im Tab, im Portfolio und auf dem Home-Bildschirm (nach neu Hinzufügen).

## Offen
- Eigene Produkte geräteweit statt je Profil (Frage, s. o.), E12 Kurzbefehl am iPhone, Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A411, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.

## Lehren
- **240:** Zieht eine Auswahl an einen neuen Ort um, ziehen ihre Hinweise mit – sonst fehlt still eine Schutzangabe (Codein → Opioide stand nur noch am alten Ort).
- **241:** Vitest liefert `.css?raw` leer – Farben und Flächen nicht per Test am CSS prüfen, sondern im Browser ansehen.
- **242:** Ein App-Symbol wird aus dem vorhandenen Zeichen der Marke gebaut (das z aus „zen“), nicht neu erfunden – erst im Bestand suchen.
- **243:** Wer ein Prüfprofil löscht, prüft danach den Speicher: Geräteweite Daten (eigene Produkte) bleiben sonst als Reste für die nächste Prüfung liegen.
