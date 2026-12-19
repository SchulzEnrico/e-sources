# A395 – Übergabe E-Sources (ES-zen: gleiche Minute, Stufe 3, Training direkt, neuer Kopf mit zwei Rädern)

Stand: 19.12.2026, 17:00 · Chat A395 · Nächster Chat: **A396 E-Sources** · Commits in A395: a92b529, 36758dc, c761efd, f1ecbbe, 8fb02a9, e9167a8, b27c72a (+ Übergabe-Commit)

## Startanweisung für den neuen Chat
> Das ist Chat **A396 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten** (Regel „so automatisiert wie möglich“), nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Zeilen `vitalLink.ts` A395, `energy.ts` A395; Regeln am Ende) und Lastenheft F-282. Online-Lauf zum letzten Commit prüfen (**2775 Tests**) **und** die Anmerkungen des Schritts „ES-zen (eigene App)“ (Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten nachsehen – Meldungen zuerst. Prüflisten A379–A395 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ unten.

## Auftrag A396 (in dieser Reihenfolge, ohne Enrico machbar)
1. **Selbst prüfen im eingebauten Browser** (online, Prüfprofil „Prüfung Claude“ anlegen und danach löschen – so in A395 gemacht): neuer Kopf (Zeitraum-Rad links, Seiten-Rad rechts, „Training“ öffnet die Pläne und das Rad springt zurück), Menü oben mit Synchronisieren/Werte aus Health, Kachel „Strichcode“ unter Essen/Trinken, „Tage ohne Alkohol“ nicht auf „Eintragen“; Energieziel › Ausrichtung (abnehmen sanft −250, Zielgewicht, Ziellinie in der Gewichtskurve); Trainingsplan per Text übernehmen, „Training heute“ (Rad blass auf dem letzten Wert), Tabelle (Tage oben stehend, Kurve klein unter der Übung), Überblick › Karte „Training“ ohne Training im Zeitraum; jeweils auch in 390 px Breite (`page.setViewportSize`). Fehler gleich beheben.
2. **Stufe 4 – Ziele für Bewegung und Balance (Doc A352 Z7, Serien Z5 ab Werk aus). Entschieden: Enrico 19.12. 16:58 „Das bauen wir nach deinen Vorschlägen. Da gibt es genug andere Apps, wo du dir das abgucken kannst, was gut ist.“** Vorgehen: erst prüfen, was schon da ist (Tagesziele `aims.ts` für Bewegung/Ruhe, Ringe `soll.ts` mit WHO 150 Min./Woche und Schlaf AASM/SRS, Training), dann ein Claude Doc „A396 – ES-zen: Stufe 4 – Ziele für Bewegung und Balance“ mit Optionen, Vorschlägen (gute Muster aus bekannten Apps, aber nach den Schutzregeln: kein Rot, kein „noch … übrig“ bei Grenzen, kein Vorwurf an vergangenen Tagen, Serien ab Werk aus und ohne „Serie gerissen“, Befinden nie mit Punkten) und Spalte „Antwort Enrico“ – dort überall „wie vorgeschlagen (19.12. 16:58)“ eintragen –, PDF nach `docs/Arbeitspakete/`, Lastenheft F-282, dann bauen. Werte nur mit Quelle (am Bautag nachsehen).
3. **Zurückgestellt (Enrico 16:57 „Das Training ist ja erstmal drin“):** Foto-Lesung von Enricos Blatt (`Heilen und Wachsen/ES-zen Austausch/1 Für ES-zen/2026-12-05_Trainingsplan_Foto.jpg`) verlor Übungen und legte Werte auf den 18.12. Nur angehen, wenn 1 und 2 fertig sind.
4. Am Ende: Übergabe A396, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Gebaut in A395
- **Gleiche Minute** (Enrico 13:51): `secIn`, `sameMinute`, `minuteTaken` in `vitalLink.ts` – je Art, `when`, Tag und Minute die letzte Messung vorgewählt, die übrigen „gleiche Minute“, kein Schnitt; Blutdruck-Hälften nach gleicher Sekunde. Hinweis Zwischenablage nennt den Browser statt iOS.
- **Stufe 3** (Doc A395 https://claude.ai/artifact/L4woiPZvTHN2GZTzCZHeJS, PDF `docs/Arbeitspakete/A395_ES-zen_Stufe3_Gewichtsziel.pdf`, Enrico 15:10 „nach deinen Vorschlägen“): Rad „Ausrichtung“ in `ui/Energy.tsx` (`Align`), `energy.ts` (`AIMS`, `SHIFT`, `aimsFor`, `aimOf`, `shiftOf`, `targetKg`, `reachedOf`, `minKg`, `kgProblem`, `paceWarn`, `PROTEIN`, `ALIGN_SOURCES`), `goalOf` verschiebt den Bedarf, Eiweiß in `eiweissStd`, Ziellinie `mark` in `DayChart`, `alignFact` im Berichtskopf, Hilfe `en-aim/en-pace/en-kg`, Datenschutz.
- **Trainingsplan:** Enricos Blatt per abgeschriebenem Text übernommen (Startplan, 5./6.12.). Vorschau „Plan übernehmen“ deckend (`--tint` ist ein Farbtripel – `background: var(--tint)` war ungültig, überall durch `rgba(var(--tint), 0.06)` ersetzt), Tage je Spalte änderbar (`ttable__day`, `badDay`), „erledigt“ als Knopf „✓ Gemacht“ (`take__ok`). `TrainNow` oben unter „Bewegung“ (`currentPlan`), Kurve je Übung unter der Übung (`ttable__curve`, klein), Tabelle mit stehenden Tagen in Akzentfarbe (`ttable__wrap--tall`, `ttable--plan`), Rad unter „Training heute“ startet beim letzten Wert, blass (`is-pending`), zählt erst nach Drehen/„Wie letztes Mal“; leere unbenutzte Pläne verschwinden (`emptyPlans`).
- **Kopf neu** (Enrico 16:28–16:52): Seiten als `ModeDial` rechts (`PAGES` mit „Training“ → öffnet die Pläne, `trainTick` setzt das Rad zurück), Zeitraum-Rad links (`mains__row`); `mains__all` entfällt, `fbTools.ts` liest `.mains__pages` (`data-page`, `data-name`); `SyncBar`/`HealthBar` oben im `MenuSheet` (`go('health')`), `topbars` entfällt; Strichcode als Kachel `tile--code` (Essen/Trinken); `AimBoard small` ohne „Tage ohne Alkohol“; Karte „Training“ im Überblick auch ohne Training im Zeitraum (`recent`, nur Überblick, `!full`). Tests a380/a388 an die neuen Entscheidungen angepasst.
- Selbst geprüft (A394-Teile): Kurve E11 und Workout-Liste E12 im eingebauten Browser wie geplant; Seiten-Knöpfe in 390 px.

## Geprüft
- `a395.test.ts` (20), `a395stufe3.test.ts` (18). **Ganzer Lauf: 2775 grün** (1328 + 794 + 653), `tsc -p es-zen` sauber, Probebau gelungen. Online-Lauf zu b27c72a grün, Anmerkung nur Node-20-Hinweis.
- **Nicht geprüft am Bildschirm:** neuer Kopf mit zwei Rädern, Menü oben, Strichcode-Kachel, Stufe 3, Überblick-Karte Training (→ Auftrag 1).

## Werkzeuge (VM)
`$HOME/lx` ggf. neu: `cd $HOME/lx && echo '{}' > package.json && npm i --no-save @esbuild/linux-arm64@0.25.12 @rollup/rollup-linux-arm64-gnu@4.68.8 esbuild@0.25.12`; dann im Ordner `web`: `export NODE_PATH=$HOME/lx/node_modules ESBUILD_BINARY_PATH=$HOME/lx/node_modules/@esbuild/linux-arm64/bin/esbuild`; Tests in drei Abschnitten `npx vitest run --shard=1/3` (2/3, 3/3, je ≤ 175 s), `npx tsc -p es-zen --noEmit`, Probebau `npx vite build es-zen --outDir $HOME/zb --emptyOutDir`. Online-Lauf: `curl https://api.github.com/repos/schulzenrico/e-sources/commits/<sha>/check-runs` und `/check-runs/<id>/annotations`. Die Seite selbst nur im eingebauten Browser (github.io ist aus VM und Container gesperrt). Vor der Übergabe `python3 tools/live_project.py A<n> <Datum>`.

## Prüfliste A395 für Enrico (wenn er Zeit hat)
1. „Werte aus Health“ (jetzt im Menü) › Einfügen: viele Sekundenwerte einer Messung → nur einer ausgewählt, Rest „gleiche Minute“.
2. Energieziel › Ausrichtung: Abnehmen sanft/mittel, Zielgewicht; Überblick › Gewicht mit gestrichelter Linie.
3. Kopf: Zeitraum links, Seite rechts; „Training“ öffnet die Pläne. Menü oben: Synchronisieren, Werte aus Health. Essen: Kachel „Strichcode“.
4. Training heute: Räder blass auf dem letzten Wert; Tabelle: Tage stehen oben, Kurve klein unter der Übung; Überblick › Training mit „Zuletzt am 6.12.“.

## Offen
- **E12 im Kurzbefehl (braucht Enrico am iPhone):** Probe „Workout Probe“ (Kurzbefehle › + › Suchfeld „Workouts“ → welche Aktion?), exportieren; Claude entpackt (AEA → LZFSE → Plist), baut den Block mit 7-Tage-Filter ans Ende, signieren nur am Mac im Terminal (Lehre 190).
- Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A395, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.

## Lehren
- **191:** `--tint` (und ähnliche Variablen) sind Farbtripel – nie `background: var(--tint)`, immer `rgba(var(--tint), a)`. Ein ungültiger Wert fällt still weg (durchsichtige Zellen).
- **192:** `?raw` liefert für `.css` im Testlauf einen leeren Text – CSS nicht per `?raw` prüfen.
- **193:** Texterkennung von Enricos Trainingsblatt ist unzuverlässig (Tage, fehlende Zeilen) – bei Fotos immer die Tage in der Vorschau zeigen und änderbar halten; im Zweifel den Text vom Foto abschreiben und per „Text einfügen“ übernehmen.
