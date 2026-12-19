# A402 – Übergabe E-Sources (ES-zen: A401 online geprüft, eigene Medikamenten-Kachel, „So oft genommen“ abschaltbar)

Stand: 19.12.2026, abends · Chat A402 · Nächster Chat: **A403 E-Sources** · ein Commit (A402, nach Enricos „cpo“)

## Startanweisung für den neuen Chat
> Das ist Chat **A403 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (letzte Regeln A402: eigene Kachel bei Medikamenten, „So oft genommen“) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (2843 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A402 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` ggf. neu anlegen).

## Auftrag A403 (ohne Enrico machbar)
1. **A402 online selbst prüfen** (eingebauter Browser, Prüfprofil „Prüfung A403“, danach über „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“; auch 390 px). Achtung: Nach dem Anlegen erst „Jetzt laden“ (neue Fassung), sonst prüft man den alten Stand.
   - Medikamente (Einwilligung geben) › **„Eigene Kachel anlegen“**: Art, Name, Stärke → Kachel oben; „Schon eingetragen“ zeigt Eingetragenes ohne Kachel; Papierkorb unter „Deine Kacheln“ mit „Rückgängig“ (2 s); doppelt anlegen geht nicht.
   - Seite Medikamente: **keine** Karte „So oft genommen“ mehr. Überblick (Woche): Karte da, „Ausblenden“ blendet sie aus; unten „Hinweise einstellen“ › „So oft genommen (Medikamente)“ wieder an. Warnung beim Mischen bleibt.
   - „Diesen Tag als PDF“: Satz nennt jetzt „Medikamente, Notizen, …“.
   - Nicht online geprüft in A402: „Training gestern“/„zuletzt gestern“ klein (durch Tests in A401 abgedeckt) – kurz mitprüfen.
   Fehler gleich beheben.
2. Zurückgestellt: Foto-Lesung von Enricos Trainingsblatt (Lehre 193), Kurzbefehl mit Workouts (E12, mit Enrico am iPhone).
3. Am Ende: Übergabe A403, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A402
- **Lauf 485 (A401, c3033d9) grün**, build und deploy erfolgreich, nur die bekannte Node-20-Warnung. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A401 online** (Prüfprofil „Prüfung A402“, danach gelöscht): Rad – Medikamente direkt nach Trinken ✓; Einwilligung nennt „Etwas genommen“ und „Einordnung“ ✓; Gewohnheiten zeigen keine Medikamenten-Kacheln ✓; zwei Einträge + eigene Kachel in den Speicher geschrieben (Lehre 201) → „Deine 2 Einträge und deine Kachel … übernehmen?“ mit Vorschau ✓, „Nicht jetzt“ → leiser Knopf ✓, „Übernehmen“ → `meds.once` und `meds.tiles`, unter Gewohnheiten nichts mehr ✓; „Etwas genommen“ › „Zuletzt genommen“ füllt Name und Stärke ✓, „So oft genommen“ 2 von 7 ✓; Bier am selben Tag → Warnung beim Mischen im Fenster und in der Tagesliste ✓; Überblick Woche Mauerwerk ohne Lücke ✓, Gewohnheiten-Karte ohne Medikamente ✓; Tag mit 10 Einträgen: „10 Einträge: Essen 3 · …“, letzte sechs, „Ganzen Tagesablauf zeigen (10)“ scrollbar, Antippen öffnet den Eintrag ✓; 390 px ohne Überstand ✓.
- **Befunde:** Berichtsauswahl nannte Medikamente nicht bei „ab Werk nicht dabei“ – behoben.

## Befunde Enrico (19.12. 19:15/19:16) und gebaut in A402
- **„So oft genommen … muss da weg. Das stört total und ist nicht wegschaltbar“:** `MedRates` nicht mehr auf der Seite Medikamente, nur im Überblick; Schalter `medrates` in `SWITCHES` (`tips.ts`), Knopf „Ausblenden“ auf der Karte, Hinweis wo wieder an. Hilfe `me-rate` nur `p:over` (im Rundgang Überblick nach `ov-card`).
- **„Ich kann da gar keine Medikamente anlegen“ / „Zopiclon nicht übernommen“:** Im neuen Bereich fehlte der Weg, eigene Kacheln anzulegen. Neu `addOnceTile`, `untiledOnce` (`meds.ts`), `MedOwnTile` (`ui/MedOnce.tsx`): Art, Name, Stärke, „Schon eingetragen“, „Deine Kacheln“ mit Papierkorb und Rückgängig. Vermutliche Ursache für Zopiclon: Enrico hat es über die vorgegebene Kachel „Schlaf- und Beruhigungsmittel“ eingetragen – es gab keine eigene Kachel zum Mitnehmen; die Einträge sind umgezogen (seine Karte zählte 3 von 7 Tagen). Enrico legt die Kachel selbst an.
- Doc A399 nachgezogen (MB1 nach „Trinken“, MB4 Schmerzmittel/Nasenspray und „So oft genommen“ nur im Überblick, Abschnitt „Gebaut in A400, A401 und A402“), PDF neu in `docs/Arbeitspakete/`.
- `a402.test.ts` (5). **Ganzer Lauf: 2843 grün** (1350 + 808 + 685), `tsc -p es-zen` sauber, Probebau gelungen. Handbuch Kap. 15, LIESMICH, Lastenheft F-282, `live_project.py A402`.

## Prüfliste A402 für Enrico (wenn er Zeit hat)
1. Medikamente › „Eigene Kachel anlegen“: Zopiclon unter „Schon eingetragen“ antippen › „Anlegen“ – Kachel steht oben.
2. Seite Medikamente ohne „So oft genommen“. Überblick: „Ausblenden“ – weg.

## Offen
- A402 online prüfen (A403), E12 Kurzbefehl am iPhone, Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A402, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.
- Kleinigkeit: „Profil löschen“ nennt „Einträge an N Tagen“ nur aus `entries` (Medikamente, Gewohnheiten zählen nicht mit) – bei Gelegenheit.

## Lehren
- **206:** Zieht ein Bereich um, nicht nur die Daten umziehen, sondern **jeden Weg** mitnehmen: Anlegen, Ändern, Entfernen (A401 vergaß „Eigene Kachel anlegen“). Vor dem Einschalten je Bereich prüfen: Kann man hier alles anlegen, was man hier sieht?
- **207:** Karten mit Einordnung brauchen immer einen eigenen Schalter (nur die Warnung beim Mischen nicht) – sonst „nicht wegschaltbar“.
- **208:** Beim Prüfprofil zuerst „Jetzt laden“ – der Service Worker liefert sonst die alte Fassung.
