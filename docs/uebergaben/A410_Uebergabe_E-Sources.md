# A410 – Übergabe E-Sources (ES-zen: A409 online geprüft, Rot auf der ganzen Kachel, elf neue Arten, „Über dieses Mittel“ nach Doc A409b W1–W6; E-Sources/Portfolio: Logo und App-Symbole)

Stand: 20.12.2026, vormittags · Chat A410 · Nächster Chat: **A411 E-Sources** · ein Commit hier (A410, nach Enricos „cpo“) **und ein Commit im Portfolio-Repo** (`SchulzEnrico.github.io`)

## Startanweisung für den neuen Chat
> Das ist Chat **A411 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A410: `tile--red`, Arten, `medInfo.ts`/`syncInfo`, `mine` über Kennung, Vorlage festhalten) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (2942 Tests, davon ES-zen-Teil in `a410.test.ts`) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); im eingebauten Browser unter github.com/SchulzEnrico/e-sources/actions. In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A410 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` in A410 neu angelegt).

## Auftrag A411
1. **A410 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A411“, danach löschen, Darstellung „Dunkel“, auch 390 px und Tastatur):
   - Rote Kacheln (Schlaf, Opioide, kombinierte Schmerzmittel, Pregabalin/Gabapentin, Stimulanzien) ganz getönt, hell und dunkel, Fokusrahmen sichtbar.
   - Neue Arten in „Eigene Kachel anlegen“ und „Was für ein Mittel?“; „Farbe = Art:“; Husten und Erkältung mit Hinweis Codein → Opioide; Warnung beim Mischen bei Antihistaminika + Bier.
   - Kachel antippen › „Über dieses Mittel“: Indikation mit Quelle, Wirkung, „Hilft auch bei“ (Komma), ✕ → Verlauf, „Änderungen übernehmen“; „Meine Erfahrung“ an einer eigenen Kachel; „Frühere Notizen“ › „Als Indikation übernehmen“; Stift „Indikation“ ändert die Liste mit Verlauf.
   - Kachel „Brot“ › Anpassen › „Nährwerte, Packung oder Hersteller ändern“: Knopf erst nach Änderung rot, nach Übernehmen „Eigenes Produkt angelegt ✓“ und das Fenster bleibt; „Aus der Liste wählen“: Pool-„Brot“ zeigt „Name schon als Kachel“.
   - „Plan ändern“: nach „Plan geändert ✓“ ist der Knopf nicht mehr rot, „Fertig“ schließt.
   - **E-Sources:** leeres Portal und leere Pads zeigen das ganze Logo (hell/dunkel); Library-Eintrag ES-zen mit ES-zen-Symbol (Favicons an). **Portfolio** (nach Enricos Push): ES-zen-Knopf nur Symbol, auch am Handy.
2. **Doc A409b W7 (globale Suche) und W8 (Vorschlag beim Befinden, ohne abhängig machende Mittel)** nach Vorschlag bauen – Enrico 08:25 „vergiss … nicht“. Schutzregeln A362/A380/A381: ES-zen sagt nie selbst, dass etwas hilft; nie Menge, Uhrzeit, „nimm“; `RISKY` zuletzt mit `RISKY_NOTE`, beim Befinden nie vorgeschlagen; abschaltbar unter „Hinweise einstellen“. Erst Entscheidungs-Doc nur, wenn bei W7 Grundsätzliches offen ist (Lupe im Kopf, Treffer öffnet die Stelle, Workbooks nur ohne PIN-Sperre).
3. Doc A409b: Spalte „Antwort Enrico“ ist leer – in A410 nach Vorschlag gebaut; wenn Enrico bei einer Nummer widerspricht, anpassen.
4. Zurückgestellt: Foto-Lesung (Lehre 193), Kurzbefehl mit Workouts (E12, am iPhone; Signieren nur am Mac, Lehre 190).
5. Am Ende: Übergabe A411, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A410
- **Lauf 493 (A409, a8c992b) grün**, build und deploy erfolgreich, nur Node-20-Hinweise. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A409 online** (Prüfprofil „Prüfung A410“, danach gelöscht, `dunkel`): K1/K2 Kaffee + Hafermilch als Vorgabe, „Für die Kachel gemerkt ✓“ am Knopf, Fokus bleibt, 2 s; mit 1,5 Tassen eingetragen, wieder antippen → 1 Tasse (Vorgabe) ✓. Medikamenten-Stift ohne Änderung gesperrt, mit Änderung rot, „Kachel geändert ✓“ in der Zeile, Fokus auf dem Stift ✓. „Was für ein Mittel? · …“ mit Leerzeichen ✓. K5 Hersteller ✓. „Kachel anpassen“: „Fertig“ mit Änderung → „Noch nicht übernommen.“, Fokus auf dem Knopf, „Verwerfen“ schließt ohne Speichern ✓. K4 eigenes Produkt an derselben Stelle ✓ (Befunde s. u.). K3 neue Fassung: alter Eintrag 119 kcal, neuer 135 kcal ✓. K6 Bier → Pils 500 ml an derselben Stelle ✓. K8 Name nicht sofort gespeichert ✓, K9 „Kniebeuge“ → „Ausfallschritt“, Tabelle mit getrennten Zeilen ✓. „Ich esse gerade sehr wenig“ per Leertaste in 390 px → Fokus auf `.energy__halt` ✓.
- Rot vorab im Browser eingespielt und gemessen: Schriftkontrast hell ≥ 5,1, dunkel ≥ 7,1; Fokusrahmen auf Weinrot sichtbar.

## Behoben in A410
- **K4:** Nach „Änderungen übernehmen“ zeigte die Kachel aufs neue Produkt, `poolSeed` gab nichts mehr, das Fenster fiel auf „Kachel anpassen“ zurück – Meldung weg, erneutes Antippen hätte ein zweites Produkt angelegt. Jetzt Vorlage beim Öffnen festgehalten (`useState`), „Zurück“ schließt, wenn schon eigenes Produkt; Knopf erst rot, wenn etwas anders ist als beim Öffnen (`opened`).
- **Liste:** `mine` verglich nur Namen – Pool-„Brot“ zeigte „✓ Kachel“ und Antippen hätte die Kachel des eigenen „Brot“ entfernt. Jetzt über `ref`; gleichnamig: „Name schon als Kachel“, ohne Wirkung.
- **Plan ändern:** nach „Plan geändert ✓“ blieb der Knopf rot und „Fertig“ meldete „Noch nicht übernommen“ (Entwurf ≠ normalisierter Plan) – Entwurf wird auf den gespeicherten Plan gesetzt.
- **Gewohnheiten:** „Name der Kachel“ stand unter dem Knopf – `ApplyChanges` hat jetzt `lead` (Felder über dem Knopf).
- Hinweis in „Kachel anpassen“ nannte unsichtbares „Kachel ändern“ – nennt jetzt „Änderungen übernehmen“.

## Gebaut in A410
- **Rot auf der ganzen Kachel** (Enrico 08:05): `tile--red` für `RED_GROUPS` (CSS `color-mix`, hell 64 % + schwarze Schrift, dunkel 50 %, Rahmen 3 px).
- **Elf neue Arten** (Enrico 08:17, 08:21, 08:25): `pflanz` (NOT_MIXED, Packungserkennung „pflanzliches Arzneimittel“), `gaba`, `stim` (rot, RISKY), `antih`, `psych` (DAMP mit `gaba`), `husten` (Hinweis Codein → Opioide), `asthma`, `auge`, `haut`, `abf`, `hormon`; in `H.GROUPS` mit `med: true` und in `MOVE_GROUPS`. Farben je ≥ ΔE 28 (CIELAB-Test).
- **Doc A409b W1–W6** (Enrico 08:25 „vergiss … nicht“, ohne Eintragung im Doc → nach Vorschlag): `model/medInfo.ts` (Listen `ind`/`eff`/`also` mit `from`/`to`/`src`, `setList`, `withLists`, `syncInfo`, `cleanLists`), `setInfoLists`/`infoHolder` in `meds.ts`, Erfahrungen und Stichworte an eigenen Kacheln (`isMed`, `tileMed`), `ui/MedAbout.tsx` („Über dieses Mittel“ im Fenster „Etwas genommen“, „Frühere Notizen“, „Als Indikation übernehmen“). „Wofür“ heißt sichtbar überall „Indikation“ (Stift, Plan, Bericht, Tabelle, Hilfe).
- **E-Sources** (Enrico 08:15): `.esmark` zeigt das ganze Logo (dunkel/hell) statt nur des Würfels (löst V159 ab); `faviconUrl` gibt für `schulzenrico.github.io/e-sources/es-zen/` und `/e-sources/` das Favicon der App (`OWN_APPS`).
- **Portfolio** (`SchulzEnrico.github.io`, eigener Commit): Knopf ES-zen nur mit ES-zen-Favicon (`<img>`), ohne Schriftzug, DE/EN; CSS `bar-zen` vereinfacht. Der Knopf E-Sources hatte schon das Favicon.
- Tests `es-zen/src/model/a410.test.ts` (27), `src/workspace/a410.test.ts` (1), a385/a409 an „Indikation“ angepasst. Handbuch Kap. 15 und Änderungsliste, LIESMICH, Lastenheft F-282, Hilfe (`me-about`). **Ganzer Lauf 2942 grün**, beide Typprüfungen sauber, Probebau gelungen, `live_project.py A410 2026-12-20`.

## Für Enrico
ES-zen neu laden („Jetzt laden“). Rote Arten sind jetzt ganz rot getönt. Neue Arten unter „Was für ein Mittel?“. Eine Kachel antippen › oben „Über dieses Mittel“: Indikation, Wirkung, „Hilft auch bei“ mit Komma, Verlauf, Erfahrung, frühere Notizen. Im Portfolio bitte das Repo `SchulzEnrico.github.io` ebenfalls committen und pushen.

## Prüfliste A410 für Enrico (wenn er Zeit hat)
1. Schlafmittel-Kachel: ganz rot, gut von Homöopathisch zu unterscheiden?
2. Neue Arten: alle Farben gut auseinanderzuhalten?
3. Kachel antippen › „Über dieses Mittel“ › Indikation „Schlaf, Unruhe“ › übernehmen; „Unruhe“ mit ✕ entfernen › übernehmen → unter „Verlauf“.
4. Portal leer: ganzes E-Sources-Logo im Hintergrund. Portfolio: ES-zen-Knopf nur Symbol.

## Offen
- W7 globale Suche, W8 Vorschlag beim Befinden (A411), E12 Kurzbefehl am iPhone, Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A410, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.

## Lehren
- **234:** Farben, die unterscheidbar sein sollen, nach Wahrnehmung (CIELAB ΔE) wählen und testen – RGB-Abstand täuscht, und ein Optimierer ohne Grenzen für Sättigung liefert Neonfarben.
- **235:** Ein 2-px-Rahmen trägt keine Bedeutung wie „Vorsicht“ – wer etwas auffällig machen soll, tönt die Fläche (mit Kontrast-Messung).
- **236:** Kacheln in Listen über die Kennung erkennen, nie über den Namen – gleicher Name heißt nicht gleiches Produkt (Pool vs. eigenes).
- **237:** Wer im Fenster aus einer Vorlage etwas Neues macht, hält die Vorlage beim Öffnen fest; abgeleitete Werte aus dem Speicher können nach dem eigenen Speichern verschwinden.
- **238:** Nach „Änderungen übernehmen“ den Entwurf auf den gespeicherten (normalisierten) Stand setzen, sonst bleibt der Knopf rot.
- **239:** Neue Medikamenten-Arten brauchen einen Eintrag in `H.GROUPS` (`groupOf` hat `!`) – sonst bricht die Mischwarnung zur Laufzeit.
