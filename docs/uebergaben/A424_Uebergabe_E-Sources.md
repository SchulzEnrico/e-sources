# A424 – Übergabe E-Sources (ES-zen: A423 online geprüft, Suche bei kurzen Wörtern, Quelle der Nährwerte, Reihen in einer Flucht)

Stand: 20.12.2026, Abend · Chat A424 · Nächster Chat: **A425 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A425 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A424: `nutriSourceText`, `NOT_KIND`/`lead`/`raw` und `PLAIN.ei` in `searchPool`, `missingText`, `.about__now`/`.about__src`/`.movevit`, Lehren 288–289) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3095 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; der Container hat keinen GitHub-Zugang). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A424 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` **im Vordergrund neu installieren**, Lehre 279; E-Sources-Tests aus `web` mit `npx vitest run src/workspace`, 2250). Suchregeln vorher/nachher mit `$HOME/t/probe.ts` vergleichen (Bau siehe unten). **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A425
1. **A424 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A425“, danach löschen, dunkel, breit und 390 px, Tastatur):
   - Essen › „Aus der Liste wählen“: „Ei“ → BLS „Hühnerei roh“ zuerst; „Öl“ → Speiseöle; „Eigelb“ → „…, roh“ zuerst; nur BLS-Treffer → keine leere Überschrift „Treffer“.
   - Eine BLS-Kachel eintragen → Überblick › Karte „Nährwerte“ und Bericht nennen „aus dem BLS 4.0: … Max Rubner-Institut, Lizenz CC BY 4.0“.
   - Medikamenten-Plan › neues Mittel, „Bei Bedarf“, nur Name → „Bitte Menge je Einnahme ausfüllen.“
   - Eigene Kachel › „Über dieses Mittel“: drei Indikationen je eine Zeile, X rechts; „Woher steht das?“ vier gleich breite Felder (390 px: 2 × 2).
   - Bewegung (z. B. „Gehen“) › „Körperwerte dazu“: „+ Herzfrequenz“/„+ Blutsauerstoff“ nebeneinander, „davor | dabei | danach“ in 390 px in einer Reihe.
   - „Rezept übernehmen“: „2 Eigelb“ → „Hühnerei Eigelb, roh“; „2 Ei“ → „Hühnerei roh“ oder Liste „Ei“ (prüfen, was vorn steht).
   Fehler gleich beheben.
2. Rückmeldungen von Enrico bearbeiten. Doc A409b W1–W8, A412 V1–V8, A415 R1–R3, A420b F1–F8 bleiben nach Vorschlag – Widerspruch je Nummer anpassen. Die Reihenfolge der Medikamente (30 Tage) und die neuen Suchregeln (A424) hat Claude festgelegt – widerspricht Enrico, anpassen.
3. Danach aus „Offen“ (unten).
4. Am Ende: Übergabe A425, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A424
- **Online-Lauf zu `c823917` (A423):** build „success“ 16:51:02 UTC, deploy „success“ 16:51:29 UTC; Anmerkungen nur Node-20-Hinweise. „2 Aus ES-zen“ leer, Briefkasten `offen` leer (Anfang und Ende).
- **A423 online** (Prüfprofil „Prüfung A424“, danach gelöscht, dunkel, breit und 390 px, Tastatur): vier eigene Kacheln, Cprüf 2× und Dprüf 1× → Cprüf, Dprüf, Aprüf, Bprüf ✓; zwei Plan-Mittel „bei Bedarf“, Pprüf2 genommen → rückt vor Pprüf1 ✓; BLS „Hühnerei Eigelb, roh“ als Kachel: Stück/g, Richtgewicht 17 g (USDA FDC 172184), „≈ 59 kcal“, selbst gewogen 19 → „66 kcal“ ohne „≈“, wieder geöffnet steht 19 ✓; Karte „Nährwerte“: Knopf „Nährwerte berechnen“ 437×56 wie die Ringe, Akzentfarbe, Enter öffnet den Rechner ohne „Zurück“, Fokus danach wieder auf dem Knopf, 390 px 304 px breit wie die Ringe ✓; Rechner „Salz“ → BLS Speisesalz/Siedesalz/Tafelsalz zuerst ✓; „Rezept übernehmen“ „1 Prise Salz“ → Speisesalz ✓; zwei WHO-5 → Kurve 0–25 in 5ern ✓; Löschen und „Rückgängig“ → Fokus auf „Bisher ausgefüllt“ ✓; Arzttermin mit „Einzelne Antworten“ → „In den letzten zwei Wochen … war ich froh …“ ✓; Wochentage: „Jeden Tag“ volle Zeile, Mo–So je 62 px (390 px: 46 px) ✓. **Nicht geprüft:** PIN, „Werte aus Health“, Training (Enrico).
- **Befunde und behoben:** (1) Karte und Bericht „Nährwerte“ nannten bei BLS-Einträgen nur die Schweizer Datenbank → `nutriSourceText` (Lehre 289). (2) Leere Überschrift „Treffer“ über reinen BLS-Treffern. (3) „Bitte Name, Menge je Einnahme und ausfüllen.“ bei „Bei Bedarf“ → `missingText`. (4) „2 Eigelb“ → „…, gebacken“ vorgeschlagen → rohe Form zuerst (Lehre 288).
- Bemerkt, nicht geändert: Im eingebauten Browser liegt noch das eigene Produkt „Prüfteig A420“ (eigene Produkte sind geräteweit, Profil löschen nimmt sie nicht mit – offene Frage aus A411).

## Gebaut in A424
- **Suche bei kurzen Wörtern** (Offen aus A423) in `searchPool`: `kind` (2–3 Buchstaben als Grundwort am Ende mit ≥ 3 Buchstaben davor), `NOT_KIND` (frei, brei, lei, schwein), Bindestrich-Wörter nach dem letzten Teil, Gleichstand `lead` dann `raw` (nur Grundwort-Treffer, nie Bindestrich-Wörter), `PLAIN.ei` = „Hühnerei roh“. Mit 31 Wörtern gegen die alte Fassung verglichen: besser bei Ei, Öl, Eigelb, Tee, Wein, Butter, Zucker, Käse, Apfel, Reis (roh vorn); Salz, Mehl, Milch unverändert vorn.
- **Quelle der Nährwerte** (`nutriSourceText`), **leere „Treffer“** (`TileSheet`), **`missingText`** (`Meds.tsx`).
- **In einer Flucht** (Offen aus A418): `.about__now` (eine Zeile je Angabe), „Woher steht das?“ (`.about__src`, 4 bzw. 2 × 2), `.movevit__add` volle Breite, `.movevit__when` 90 px. Vorher online per eingeschobenem Stil angesehen (breit und 390 px).
- Test `src/model/a424.test.ts` (12). **Ganzer Lauf 3095 grün** (1452 + 854 + 789), E-Sources `src/workspace` 2250 grün, Typprüfung sauber, Probebau gelungen. Handbuch Kap. 15 und Änderungsverzeichnis, LIESMICH, Lastenheft F-282, `live_project.py A424 2026-12-20`.

## Werkzeuge (Ergänzung)
- Suchvergleich: `mkdir -p $HOME/t`, darin `probe.ts` (importiert `searchPool`, `POOL` aus `model/pool`, `parseBls` aus `model/bls`, `blsData.json`; gibt je Wort die ersten Treffer aus Liste und BLS aus), bündeln mit `$HOME/lx/node_modules/.bin/esbuild probe.ts --bundle --platform=node --outfile=old.js`, vor der Änderung `old.js`, danach `new.js`, beide mit derselben Wortliste laufen lassen und `diff`.
- Online-Lauf nur aus der VM (`device_bash` mit `curl`), nicht aus dem Container.

## Für Enrico
ES-zen neu laden. **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A424 für Enrico (wenn er Zeit hat)
1. Suche „Ei“ und „Öl“ (Essen › Aus der Liste wählen, oder im Rechner): Steht vorn, was du meinst?
2. Eigene Medikamenten-Kachel › „Über dieses Mittel“: Indikationen untereinander, gleich breit – so lesbar?
3. Bewegung › „Körperwerte dazu“: „+ Herzfrequenz“ und „+ Blutsauerstoff“ nebeneinander.

## Offen
- Weitere Knopfreihen ansehen (`.fedask div`, `.invite div` bleiben bewusst); eigene Produkte geräteweit (Frage); „Änderungen übernehmen“ für alle übrigen Kacheln und Trainingspläne (Enrico 20.12. 07:21, siehe LIESMICH A408).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A424, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **288:** Eine Gleichstands-Regel nur auf die Ränge anwenden, für die sie gedacht ist – sonst zieht sie Fremdes nach vorn („Eier-Frischteigwaren, roh“ vor „Eier gekocht“). Immer mit der Wortliste gegenprüfen.
- **289:** Quellen gehören an jede Stelle, die Werte zeigt – auch an Summen in Karten und Berichten.
