# A407 – Übergabe E-Sources (ES-zen: A406 online geprüft, Fett-Ring, Rot für abhängig machende Mittel, Kachel ändern ohne stille Lücken)

Stand: 20.12.2026, früh · Chat A407 · Nächster Chat: **A408 E-Sources** · ein Commit (A407, nach Enricos „cpo“)

## Startanweisung für den neuen Chat
> Das ist Chat **A408 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln Medikamenten-Kacheln, Rot und Fett, Stand A407) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (2882 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); Läufe im eingebauten Browser unter github.com/SchulzEnrico/e-sources/actions (bis „Success“ neu laden, ein Lauf dauert rund 3 Minuten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A407 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` war in A407 vorhanden bzw. schnell neu angelegt; `live_project.py A<n> JJJJ-MM-TT`).

## Auftrag A408
1. **A407 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A408“, danach über Profil und Grunddaten › „Dieses Profil löschen …“ › „Endgültig löschen“; auch 390 px):
   - **Fett-Ring:** Grunddaten eintragen (z. B. 1981, 180 cm, 80 kg, männlich, „Überwiegend sitzen“), damit es ein Energieziel gibt → auf „Essen“ Ring **Fett „bis … g“** neben Kohlenhydrate; Wert = Energieziel × 0,3 / 9; Antippen zeigt DGE als Quelle; ein Lebensmittel mit Fett eintragen → Ring füllt sich; über der Grenze Bernstein mit Wort, kein Rot, kein „noch … übrig“. Im Überblick bei den Nährwerten ebenso. „Ich esse gerade sehr wenig“ → Ring weg.
   - **Plan-Mittel:** Mittel im Plan anlegen, Kachel antippen, Name ändern → Hinweis „Name und Stärke eines Mittels aus dem Plan änderst du im Medikamenten-Plan …“, Knopf bleibt nur für die Art aktiv.
   - **Rot:** Kacheln Schlaf- und Beruhigungsmittel (hellrot), Opioide (kräftig rot), kombinierte Schmerzmittel (ziegelrot) – drei unterscheidbare Rottöne, auch in „Farbe = Art:“ und den Punkten unter „Deine Kacheln“; alle anderen Arten ohne Rot; in hell und dunkel gut lesbar, Fokusrahmen (Portfolio-Rot) bleibt unterscheidbar. Ringe, Einordnung und Tagesliste ohne Rot.
   - Alte Kachel aus „Gewohnheiten“ (Lehre 201: direkt in den Speicher, `habitSet.tiles` mit `{ id, group: 'benzo', name: 'Zopiclon 7,5 mg' }`) → Fenster zeigt Name „Zopiclon“, Stärke „7,5 mg“ getrennt; Stärke ändern und übernehmen → Kachel zieht um.
2. Falls Enrico meldet, dass Name/Stärke an seinem Gerät weiter nicht gehen: fragen, ob die Kachel unter „Mittel aus deinem Plan“ oder „Deine Kacheln“ steht, und ob „Jetzt laden“ angetippt wurde.
3. Zurückgestellt: Foto-Lesung von Enricos Trainingsblatt (Lehre 193), Kurzbefehl mit Workouts (E12, mit Enrico am iPhone).
4. Am Ende: Übergabe A408, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A407
- **Lauf 490 (A406, c0d2262) grün**, build 2m 31s, deploy 9 s, nur Node-20-Warnungen (build und deploy). „2 Aus ES-zen“ leer, Briefkasten `offen` leer (Anfang und Ende).
- **A406 online** (Prüfprofil „Prüfung A407“, danach gelöscht, Startseite leer): Zopiclon als Schmerzmittel gelb; (a) Kachel per Tastatur geöffnet › „Schlaf- und Beruhigungsmittel“ › „Für die Kachel übernehmen“ → „Kachel geändert ✓“ neben dem Knopf, nach 2 s weg, Fokus bleibt, Kachel blauviolett, „Das steht drin: Noch nichts eingetragen“ ✓; (b) Stift bei Omega-3 › Nahrungsergänzung, „1000 mg“ › „Übernehmen“ per Tastatur → „Kachel geändert ✓“ in der Zeile, Fokus auf dem Stift, grün ✓; (c) doppelte Art+Name+Stärke → „Omega-3 1000 mg gibt es schon als Kachel.“, leerer Name → „Bitte einen Namen eintragen.“ ✓; Name und Stärke im Fenster geändert („Magnesium Citrat 400 mg“, dann „300 mg“) → bleibt nach Neuladen ✓; (d) „Magnesi-um 400“ in 390 px, kein Überstand ✓; (e) Plan-Mittel Vitamin D: „Art im Plan übernehmen“ erst nach Änderung aktiv, „Art im Plan geändert ✓“, Farbe wechselt ✓. **Ohne Befund in der neuen Fassung.**

## Gebaut in A407
- **Meldung Enrico 20.12. 06:44** („Man kann noch immer nicht den Namen, oder die Wirkstoffmenge nicht ändern und speichern“) – kam 2 Minuten nach dem Deploy, wahrscheinlich noch alte Fassung (Lehre 208). Trotzdem drei Lücken geschlossen in `ui/MedOnce.tsx`:
  - Plan-Mittel: Name/Stärke wurden im Dialog still ignoriert → Hinweis (role=status) „Name und Stärke eines Mittels aus dem Plan änderst du im Medikamenten-Plan, dort bleibt der Verlauf erhalten. Hier lässt sich nur die Art übernehmen.“ Name/Stärke im Plan bewusst nicht als Korrektur, weil Stärke im Plan Verlauf ist (M11).
  - Alte Kacheln aus „Gewohnheiten“ kamen mit Stärke im Namen → `H.fromOwnTile` trennt Name und Stärke schon in `MedTiles`.
  - `editOnceTile` ohne Treffer gab dasselbe Objekt zurück, die Oberfläche sagte trotzdem „Kachel geändert ✓“ → jetzt „Nicht übernommen: Kachel nicht gefunden. Bitte die Seite neu laden.“ (Dialog und Stift).
- **Fett-Ring** (Enrico 20.12. „Ja, wie vorgeschlagen“): `fettStd`, `FETT_SHARE = 0.3` in `model/soll.ts` (aus `sollOf(p, 'kcal')`, 9 kcal je g, `max: true`, Quelle DGE-Positionspapier Kohlenhydrate und Fett, am 20.12. geprüft: 30 En%, bei PAL > 1,7 bis 35 %), `'fett'` in `SOLL_IDS`, `KINDS` (Schritt 5), `NUT`, `SOLL_AT.essen` (nach `kh`), `RING_OF.naehr`, `CLASS` (Soll.tsx). Zucker nicht.
- **Rot für abhängig machende Arten** (Enrico 20.12. 06:57 „Schlafmittel und Opiate usw sollten alle eine rote Akzentfarbe haben. nicht alle gleich rot, aber rot“): `RED_GROUPS` (= `RISKY` aus good.ts: benzo, opi, kombi) in `model/meds.ts`, `GROUP_COLORS` benzo `#ec7f8c`, opi `#de3b4b`, kombi `#b5473f`; ersetzt „ohne Rot“ aus A404 nur für diese drei. Nur Kachel, Punkt, `ColorKey` – A362 „kein Rot“ gilt bei Ringen, Einordnung, Einträgen weiter. Hilfe `me-fuer`, Handbuch angepasst.
- `a407.test.ts` (10), `a404.test.ts`-Titel, `a403.test.ts` an `SOLL_AT` mit Fett angepasst. Handbuch Kap. 15 (Fett-Ring, „Wenn sich Name oder Stärke nicht übernehmen lassen“) und Änderungsliste, LIESMICH, Lastenheft F-282. **Ganzer Lauf: 2882 grün** (1361 + 829 + 692), `tsc -p es-zen` sauber, Probebau gelungen, `live_project.py A407 2026-12-20` (gpm/v343-Tests grün).

## Für Enrico (seine Daten)
ES-zen einmal neu laden („Jetzt laden“). Dann Kachel antippen › Art, Name oder Stärke ändern › „Für die Kachel übernehmen“. Steht das Mittel unter „Mittel aus deinem Plan“: Name und Stärke im Medikamenten-Plan beim Mittel ändern.

## Prüfliste A407 für Enrico (wenn er Zeit hat)
1. Nach „Jetzt laden“: Zopiclon und Omega-3 antippen › richtige Art › „Für die Kachel übernehmen“ → verschiedene Farben.
2. Name oder Stärke einer eigenen Kachel ändern › „Für die Kachel übernehmen“ → bleibt.
3. „Essen“: neuer Ring **Fett „bis … g“** neben Kohlenhydrate (nur mit Energieziel).
4. Zopiclon (Schlafmittel) ist jetzt hellrot; Opioide und kombinierte Schmerzmittel in eigenen Rottönen.

## Offen
- A407 online prüfen (A408), E12 Kurzbefehl am iPhone, Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A407, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.

## Lehren
- **221:** Meldet Enrico kurz nach einem Deploy „geht immer noch nicht“, zuerst die Uhrzeit mit dem Deploy vergleichen und „Jetzt laden“ nennen – aber trotzdem den Weg im Code auf stille Lücken prüfen (hier: Plan-Mittel, alte Kacheln, falsches „✓“).
- **222:** Eine Erfolgsmeldung nur, wenn sich der Stand wirklich geändert hat – Modell-Funktionen, die bei „nicht gefunden“ dasselbe Objekt zurückgeben, mit `r !== y` prüfen.
- **223:** Felder, die ein Knopf nicht übernimmt, nie still ignorieren: am Ort sagen, wo man es ändert.
