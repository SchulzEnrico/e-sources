# A420 – Übergabe E-Sources (ES-zen: A419 online geprüft, Richtgewichte, „Rezept übernehmen“, Wirkstoffe bei Medikamenten)

Stand: 20.12.2026, Nachmittag · Chat A420 · Nächster Chat: **A421 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A421 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A420: Richtgewichte, Rezept übernehmen, Wirkstoffe, Suche ohne Leerzeichen) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3041 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A420 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` in A420 neu angelegt).

## Auftrag A421
1. **A420 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A421“, danach löschen, dunkel, breit und 390 px, Tastatur) – nichts davon war vor dem Deploy am Bildschirm zu sehen:
   - Menü › „Nährwerte berechnen“: „Zutat suchen“ steht über die volle Breite (vorher 120-px-Spalte), „Weizenmehl“ findet „Weizen Mehl, Type 405“.
   - Richtgewichte: „Hühnerei Eigelb, roh“ → Einheiten Stück/g, Rad „2 Stück · etwa 34 g“, Satz mit Quelle (USDA, FDC 172184), Feld „Selbst gewogen: 1 Eigelb wiegt … g“ → Rad ohne „etwa“; Tabelle mit „≈“ und Hinweis, ohne „≈“ nach Wiegen; Bild „Nährwerttabelle teilen“ mit „≈“. Olivenöl EL/TL, Salz TL/Prise. Gewogenes Gewicht beim nächsten Hinzufügen derselben Zutat wieder da (nach „Als Gericht speichern“ oder Eintragen).
   - „Rezept übernehmen“: Text einfügen (Pfannkuchen-Beispiel aus dem Platzhalter), Vorschau „Bitte prüfen“ (Name, Portionen, je Zeile Menge/Einheit/Zutat, „Nicht übernehmen“, nicht Übernommenes darunter, Zubereitung), „Übernehmen“ → Meldung „… Zutaten übernommen ✓“ am Ort, „Als Gericht speichern“ hat Name und Zubereitung. Foto eines Rezepts (z. B. Bildschirmfoto) einmal versuchen. 390 px: Menge/Einheit nebeneinander, Auswahl nicht abgeschnitten.
   - Gericht mit Zubereitung antippen → unter „Das ist drin“ steht „Zubereitung“ zum Aufklappen; „Änderungen übernehmen“ dort lässt die Zubereitung stehen.
   - Medikamente: „Etwas genommen“ (ohne Kachel, mit eigener Kachel, mit Plan-Mittel) und Plan › „Mehr zum Mittel“: **Wirkstoffe** – Feld Wirkstoff (volle Zeile), darunter Stärke (nur Zahl, sonst Hinweis) und Einheit (mg, µg, g, ml, %, I.E., mg/ml, mg/g, µg/Hub, mmol), ✕, „Weiterer Wirkstoff“, Fokus nach Hinzufügen/Entfernen; „Änderungen übernehmen“ wird rot bei geänderten Wirkstoffen und speichert sie; Foto-Lesung füllt den ersten Wirkstoff („bitte prüfen“).
   - „Was für ein Mittel?“: alle Arten gleich hoch (53 px).
   Fehler gleich beheben.
2. Rückmeldungen von Enrico bearbeiten. Doc A409b W1–W8, A412 V1–V8, A415 R1–R3 bleiben nach Vorschlag – Widerspruch je Nummer anpassen.
3. Danach denkbar (nur nach Rücksprache oder wenn Platz bleibt): Richtgewichte auch beim normalen Eintragen von BLS-Kacheln (heute nur im Rechner, in „Dazu“ und Zutaten); Wirkstoffe auch in „Eigene Kachel anlegen“ und im Stift (heute über das Fenster der Kachel); weitere Richtgewichte nur mit Quelle.
4. Am Ende: Übergabe A421, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A420
- **Online-Lauf zu `49c8302` (A419)**: build und deploy „success“, nur Node-20-Hinweise. „2 Aus ES-zen“ leer, Briefkasten `offen` leer (am Anfang und am Ende).
- **A419 online** (Prüfprofil „Prüfung A420“, danach gelöscht, dunkel, 390 px, Tastatur): BLS lädt beim ersten Suchen („werden geladen …“), „Eigelb“ → Gruppe „Aus dem BLS 4.0 (Max Rubner-Institut)“ mit Quelle ✓; 18,5 g per Tippen ✓; Mehl 250 g, 4 Portionen per Pfeiltasten, Fertiggewicht 230,5 → Tabelle je 100 g/Portion/gesamt, kJ/kcal untereinander, 390 px: Spalten 118/70/70/70 px, nichts abgeschnitten ✓; Entwurf nach Schließen noch da ✓; „Als Gericht speichern“ mit Zubereitung ✓; Kachel, Eintrag 233 kcal ✓; **neu laden → Summen sofort richtig** (Eiweiß 7 von 68 g) ✓; „Aus der Liste wählen“ mit BLS-Treffer und Quellsatz ✓; BLS-Kachel „Alle Nährwerte dieser Menge“ nennt BLS mit Lizenz CC BY 4.0 ✓; Magen und Darm / Herz und Kreislauf: unter „Was für ein Mittel?“ (je 174 px breit), Hinweis mit Pantoprazol, Kacheln Pantoprazol 20 mg (#856b2c) und Ramipril 5 mg (#2c5085), „Farbe = Art:“ ✓.
- **Befunde und behoben:** (1) Suchfeld und Treffer im Rechner standen in einer 120-px-Spalte des Chip-Rasters → alles außer Chips volle Zeile. (2) „Weizenmehl“ fand nichts (BLS schreibt „Weizen Mehl, Type 405“) → `searchPool` vergleicht auch ohne Leerzeichen/Kommas. (3) „Änderungen übernehmen“ unter „Das ist drin“ speicherte das Gericht ohne Zubereitung → `steps`/`shared` gehen mit; Zubereitung jetzt beim Eintragen lesbar. (4) Arten 44 und 53 px hoch gemischt → alle 53 px.

## Gebaut in A420
- **Nachtrag A419**: Arten „Magen und Darm“ und „Herz und Kreislauf“ in LIESMICH, Lastenheft F-282 und Handbuch Kap. 15 (Enrico 15:58).
- **Richtgewichte** (Enrico 15:39 nach Vorschlag): `model/richt.ts` – nur USDA FoodData Central SR Legacy (gemeinfrei), je Wert FDC-Nummer und Portion, am 20.12. nachgesehen: Eigelb 17 g (172184), Eiklar 33 g (172183), Ei 50 g (171287), Zucker TL 4,2 g (169655), Olivenöl EL 13,5 g / TL 4,5 g (171413), Butter EL 14,2 g (173410), Salz TL 6 g / Prise 0,4 g (173468, „dash“). Mehl bewusst ohne EL (Quelle nennt nur 1 Tasse 125 g). Einheiten `el`, `tl`, `pr` in `units.ts`. `Add.per` (selbst gewogen) geht vor, `lastPer` merkt es; `calcParts`/`nutriTable` → `approx` → „≈“ in Tabelle und Bild. UI in `AddsEdit` (`Weighed`).
- **Rezept übernehmen** (Enrico 15:42 nach Vorschlag): `model/recipe.ts` (`readRecipe`, `readLine`, `readAmount` – nur Zeilen mit Menge vorn, Spannen nie gemittelt, Portionen nur aus festen Mustern, Zubereitung nach „Zubereitung:“), `ui/RecipeTake.tsx` (Foto/Bild über `ui/ocr.ts`, Text; Vorschau „Bitte prüfen“ mit Vorschlag je Zeile eigene › Liste › BLS), Knopf oben im Rechner; Name und Zubereitung gehen über `Calc` in „Als Gericht speichern“.
- **Wirkstoffe** (Enrico 16:08 und 16:17): `Wirk` (Name, Stärke als Zahl, Einheit aus `WIRK_UNITS`), `wirks` an Plan-Mittel (`MedInfo`), eigener Kachel (`OnceTile`) und Eintrag ohne Kachel (`Once`); `cleanWirks`, `wirksOf` (liest altes `wirk`), `withWirks` (führt `wirk`-Text mit), `editOnceTile`/`editPlanMed` als Korrektur. UI `ui/MedWirk.tsx` (`WirkList`) in „Etwas genommen“ und im Plan-Formular (ersetzt das eine Feld „Wirkstoff“).
- Hilfe: Ort „Rezept übernehmen“, Themen nc-take, nc-richt, rt-src, rt-check, me-wirk. Datenschutz: USDA-Richtgewichte, Rezeptfoto nur auf dem Gerät. Handbuch Kap. 15 und Änderungsverzeichnis, LIESMICH, Lastenheft F-282, `live_project.py A420 2026-12-20`.
- Test `src/a420.test.ts` (10). **Ganzer Lauf 3041 grün** (1428 + 847 + 766), E-Sources `src/workspace` 2250 grün, Typprüfung sauber, Probebau gelungen.

## Für Enrico
ES-zen neu laden. **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“ (Kurzbefehl „ES-zen-Werte“) und das Training prüfst du selbst am iPhone.

## Prüfliste A420 für Enrico (wenn er Zeit hat)
1. „Nährwerte berechnen“ › „Rezept übernehmen“: ein Rezept als Text einfügen oder fotografieren – stimmen die Vorschläge, ist „Bitte prüfen“ verständlich?
2. Zutat „Hühnerei Eigelb, roh“ auf „Stück“ stellen: „etwa 17 g“ und Quelle sichtbar, „≈“ in der Tabelle; dann selbst gewogen eintragen.
3. Ein Medikament öffnen: mehrere Wirkstoffe mit Stärke und Einheit (auch %) eintragen, „Änderungen übernehmen“, wieder öffnen – noch da?

## Offen
- Richtgewichte beim normalen Eintragen von BLS-Kacheln, Wirkstoffe beim Anlegen eigener Kacheln (siehe Auftrag 3).
- Eigene Produkte geräteweit (Frage), E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A420, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **271:** Ein Chip-Raster (`.chips.adds-edit`) legt jedes Kind in eine Spalte – auch Suchfelder und Trefferlisten. Bei neuen Rastern immer festlegen, was die volle Zeile nimmt (`> :not(.chip, .btn) { grid-column: 1 / -1 }`), und mit einer offenen Suche ansehen.
- **272:** Datenbanken schreiben Namen anders als Menschen („Weizen Mehl, Type 405“). Suchen über fremde Daten immer auch ohne Leerzeichen vergleichen; Testsuche mit zusammengeschriebenem Wort.
- **273:** Wer ein Objekt neu baut (`dishFood`), nimmt alle Felder mit, die es tragen kann (`steps`, `shared`) – sonst löscht „Änderungen übernehmen“ still, was woanders eingegeben wurde. Nach jedem neuen Feld alle Aufrufer suchen.
- **274:** `$HOME/lx` überlebt nicht jeden Chat – vor dem ersten Testlauf `ls $HOME/lx/node_modules`, sonst nach „Werkzeuge“ neu anlegen.
