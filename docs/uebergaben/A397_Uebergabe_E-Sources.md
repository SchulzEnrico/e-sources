# A397 – Übergabe E-Sources (ES-zen: Stufe 4 selbst geprüft, Pause und Wochenziele nachgebessert)

Stand: 19.12.2026, abends · Chat A397 · Nächster Chat: **A398 E-Sources** · ein Commit (A397, nach Enricos „cpo“)

## Startanweisung für den neuen Chat
> Das ist Chat **A398 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (letzte Regel „Pause im Ring“ A397) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (2799 ES-zen-Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen des Schritts „ES-zen (eigene App)“ (Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A397 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395).

## Auftrag A398 (ohne Enrico machbar)
1. **Nachbesserung A397 online prüfen** (eingebauter Browser, Prüfprofil anlegen und löschen): Tagesziele nur „Je Woche“ → Kasten oben „Deine Ziele gelten je Woche“ mit „Ziele ändern“; „Pause ab heute“ → Kasten „Pause seit … (krank)“, Ring Bewegung je Woche mit gestrigem Eintrag, Pause ab gestern ist nicht möglich – daher Pause mit „Bis“ morgen prüfen und „Weiter“; Woche › „So oft geschafft“ zeigt den Pausentag als „Pause“ (gestrichelt). Karte „Aktivitäten“ mit Training mit Dauer: „Dazu … Min. Training, siehe „Training“.“
2. Danach kleine Punkte aus F-282 (Vorschlag: Rundgang „Tagesziele“ um die neuen Abschnitte ergänzen, falls er sie noch nicht zeigt; Bewegung-Hinweis im Fenster „Tagesziele“ „Zählt alles, was in Minuten eingetragen ist“ um „und Trainings mit Dauer“ ergänzen).
3. Zurückgestellt: Foto-Lesung von Enricos Trainingsblatt (Lehre 193), Kurzbefehl mit Workouts (E12, mit Enrico am iPhone).
4. Am Ende: Übergabe A398, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A397
- **Lauf 480 (A396, d4b71b4) grün**, „deploy“ erfolgreich, einzige Anmerkung die bekannte Node-20-Warnung. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **Stufe 4 im eingebauten Browser** (online, Prüfprofil „Prüfung Claude“ angelegt und am Ende über „Profil und Grunddaten › Dieses Profil löschen … › Endgültig löschen“ gelöscht; Startseite danach leer): Radfahren 30 Min. „stark“ → Ring „60 von 150 Min. in 7 Tagen, davon 30 Min. kräftig, zählen doppelt, Quelle WHO 2020“; Rad „Je Tag · Je Woche“ (Woche 150 Min., eigenes Ziel zählt echte Minuten 20 %); Kräftigen, Strecke (10 km), Schlaf (7 Std.) ein; Serien-Knöpfe mit `aria-pressed`; Pause „krank“ ab heute und „Weiter“; Training ohne Dauer → „Training ohne Dauer zählt nicht mit“, Kräftigen 1 von 2; mit 20 Min. → 50 von 150; Gehen 3 km → Strecke 3 von 10; Serie Bewegung je Tag mit gestrigem Eintrag → „2 Tage in Folge“; Hilfe „Erklären durch Antippen“ auf „Pause“. 390 px: Ringe Bewegung, Kräftigen, Strecke, Ruhe stehen untereinander, kein Überstand, auch im Fenster „Tagesziele“.

## Behoben in A397
- **Kasten „Tagesziele“ oben** (`ui/Aims.tsx`): Mit Zielen nur je Woche (Bewegung/Ruhe je Woche, Kräftigen, Strecke, Schlaf) stand dort weiter „Was möchtest du heute schaffen? – Tagesziele wählen“ → jetzt „Deine Ziele gelten je Woche.“ mit „Ziele ändern“; eine laufende Pause steht als `MV.pauseText` („Pause seit 19.12. (krank). Diese Tage zählen nicht und brechen keine Serie.“), auch statt des Jubelsatzes.
- **Pausentage zählen nicht (B9)** – vorher wirkte die Pause nur auf Serien: `ringOf` (`model/soll.ts`) macht ein eigenes oder Standard-Wochenziel für die übrigen Tage anteilig kleiner (`MV.pausedIn`, Kräftigen aufgerundet, Strecke auf 0,1 km; ärztliche Werte und Höchstwerte nie), Zeile „1 Pausentag zählt nicht mit“; Tagesziel am Pausentag „Pause, zählt nicht“ ohne Wort. „So oft geschafft“ (`AimDays`) zeigt Pausentage gestrichelt mit „Pause“ und zählt sie nicht mit („2 von 6 Tagen · 1 Tag Pause“).
- **Karte „Aktivitäten“** (`model/stats.ts`): Der Ring zählt Trainingsminuten (B3), die Säulen „Minuten am Tag“ nur Einträge – jetzt Satz „Dazu 20 Min. Training, siehe „Training“.“ (auch im Bericht passend).
- Hilfe `zi-pause`, Handbuch Kap. 15 (Pause, Wochenziele, Training), LIESMICH (Regel „Pause im Ring“), Lastenheft F-282.
- `a397.test.ts` (7). **Ganzer Lauf: 2799 grün** (1328 + 794 + 677), `tsc -p es-zen` sauber, Probebau gelungen; E-Sources `src/workspace` mit Live-Projekt A397: 2249 grün.

## Prüfliste A397 für Enrico (wenn er Zeit hat)
1. Tagesziele: Bewegung auf „Je Woche“ stellen – oben steht „Deine Ziele gelten je Woche“, nicht mehr „Was möchtest du heute schaffen?“.
2. Pause „krank“ mit „Bis“ übermorgen – oben „Pause seit …“, Ring Bewegung je Woche mit kleinerem Ziel und „… Pausentag zählt nicht mit“; Woche › „So oft geschafft“ zeigt „Pause“. „Weiter“ beendet sie.
3. Training mit Dauer – Karte „Aktivitäten“ nennt „Dazu … Min. Training“.

## Offen
- A397-Nachbesserung online prüfen (A398), E12 Kurzbefehl am iPhone, Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A397, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.

## Lehren
- **197:** Eine Pause „ab heute“ lässt sich im Browser nur für heute und künftige Tage prüfen – für Wochenringe mit Pausentag in der Vergangenheit hilft „Bis“ (oder der Test `a397.test.ts`).
- **198:** Beim Umschalten „Je Woche“ verschwindet das Tagesziel aus `p.aims` – jede Stelle, die „hat Ziele?“ über `steps`/`wantOf` fragt, muss `p.move` mitdenken.
