# A470 – Übergabe E-Sources (Ein älteres Fenster löscht Farbe und „Untersuchen“ nicht mehr)

Stand: 22.12.2026 · Chat A470 · Nächster Chat: **A471 E-Sources** · ein Commit nach Enricos „cpo“ (nur E-Sources, Portfolio unverändert)

## Startanweisung für den neuen Chat
> Das ist Chat **A471 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` („Farbe im Entwickler-Modus (E-Sources, A468)“ und Lehren 386–390) und Lastenheft F-200 („Gebaut A470“). **Online-Lauf zum letzten Commit prüfen (3448 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308; rund 3 Minuten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A470 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A471
1. **Rückmeldungen von Enrico zuerst.** Erweiterung: In A470 gefragt, welche Versionsnummer in `chrome://extensions` bei „E-Sources Untersuchen“ steht (1.0.0 oder 1.1.0). Immer nur den nächsten Schritt nennen und fragen, was er sieht (auf den Pfeil zum Neuladen, dann E-Sources neu laden, dann svgviewer.dev › „Element wählen“ und „Download SVG“).
2. **A470 online prüfen** (frisch laden, Lehre 357; ohne `?test`, vorher Arbeitsstand in `sessionStorage` sichern und danach zurückstellen): Rot wählen, „Untersuchen“ öffnen, 3 s warten: Rot bleibt, der Slot daneben ist gefüllt. Im eingebauten Browser war in A470 ein altes Fenster offen (`…/e-sources/index.html`); ist es noch da, ist das der echte Fall.
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A471, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A470
- **Online-Lauf zu `e755baf` (A469):** build „success“ 14:17:38 UTC, deploy „success“ 14:18:00 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- **A469 online** (eingebauter Browser, ohne `?test`, 1920 px, frisch geladen): alle zehn Farben mit den Pfeiltasten, Fokus bleibt am Rad; Rot, aus, neu geladen, wieder an: Rot; zweites Portal: ebenfalls Rot; Fehlerzeile in der Konsole mit Balken und Fläche, Warnung ohne. Ein Befund: Farbe und „Untersuchen“ gingen verloren, solange ein Fenster mit älterer Fassung offen war, behoben. Der Prüfstand im Browser ist zurückgestellt.
- **A470** im Container in Chromium, zwei Fenster mit gemeinsamem Speicher (alt = A466): Mit A469 wird Rot zu Grün und der Slot „Untersuchen“ leer; mit A470 bleiben beide, auch wenn danach weitergedreht wird. 3448 Tests grün, Typprüfung ohne Fehler.
- **Nicht geprüft:** A470 online, Farbrad mit einem echten Mausrad und mit dem Finger, Safari, iPhone, iPad, englische Oberfläche.

## Gebaut in A470
- **Kennung `_w` zählt mit** (`storage.ts`): `WRITER_REV` 2, `writerRev`, `TAB_SINCE`, `VIEW_SINCE`. Seit V348 war sie immer 1, darum galt jedes Fenster ab V348 als aktuell. `keepNewTabFields` behält jetzt genau die Felder, die die schreibende Fassung nicht kennen konnte, dazu die Farbe; gilt auch in `saveWorkspace`.
  - Von mir festgelegt: Es wird weiter nicht zurückgeschrieben (V348). Wird neu geladen, bevor hier etwas geändert wurde, kommt der Stand des alten Fensters.
- Handbuch, Lastenheft F-200, Lehre 390, `live_project.py A470 2026-12-22`, Tests `a470.test.ts` (5). Erweiterung unverändert (1.1.0).

## Prüfliste A470 für Enrico
Alle offenen E-Sources-Fenster einmal neu laden. Dann Portal › „</>“ › Farbe Rot › „Untersuchen“: Es bleibt rot, der Slot daneben zeigt den Baum. „Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Farbrad und Mausrad:** Ein einzelner Ruck von 100 px (nachgestellt) sprang von Rot auf Blau, also fünf Farben weiter. Das Band rollt mit dem Browser, das gilt für alle Umschalt-Räder. Ob es an Enricos Maus stört, ist nicht bekannt; nur auf seinen Wunsch ändern.
- Alles Weitere unverändert wie in A469 unter „Offen“ (Kopfleiste in hellen Retro-Designs, Lineal), Prüflisten jetzt A379–A470.

## Werkzeuge
Wie A469, dazu:
- **Zwei Fassungen gegeneinander:** `git worktree` mit dem alten Commit, beide mit `npx vite build --base /old/` bzw. `/neu/` in einen Ordner, ein `http.server` davor; gleiche Adresse heißt gemeinsamer Speicher. „Untersuchen“ braucht eine Seite vom selben Ursprung im Portal. Touren vorher über `esource.tour.offered.*` abschalten.
