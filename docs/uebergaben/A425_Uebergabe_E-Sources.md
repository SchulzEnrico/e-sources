# A425 – Übergabe E-Sources (ES-zen: A424 online geprüft, Reiter „Oft genutzt“, Medikamenten-Plan im Reiter, „Nährwerte berechnen“ unter Eintragen)

Stand: 20.12.2026, Abend · Chat A425 · Nächster Chat: **A426 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A426 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A425: `often.ts`/`Often.tsx`, `oftenRet`/`savedTo`, `MedDay` im Reiter, Zeilen `{ k: Take }`, `CalcButton` unter Eintragen, kurze Wörter in `searchPool`, Lehre 290) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3105 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A425 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` **im Vordergrund neu installieren**, Lehre 279). **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A426
1. **„Oft genutzt“ online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A426“, danach löschen, dunkel, breit und 390 px, **ganz per Tastatur**) – in A425 konnte es nur gebaut, nicht angesehen werden (läuft erst nach dem Deploy):
   - Reiter am rechten Rand auf allen vier Seiten, verdeckt keinen Inhalt (auch 390 px), Alt/⌥+O öffnet, Esc/X schließt, Fokus zurück auf den Reiter.
   - Fenster an der Seite (Handy volle Breite); oben der Medikamenten-Plan mit „Genommen“; „Angeheftet“ und „Oft genutzt“ in einer Flucht; keine Zahlen.
   - Kachel antippen → gewohntes Fenster → „Eintragen“ → wieder im Reiter, „Eingetragen“ an der Kachel (2 s), Fokus auf der Kachel; Schließen ohne Eintrag → wieder im Reiter.
   - Anheften (Stecknadel, „Weitere Kacheln anheften“, Kachel-Menü, „Kacheln ordnen“), Lösen (Fokus auf „Angeheftet“), Ordnen am Griff und mit Pfeiltasten, „Hier nicht zeigen“ mit Rückgängig, „Hier nicht gezeigt“ › „Wieder zeigen“; Stecknadel auf den Kacheln (Essen, Gewohnheiten, Medikamente).
   - Rote Arten (z. B. Schlafmittel) erscheinen nicht von selbst, angeheftet schon (dunkelrote Kachel).
   - „Das steht drin“: kein Medikamenten-Block mehr; „Genommen“ im Reiter → Zeile „… · aus dem Plan“ im Tagesablauf, Antippen öffnet den Reiter.
   - Eintragen › Essen: Knopf „Nährwerte berechnen“ im Raster der Ringe (auch ohne Ringe), öffnet den Rechner ohne „Zurück“.
   - Suche „Ei“ in der Liste: Ei, Rührei, Eintopf, Eis … – nicht mehr Feige, Grießbrei, Heidelbeeren.
   Fehler gleich beheben.
2. Rückmeldungen von Enrico bearbeiten. A424b O1–O12 ist nach Vorschlag gebaut – Widerspruch je Nummer anpassen. Claude hat festgelegt (bei Widerspruch anpassen): Cannabis darf von selbst erscheinen (legal), nur GHB/GBL und „Andere Droge“ nicht; Plan-Mittel erscheinen nicht von selbst unter „Oft genutzt“, weil der Plan oben steht (anheften geht); Farben der Bereiche (`AREA_COLOR`); „Hier nicht gezeigt“ auch im Fenster selbst, nicht nur unter „Kacheln ordnen“; Körper (Werte, Gewicht) und Arbeitszeit gehören dazu.
3. Danach aus „Offen“.
4. Am Ende: Übergabe A426, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A425
- **Online-Lauf zu `ab3b84e` (A424):** build „success“ 17:11:18 UTC, deploy „success“ 17:11:33 UTC; Anmerkungen nur Node-20-Hinweise. „2 Aus ES-zen“ leer, Briefkasten `offen` leer (Anfang und Ende).
- **A424 online** (Prüfprofil „Prüfung A425“, danach gelöscht, dunkel, breit und 390 px): „Ei“ → BLS „Hühnerei roh“ vorn ✓, „Öl“ → Rapsöl/Olivenöl, BLS Speiseöle ✓, „Eigelb“ → „…, roh“ zuerst, keine leere Überschrift „Treffer“ ✓; BLS-Kachel eingetragen (Richtgewicht 50 g, „≈ 68 kcal“) → Karte „Nährwerte“ nennt „BLS 4.0 … Max Rubner-Institut, Lizenz CC BY 4.0“ ✓; Plan „Bei Bedarf“ nur mit Name → „Bitte Menge je Einnahme ausfüllen.“ ✓; drei Indikationen je eine Zeile 471 px, X rechts ✓; „Woher steht das?“ 4 gleich breit, 390 px 2 × 2 (174 px) ✓; Gehen › „+ Herzfrequenz“/„+ Blutsauerstoff“ je 174 px nebeneinander, „davor | dabei | danach“ je 113 px in einer Reihe (390 px) ✓; „Rezept übernehmen“: „2 Eigelb“ → „Hühnerei Eigelb, roh“, „2 Ei“ → „Hühnerei roh“, „1 EL Öl“ → Rapsöl ✓.
- **Befund und behoben:** Liste „Ei“ zeigte Feige, Grießbrei, Heidelbeeren, Schweinebraten, Seitan (Wort mittendrin bzw. Gruppe „Milchprodukte und Ei“) → kurze Wörter nur am Wortanfang/als Grundwort, nur im Namen (31-Wörter-Vergleich: vorn unverändert).
- Bemerkt, nicht geändert: eigenes Produkt „Prüfteig A420“ liegt weiter geräteweit im eingebauten Browser (offene Frage aus A411).

## Gebaut in A425
- **„Oft genutzt“** (Doc A424b O1–O12, https://claude.ai/artifact/7RyPmcBYER8Bs9krF8Jqat, PDF `docs/Arbeitspakete/A424b_ES-zen_Oft_genutzt.pdf`; Enrico 18:12 „nach deinem Vorschlag … wie ein Reiter“): `model/often.ts` (Kennungen `t:`/`h:`/`m:`/`p:`/`v:`/`w:`, `itemsOf`, `oftenOf`, `pin`/`unpin`/`togglePin`/`movePin`/`hideHere`/`showHere`, `cleanOften`), Profilfeld `often` (Abgleich `s/often` neuer gewinnt, Datei ja, Ordner nie), gemeinsame Zählung `M.useCounter`/`M.useCompare` (auch `byUse`). UI `ui/Often.tsx` (`OftenTab`, `OftenSheet` mit `Sheet side`, `PinMark`), `App.tsx` (`openOften`, `oftenRet`, `savedTo`, Alt/⌥+O), Stecknadel in `TileButton`, `TileMenu`, `OrderSheet`, `HabitTiles`, `MedTile`. CSS `.often-tab`, `.sheet--side`, `.often__*`, `.pinmark`.
- **Medikamenten-Plan im Reiter** (Enrico 18:28 „brauchen wir diesen Bereich so nicht mehr“): `MedDay` nur noch oben in „Oft genutzt“; genommene Plan-Einnahmen als Zeile `{ k: Take }` im Tagesablauf (Lehre 290); Einleitung der Einwilligung und Hilfe `md-take` angepasst.
- **„Nährwerte berechnen“ unter Eintragen › Essen** (Enrico 18:23): `CalcButton` exportiert, an `SollRow`; `SollRow` zeigt `more` auch ohne Ringe.
- Hilfe: `al-often`, `of-pinned`, `of-auto`, `of-more`, Fenster „Oft genutzt“. Handbuch Kap. 15 und Änderungsverzeichnis, LIESMICH, Lastenheft F-282, `live_project.py A425 2026-12-20`.
- Test `src/model/a425.test.ts` (10). **Ganzer Lauf 3105 grün** (1452 + 854 + 799), Typprüfung sauber, Probebau gelungen.

## Für Enrico
ES-zen neu laden. **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A425 für Enrico (wenn er Zeit hat)
1. Reiter „Oft genutzt“ rechts: Medikamenten-Plan oben, dann deine Kacheln – eine Kachel antippen, eintragen, du landest wieder im Reiter.
2. Etwas anheften (Stecknadel) und mit dem Griff nach oben ziehen; etwas mit dem Auge ausblenden.
3. Eintragen › Essen: „Nährwerte berechnen“ neben den Ringen.

## Offen
- Weitere Knopfreihen ansehen (`.fedask div`, `.invite div` bleiben bewusst); eigene Produkte geräteweit (Frage); „Änderungen übernehmen“ für alle übrigen Kacheln und Trainingspläne (Enrico 20.12. 07:21, siehe LIESMICH A408); Stecknadel auch auf Körper- und Arbeits-Kacheln (in A425 nur Essen/Trinken/Bewegung/Befinden, Gewohnheiten, Medikamente).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A425, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **290:** Wer einen Bereich an eine neue Stelle zieht (Plan → Reiter), lässt das Ergebnis am alten Ort sichtbar – sonst verschwindet Eingetragenes scheinbar.
- **291:** Kurze Suchwörter nie als Teilstring im Namen oder in der Gruppe zählen – nur Wortanfang oder Grundwort am Ende; immer mit der Wortliste gegen die alte Fassung vergleichen.
