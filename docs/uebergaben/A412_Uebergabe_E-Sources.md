# A412 – Übergabe E-Sources (ES-zen: neues Gerät per QR-Code verbinden, Warnung vor dem Entfernen, A411 online geprüft, Gast bis Arbeitstag)

Stand: 20.12.2026, vormittags · Chat A412 · Nächster Chat: **A413 E-Sources** · ein Commit (nach Enricos „cpo“)

## Startanweisung für den neuen Chat
> Das ist Chat **A413 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A412: `connect.ts`, `safe.ts`, Gast-Dauer) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (2966 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A412 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` in A412 nach dem System-Update neu angelegt).

## Auftrag A413
1. **A412 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A413“, danach löschen, eigene Produkte wegräumen, Darstellung „Dunkel“, auch 390 px und Tastatur):
   - **Verbinden:** Ein Abgleich lässt sich im eingebauten Browser nicht ohne Enricos Schlüssel prüfen – darum am Bildschirm nur: Startseite › „Ich nutze ES-zen schon …“ zeigt oben „Schon ein Gerät verbunden?“ mit „QR-Code scannen“ (wenn Kamera) und „Verbindungs-Link einfügen“; Gast-Adresse (`…/es-zen/?gast`) einfügen → „Das ist der QR-Code für Gäste …“ (2 s); Unsinn → „Das ist kein Code zum Verbinden“. Den echten Weg (Mac zeigt, iPhone scannt) prüft Enrico.
   - **Suche:** Treffer unter „Was mir guttut“ › Zurück → wieder Suche mit Suchwort; Esc im Suchfeld schließt, Wort bleibt.
   - **Kasten beim Befinden:** ohne Aufzählungspunkt; „Ausblenden“ → Fokus in der Tagesliste; „Nicht mehr zeigen“ → 2 s „Wieder einschalten: Überblick › Hinweise einstellen“.
   - **Gast:** Auswahl „Abmelden nach … ohne Eingabe“ mit 1 Stunde, 4 Stunden, Arbeitstag (10 Stunden).
   - **Menü › Sichern** ohne Abgleich: Warnsatz zum Entfernen vom Home-Bildschirm; Hilfe „ES-zen vom Home-Bildschirm entfernen und neu hinzufügen“.
2. Doc A409b W1–W8 und Doc A412 V1–V8 sind nach Vorschlag gebaut – widerspricht Enrico bei einer Nummer, anpassen.
3. Offene Grundsatzfrage (A411): eigene Produkte geräteweit statt je Profil – nur, wenn Enrico fragt.
4. Zurückgestellt: Foto-Lesung (Lehre 193), Kurzbefehl mit Workouts (E12, am iPhone; Signieren nur am Mac, Lehre 190).
5. Am Ende: Übergabe A413, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Neustart nach dem System-Update (geprüft)
Desktop-App verbunden, Ordner `Projects` und `Heilen und Wachsen` da, eingebauter Browser erreichbar, `$HOME/lx` neu eingerichtet, Typprüfung sauber; beide Repos ohne offene Änderungen und gleich mit origin (e-sources `1987edc`, Portfolio `b8b1bcd`). **Lauf zu `1987edc` grün** (build + deploy), Anmerkungen nur Node-20-Hinweise. „2 Aus ES-zen“ und Briefkasten leer.

## Geprüft in A412 (A411 online, Prüfprofil „Prüfung A412“, danach gelöscht – 0 Profile, 0 eigene Produkte, `dark`)
- Z im Kopf ✓, Favicon/Apple-Symbol mit `?v=z2` ✓. Lupe neben dem Fragezeichen ✓, Alt+S öffnet die Suche mit Fokus im Feld ✓.
- Suche: „Schlaf“ → Zopiclon nur unter „Mittel, die abhängig machen können“ mit festem Satz ✓; „Unruhe“ → pflanzliches Mittel ✓; „Stress“ → „Was mir guttut“ ✓; Treffer per Tastatur öffnet die Stelle ✓.
- Kasten nach „angespannt“ mit eigenem Eintrag ✓, nur Eigenes, ohne Zopiclon ✓; „Ausblenden“ ✓; „Nicht mehr zeigen“ schaltet `guttut` in „Hinweise einstellen“ ab ✓.
- Dunkelrote Kachel mit Schatten nach innen, Fokusrahmen sichtbar ✓. Hinweis zur Art (Codein → Opioide) in „Eigene Kachel anlegen“ und „Etwas genommen“ ✓. 390 px ohne Überstand ✓.
- „hoffnungslos“ am Bildschirm nicht geprüft (Kasten braucht dazu einen eigenen Eintrag mit passendem Stichwort; durch `a411.test.ts` abgedeckt).

## Behoben in A412 (beim Prüfen gefunden)
- Aus einem Treffer unter „Was mir guttut“ führte „Zurück“ ins Menü statt zur Suche → `goTo(t, 'find')`, `from: 'find'`.
- Esc im Suchfeld löschte zuerst das Suchwort (Verhalten von `type="search"`) → `preventDefault`.
- Kasten beim Befinden zeigte einen Aufzählungspunkt → `.moodbox__list` ohne `list-style`.
- Nach „Ausblenden“/„Nicht mehr zeigen“ sprang der Fokus auf die Seite → `moodFocus()` (erste Zeile der Tagesliste, sonst Kurznotiz); nach „Nicht mehr zeigen“ 2 s, wo man ihn wieder einschaltet.

## Gebaut in A412
- **Nachtrag A411 (Lehre 246):** Warnung vor „vom Home-Bildschirm entfernen und neu hinzufügen“ in Übergabe A411 (Nachtrag, „Für Enrico“, Prüfliste), Handbuch, App (`REINSTALL_SYNC` im Abgleich-Fenster, `REINSTALL_OFF` im Menü › Sichern, Hilfe `st-reinstall`). Im Fenster „Auf allen meinen Geräten“ stehen „Nächstes Gerät verbinden“ und „Schlüssel kopieren“ vor dem Gast-QR-Code.
- **Doc A412 „Neues Gerät einfach verbinden“** (https://claude.ai/artifact/2eopK2eunvWukUbiL3sRm2, PDF `docs/Arbeitspakete/A412_ES-zen_Neues_Geraet_verbinden.pdf`; Enrico 11:25 „wir bauen das nach deinen Vorschlägen … wie das auch anders geht, wenn das Gerät keine Kamera hat … dass da nicht fälschlicherweise der QR Code genommen wird, der für als Gast anmelden ist“): `model/connect.ts` (`sealToken`, `linkOf`, `readConnect`, `openToken`, `takeHash`, `CONNECT_MS` 60 s), `ConnectQr` am verbundenen Gerät (eigener Titel, Countdown, „Verbindungs-Link kopieren“, Gast-QR solange ausgeblendet), `ConnectStart` am neuen Gerät (Scannen zuerst, ohne Kamera Link einfügen), `LiveScan onConnect` (jedes Bild, Gast-Code → `GUEST_NOT_CONNECT`), Setup-Schritt „Code zum Verbinden erkannt“ → nur Kennwort, `App` öffnet bei `#verbinden=` das Verbinden. V2 (Passwort-Manager) über die vorhandenen Kennwortfelder mit `autocomplete` – eine Website kann den iCloud-Schlüsselbund nicht selbst beschreiben. V6: `model/safe.ts` (einmal fragen nach 7 Tagen ohne Abgleich und ohne Datei-Sicherung, je Gerät über `keep`). Hilfe `sy-qr`, `sy-scan`; Datenschutz ergänzt.
- **Gast länger** (Enrico 11:32 „länger als 30min … eine Stunde und mehr … einen ganzen Arbeitstag“): `MINUTES` 5/15/30/60/240/600, `minutesName`.
- Tests `a412.test.ts` (6), `a412connect.test.ts` (12); `a383`/`a411` an die neuen Stellen angepasst. Handbuch Kap. 15 und Änderungsliste, LIESMICH, Lastenheft F-282, `live_project.py A412 2026-12-20`. **Ganzer Lauf 2966 grün** (1388 + 834 + 744), beide Typprüfungen sauber, Probebau gelungen.

## Für Enrico
ES-zen neu laden. **Neues Gerät verbinden:** am Mac Menü › Abgleich › „Auf allen meinen Geräten“ › „QR-Code zum Verbinden zeigen“; am iPhone in ES-zen „Ich nutze ES-zen schon auf einem anderen Gerät“ › „QR-Code scannen“ › Kennwort – fertig. Ohne Kamera: „Verbindungs-Link kopieren“ und am anderen Gerät einfügen. **Vor dem Entfernen vom Home-Bildschirm** immer erst Abgleich mit Schlüssel und Kennwort bereit – oder „Als Datei sichern“. Als Gast geht jetzt bis zu einem Arbeitstag. Und: ES-zen am Mac in Chrome als App installieren, dann zeigt „In App öffnen“ das Z.

## Prüfliste A412 für Enrico (wenn er Zeit hat)
1. Mac zeigt „QR-Code zum Verbinden“, iPhone (ES-zen vom Symbol) scannt ihn → nur Kennwort → alles da? Countdown 60 s sichtbar?
2. Gast-QR-Code am iPhone im Verbinden scannen → Hinweis „QR-Code für Gäste“, nichts passiert?
3. „Verbindungs-Link kopieren“ am Mac, am iPhone einfügen → geht auch ohne Kamera?
4. Als Gast: „Arbeitstag (10 Stunden)“ wählbar?

## Offen
- Eigene Produkte geräteweit statt je Profil (Frage), E12 Kurzbefehl am iPhone, Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A412, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.

## Lehren
- **246:** „Vom Home-Bildschirm entfernen und neu hinzufügen“ löscht auf iPhone/iPad den eigenen Speicher der App. Nie ohne vorherige Warnung empfehlen: nur mit eingerichtetem Abgleich (Schlüssel und Kennwort bereit), sonst vorher „Als Datei sichern“ – und die App sagt es selbst.
- **247:** `type="search"` löscht bei Esc zuerst den Inhalt – in Fenstern, die mit Esc schließen, `preventDefault` setzen, sonst geht das gemerkte Suchwort verloren.
- **248:** Wer etwas ausblendet, das den Fokus hatte, setzt den Fokus selbst an eine sinnvolle Stelle – sonst steht die Tastatur wieder am Seitenanfang.
- **249:** Zwei QR-Codes am selben Ort brauchen ein festes Kennzeichen im Inhalt (`#verbinden=` gegen `?gast`), eine eigene Überschrift und dürfen nie gleichzeitig offen sein – und der Leser prüft das Kennzeichen, nicht den Titel.
