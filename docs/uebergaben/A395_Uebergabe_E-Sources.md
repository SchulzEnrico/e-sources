# A395 – Übergabe E-Sources (ES-zen: gleiche Minute, Stufe 3 Ausrichtung und Zielgewicht, Plan übernehmen repariert)

Stand: 19.12.2026 · Chat A395 · Nächster Chat: **A396 E-Sources** · (Zwischenstand vor dem ersten cpo um 15:32; der Chat läuft weiter)

## Startanweisung für den neuen Chat
> Das ist Chat **A396 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Zeilen `vitalLink.ts` A395, `energy.ts` A395; Regeln am Ende) und Lastenheft F-282. Online-Lauf zum letzten Commit prüfen (**2775 Tests**) **und** die Anmerkungen des Schritts „ES-zen (eigene App)“ (Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ nachsehen – Meldungen dort zuerst. Prüflisten A379–A395 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest.

## Vorgefunden
Lauf 471 (A394) grün, Anmerkungen nur Node-20-Hinweise, ES-zen online. „2 Aus ES-zen“ und Briefkasten leer. Testzahl online nicht lesbar (Protokoll braucht Anmeldung) – in der VM geprüft.

## Gebaut
- **Gleiche Minute** (Enrico 13:51): `secIn`, `sameMinute`, `minuteTaken` in `vitalLink.ts`; je Art, `when`, Tag und Minute bleibt die letzte Messung vorgewählt, die übrigen „gleiche Minute (13:45)“, nicht vorgewählt, kein Schnitt; Minute schon im Profil → ebenso; Blutdruck-Hälften nach gleicher Sekunde. Gefunden beim Testen: Sekunden hinter „T“ wurden nicht erkannt; Ruheherzfrequenz darf nicht mit Herzfrequenz zusammengefasst werden.
- **Hinweis Zwischenablage** nennt „Der Browser …“ statt „iOS …“ (am Mac falsch).
- **Stufe 3** (Doc „A395 – ES-zen: Stufe 3 – Ausrichtung und Gewichtsziel“ https://claude.ai/artifact/L4woiPZvTHN2GZTzCZHeJS, PDF `docs/Arbeitspakete/A395_ES-zen_Stufe3_Gewichtsziel.pdf`, Enrico 15:10 „Wir bauen das nach deinen Vorschlägen“): Rad „Ausrichtung“ im Fenster „Energieziel“ (`Align` in `ui/Energy.tsx`), Tempo, Zielgewicht, `goalOf` verschiebt den Bedarf, Eiweiß 1,0/1,4 g/kg (`eiweissStd`), Ziellinie `mark` in `DayChart` (Gewichtskurve), `paceWarn`, `alignFact` im Berichtskopf, Hilfe `en-aim`/`en-pace`/`en-kg`, Datenschutz, Handbuch.
- **Plan übernehmen** (Enrico 15:27–15:30): erste Spalte deckend (`--tint` ist ein Farbtripel; `background: var(--tint)` war ungültig – überall durch `rgba(var(--tint), 0.06)` ersetzt), Kopfzelle „Übung“ sticky; Tage je Spalte änderbar (`ttable__day`, `badDay`); Zählart „erledigt“ als Knopf „✓ Gemacht / Nicht gemacht“ (`take__ok`).
- **Training direkt** (Enrico 16:02, sein Plan ist per Text übernommen): `TrainNow` oben unter „Bewegung“ öffnet „Training heute“ mit `currentPlan` (Plan des letzten Trainings, sonst der letzte mit Übungen; läuft eins: „Training läuft – weiter“); `TrainSheet` mit `plan`. Kurve je Übung klappt in der Tabelle direkt unter der Übung auf (`ttable__curve`, sticky Innenteil), nicht mehr am Ende. Hilfe `ein-now`. Dazu Knopf „Training“ oben in der Leiste nach „Eintragen“ (`mains__train`, Enrico 16:08). Tabelle: Tage bleiben oben stehen (`ttable__wrap--tall`, `ttable--plan`), in der Akzentfarbe. Rad unter „Training heute“ startet beim letzten Wert, blass (`is-pending`), zählt erst nach Drehen oder „Wie letztes Mal“ (Enrico 16:06). Kurve in der Tabelle klein (`ttable__curvein` höchstens 340 px breit, 104 px hoch), Enrico 16:17 „viel zu groß“. Leere, nie benutzte Pläne (`emptyPlans`) verschwinden, sobald die Liste „Trainingspläne“ wieder zu sehen ist (Enrico 16:22). Vier Seiten-Knöpfe passen aufs iPhone: gleich breit, unter 520 px ohne Symbol und mit 13,5 px Schrift (Enrico 16:28). **Umbau Kopf (Enrico 16:39/16:40):** Seiten als `ModeDial` rechts (`PAGES` mit „Training“ – öffnet das Trainingsfenster, `trainTick` setzt das Rad zurück), Zeitraum links (`mains__row`); Knopfleiste `mains__all` entfällt (`fbTools.ts` liest jetzt `.mains__pages` `data-page`/`data-name`); `SyncBar` und `HealthBar` oben im `MenuSheet` (`go('health')`), `topbars` entfällt; Strichcode als Kachel `tile--code` in Essen/Trinken (statt „Neue Kachel“ und oben); `AimBoard small` ohne „Tage ohne Alkohol“. Tests a380/a388 an die neue Entscheidung angepasst. Enrico 16:52: Rad „Training“ öffnet die Liste der Pläne (Workout wählen, Tabelle) statt direkt „Training heute“; Karte „Training“ im Überblick auch ohne Training im Zeitraum (`recent`, letzte Tabelle, „Zuletzt am …“) – nur Überblick, nie Bericht (`!full`).
- Selbst geprüft im eingebauten Browser (Prüfprofil, danach gelöscht): A394-Kurve E11 (Tag/Woche) und Workout-Liste E12 wie geplant.

## Geprüft
- Neu `a395.test.ts` (20), `a395stufe3.test.ts` (18). **Ganzer Lauf in der VM: 2775 grün** (1328 + 794 + 653, `--shard`), `tsc -p es-zen` sauber, Probebau nach `$HOME/zb` gelungen. Löschrecht im Projektordner wurde für diese Sitzung erteilt (Probedatei entfernt).
- Lehre: `?raw` liefert für `.css` im Testlauf einen leeren Text – CSS nicht per `?raw` prüfen.
- **Nicht geprüft:** Stufe 3 und die neue Vorschau am Bildschirm (erst nach dem Hochladen).

## Prüfliste A395 für Enrico (nach dem Hochladen, „Jetzt laden“)
1. „Werte aus Health holen“ › Einfügen: bei einer Messung mit vielen Sekundenwerten nur eine Herzfrequenz ausgewählt, die übrigen „gleiche Minute“.
2. Energieziel › Rad „Ausrichtung“: Abnehmen sanft → Ziel 250 kcal unter dem Bedarf; Tempo mittel → 500; Zielgewicht festlegen (nicht unter 60 kg bei 180 cm).
3. Überblick › Gewicht: gestrichelte Linie „dein Zielgewicht …“, ohne „noch“.
4. Bewegung: ganz oben „Training heute · Startplan“ öffnet direkt „Training heute“. Trainingspläne › Tabelle › Übung antippen: Kurve direkt darunter.
5. Trainingspläne › Plan übernehmen › Text aus dem Chat einfügen › „Text lesen“: Vorschau deckend, Tage 5.12./6.12. oben änderbar, Dehnen mit Knopf „✓ Gemacht“.

## Offen
- **Foto-Lesung von Enricos Blatt** (`2026-12-05_Trainingsplan_Foto.jpg`) verlor Übungen und legte Werte auf den 18.12. – Ursache in `planRead.ts`/Texterkennung suchen.
- **E12 im Kurzbefehl:** Enrico baut am iPhone die Probe „Workout Probe“ (Suchfeld „Workouts“), exportiert sie; Claude entpackt (AEA → LZFSE → Plist) und baut den Block mit 7-Tage-Filter ans Ende.
- Stufe 4, Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A395, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.
