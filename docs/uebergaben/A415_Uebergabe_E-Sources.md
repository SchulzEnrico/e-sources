# A415 – Übergabe E-Sources (ES-zen: A414 online geprüft; Doc A415 R1–R3 gebaut; Hersteller bei Plan-Mitteln)

Stand: 20.12.2026, Mittag · Chat A415 · Nächster Chat: **A416 E-Sources** · ein Commit (nach Enricos „cpo“)

## Startanweisung für den neuen Chat
> Das ist Chat **A416 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A415: `sessionOrder`, `readNameList`, `pageLatched`, Hersteller bei Plan-Mitteln, `.today__take`) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3003 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A415 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` in A415 neu angelegt).

## Auftrag A416
1. **A415 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A416“, danach löschen, Darstellung „Dunkel“), auch 390 px und Tastatur:
   - Training heute: „Wert speichern“ in **einer** Zeile, Haken davor.
   - Plan mit „Kraft“ (3) und „Rumpf“ (Plank). Training: Klimmzug per Griff nach oben, Werte speichern, „Fertig“. Tag oben in der Tabelle antippen → Training in **seiner** Reihenfolge, Satz „Reihenfolge dieses Trainings. Die Tabelle zeigt die des Plans.“; Tabelle bleibt beim Plan.
   - „Plan übernehmen“ › Text: `Mein Trainingsplan` / `Kraft:` / `- Kniebeuge` / `- Liegestütz` / `Rumpf:` / `- Plank` → Vorschau mit Haken „Erste Zeile ist der Name des Plans“ (an), 3 Übungen, „Gruppe: …“, Plank „Sekunden“; Haken aus → 4 Übungen, Name „Neuer Plan“/„Startplan“.
   - Medikamente: Mittel aus dem Plan antippen → Feld „Hersteller“, vorausgefüllt; ändern → „Änderungen übernehmen“ rot → „Im Plan übernommen ✓“, kein neuer Stand.
   - Mausrad (R3) lässt sich im eingebauten Browser nur bedingt prüfen (`tab.scroll` über einem Rad nach Scrollen daneben) – sonst in die Prüfliste.
2. Rückmeldungen von Enrico (Kurzbefehl „ES-zen-Werte“, Training am iPhone, Prüflisten) bearbeiten, wenn sie kommen.
3. Doc A409b W1–W8, Doc A412 V1–V8 und Doc A415 R1–R3 sind nach Vorschlag gebaut – widerspricht Enrico bei einer Nummer, anpassen.
4. Am Ende: Übergabe A416, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A415
- **Online-Lauf zu `570269c` (A414) grün:** build mit „Run npm test“ und deploy „success“, Anmerkung nur der Node-20-Hinweis. „2 Aus ES-zen“ und Briefkasten (`offen: []`) leer.
- **A414 online (Prüfprofil „Prüfung A415“, danach gelöscht – kein Profil übrig, `dark`):** Plan „Kraft“ (Kniebeuge, Liegestütz, Klimmzug) + „Rumpf“ (Plank). In „Plan ändern“ Plank-Griff Pfeil hoch → in „Kraft“, Pfeil runter → „Rumpf“ wieder da, Fokus bleibt am Griff, „Änderungen übernehmen“ bleibt aus ✓. Griff = vier Pfeile (`dragMove`) ✓. Hinweis-Symbol `inline-block` in der Zeile ✓. Im Training dasselbe hin und zurück ✓. Wert per Tastatur (Rad Pfeil runter ×10, Tab, Tab, Enter) → zu („10 | Ändern“), Fokus auf nächste Übung ✓. 390 px ohne Überstand ✓. Tabelle mit „Kraft“ und „Rumpf“ ✓.
- **Gefunden:** „Wert speichern“ brach in der 160-px-Spalte des Räder-Rasters in zwei Zeilen um (Haken daneben, aber „Wert / speichern“) → behoben (unten).

## Gebaut in A415
- **„Wert speichern“ in einer Zeile:** `.today__take { grid-column: 1 / -1; white-space: nowrap }` (online per eingeschobenem Stil geprüft: 52 px hoch, eine Zeile).
- **Hersteller bei Plan-Mitteln** (Enrico 13:07 „bei manchen Medikamenten keinen Hersteller angeben“, Bildschirmfoto Zinkorot): Im Fenster „Etwas genommen“ stand das Feld nur bei eigenen Kacheln. Jetzt auch bei Plan-Mitteln (`herst0` aus `medOf`), „Änderungen übernehmen“ erkennt es, `editPlanMed(…, { herst })` speichert es als Korrektur (kein neuer Stand, `from` bleibt).
- **Doc A415** (https://claude.ai/artifact/8ieKv7UgPV2AsFnzxSpAW3, PDF `docs/Arbeitspakete/A415_ES-zen_Training_Reihenfolge_Namensliste_Mausrad.pdf`, Enrico 13:07 alle „io“ = wie vorgeschlagen):
  - **R1** `T.sessionOrder(plan, s)` – ein wieder geöffnetes Training zeigt seine eigene Reihenfolge (aus `s.done`, Gruppe von damals), Tabelle bleibt beim Plan; Hinweis am `ApplyChanges` „Reihenfolge dieses Trainings. Die Tabelle zeigt die des Plans. …“.
  - **R2** `readNameList` (`model/planRead.ts`) – reine Namensliste, Aufzählungszeichen weg, „Kraft:“ = Gruppe, Doppelte einmal, `LIST_SEC` → „Sekunden“, „Dehn…“ → erledigt/Dehnen. Vorschau: Haken „Erste Zeile ist der Name des Plans“ (`head`, ab Werk an bei Plan/Training/Workout/Routine im Text), Zeile „Gruppe: …“ unter dem Namen. Hilfe „Plan übernehmen“ und Hinweis im Fenster ergänzt.
  - **R3** `pageLatched`/`PAGE_LATCH` 350 ms in `ui/Wheel.tsx` – Scrollen, das außerhalb eines Rads begann, geht über `scrollerOf` an die Seite weiter; alle Räder (Werte und Umschalten) gleich.
- Tests `a415.test.ts` (12). **Ganzer Lauf 3003 grün** (1407 + 840 + 756), Typprüfung sauber, Probebau gelungen. Handbuch Kap. 15 und Änderungsliste, LIESMICH, Lastenheft F-282, Hilfe, `live_project.py A415 2026-12-20`.

## Für Enrico
ES-zen neu laden. **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“ bzw. „ES-zen installieren“) – danach zeigt „In App öffnen“ das Z.

## Prüfliste A415 für Enrico (wenn er Zeit hat)
1. „Wert speichern“ in einer Zeile (Mac und iPhone)?
2. Training mit geänderter Reihenfolge speichern, Tag oben in der Tabelle antippen → Reihenfolge des Tages?
3. „Plan übernehmen“ mit einer Liste aus deinen Notizen → passt die Vorschau?
4. Am Mac die Seite „Training heute“ mit Mausrad/Trackpad scrollen → Räder bleiben stehen? Neues Scrollen über einem Rad dreht es?
5. Zinkorot: Hersteller eintragen und übernehmen?

## Offen
- Eigene Produkte geräteweit (Frage), E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A415, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.
- Hersteller bei einmaligen Einträgen ohne Kachel und ohne Plan gibt es weiterhin nicht (`Once` hat kein `herst`) – erst eine Kachel anlegen. Falls Enrico es auch dort will: Feld in `Once` ergänzen.

## Lehren
- **259:** Ein Knopf im Räder-Raster (`grid-template-columns: repeat(auto-fill, minmax(120px, 160px))`) bekommt nur eine Radspalte – Knöpfe mit Text brauchen eine eigene Rasterzeile (`grid-column: 1 / -1`), sonst bricht der Text um.
- **260:** Ein Feld, das nur bei eigenen Kacheln steht (`forTile`), fehlt bei Plan-Mitteln im selben Fenster – bei jedem neuen Feld in `OnceSheet` alle drei Fälle prüfen: eigene Kachel, Plan-Mittel, einmalig.
- **261:** Ein Wort-Muster mit `\b` findet „plan“ nicht in „Trainingsplan“ – für Teilwörter ohne `\b` prüfen.
