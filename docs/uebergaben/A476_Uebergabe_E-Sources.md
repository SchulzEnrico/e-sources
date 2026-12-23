# A476 – Übergabe E-Sources (Probe der Desktop-App gebaut, runde Form nur noch an Knöpfen, Kopf von ES-zen wie E-Sources, Knopfleisten)

Stand: 23.12.2026 · Chat A476 · Nächster Chat: **A477 E-Sources** · **zwei Repos** nach Enricos „cpo“: E-Sources und Portfolio

## Startanweisung für den neuen Chat
> Das ist Chat **A477 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann Lastenheft **F-80** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 392–407). **Online-Lauf zum letzten Commit prüfen (3468 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308; rund 4 Minuten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A476 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). **Git in der VM nur lesend** (`GIT_OPTIONAL_LOCKS=0`, Lehre 392).

## Auftrag A477
1. **Rückmeldungen von Enrico zuerst.**
2. **Ergebnis der Probe lesen:** `desktop/protokoll/protokoll.jsonl` (nur auf Enricos Mac). `start` mit `"github":true` heißt: Die Anmeldung blieb nach dem Neustart erhalten. Zeilen mit `accounts.google.com/v3/signin/rejected` heißen: Google lehnt ab, wie erwartet.
3. **A476 online prüfen** (`?test=slot`, frisch laden, Lehre 357): Portal über „Portal-Optionen“ › „Jetzt pausieren“: Fläche eckig, kein Schein beim Hover. Menü zeigt „Version A476“. ES-zen: Kopf oben bündig, unten rund, auch beim Scrollen. Knopfleisten in Portal, Pad, Kopfleiste und ES-zen, alle Knöpfe eines Kopfs gleich hoch. Portfolio: E und Z als Leiste, Handybreite.
4. **Schritt 2 der Desktop-App (Grundgerüst)**, sobald die GitHub-Anmeldung erhalten bleibt: E-Sources startet als App und auch ohne Internet (F-80, Entscheidungen 1, 7 und 12). Bleibt sie nicht erhalten: Ursache suchen, erst danach Entscheidung 2 neu mit Enrico.
5. Am Ende: `python3 tools/live_project.py A477 <Datum>`, Übergabe A477, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Probe: Stand der Prüfpunkte (23.12.2026, Enricos Mac, macOS 27.3, Electron 45.8.2)
| Punkt | Ergebnis |
| --- | --- |
| GitHub und ChatGPT laden im Portal | bestanden, beide Antwort 200 |
| Menü und Pad über den Seiten | bestanden; Pad mit den Pfeiltasten bewegt. Ziehen mit der Maus nur im Container geprüft, auf dem Mac offen |
| Zurück und Vor je Portal | bestanden (GitHub-Anmeldung › Datenschutz und zurück) |
| Neues Fenster wird ein Tab | bestanden („Hilfe“ bei Google) |
| Tab in die Seite und heraus | auf dem Mac vorwärts bestanden, Umschalt+Tab nur im Container |
| Erster Start ohne Warnung | bestanden |
| Anmeldung bei GitHub bleibt nach Neustart | **offen, Enrico**; im Container mit Testseite bestanden |
| Google-Anmeldung | **offen, Enrico**; die Anmeldeseite lädt |

## Geändert in A476
- **Neu `desktop/`:** Probe-App, Startdatei `Probe bauen und öffnen.command`, Prüfung `pruefen/pruefen.mjs` (17 Punkte an nachgestellten gesperrten Seiten). `build/`, `node_modules/` und `protokoll/` stehen in `.gitignore`.
- **Runde Form (Enrico 23.12., 05:03 und 05:19, mit Bild des pausierten Portals):** Regel aus V93 in `App.css` eingegrenzt, rund 45 Flächen, Karten und Zeilen ausgenommen; Radius 20px statt 999px. Pausiertes Portal eckig und ohne Schein. Test `a476.test.ts` (12, zusammen mit dem Kopf von ES-zen).
- **Kopf von ES-zen (Enrico 23.12., 05:26, mit Bild):** gleiche Form und Lage wie die Leiste von E-Sources (x 8 px, y 0, unten 16 px rund). `<header>` vor `<main className="pad">` in `App.tsx` und `Guest.tsx`, `data-stuck` entfallen, Abstand für Uhrzeit und Akku am iPhone liegt jetzt im Kopf selbst.
- Lastenheft F-80, F-219 und F-282, Lehren 399–407, README, `live_project.py A476 2026-12-23`. Handbuch: Absatz „Knopfleisten“. Die Probe steht dort nicht, sie ist kein Teil von E-Sources.
- **Knopfleisten (Enrico 05:34–05:51, mit Bildern):** Einteilung in F-219. Hülle `kbar`; Pad-Kopf und View-Rad ohne Hülle über Nachbarregeln. Höhen je Kopf gleich (30, 24, 28 px). Symbole mittig (`y` in `icons.ts`).
- **Behoben:** Offene Portal-Leiste zitterte nach dem Einschalten des Entwickler-Modus (`marked` in `Overflow.tsx`, Lehre 405). Der Fehler war älter als A476.
- **Portfolio (eigenes Repo):** E und Z als Leiste `bar-apps` in `index.html` und `en/index.html`, Form 12 px wie bisher, `style.css?v=20261223a`.

## Geprüft in A476
- **Online-Lauf zu `a0bef2e` (A475):** build „success“ 18:24:52 UTC, deploy „success“ 18:25:11 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- Pausiertes Portal im Container in „Dunkel“ in Ruhe, Hover und Fokus angesehen. Bei den übrigen rund 45 Stellen den Radius gemessen, nicht jede einzeln angesehen. 3468 Tests grün, Typprüfung ohne Fehler, beide Apps gebaut.
- ES-zen in Chromium bei 320, 390, 420 und 1440 px gemessen, hell und dunkel sowie die Gast-Seite angesehen.
- Knopfleisten: Kopfleiste bei 430, 820, 1200 und 2560 px in „Dunkel“, bei 1200 px auch „Hell“ und „Windows XP“; Portal- und Pad-Kopf in „Dunkel“, Portal auch in „Hell“, „Windows XP“ und im Entwickler-Modus. Portfolio bei 340, 390 und 1300 px. Der Abgleich-Knopf war im Test nur nachgestellt.
- **Nicht geprüft:** A476 online, Leisten in den übrigen Retro-Designs, senkrechter Überlauf des Portal-Kopfs am Handy, der Kopf von ES-zen am iPhone als App (Bereich unter Uhrzeit und Akku), Safari, iPhone, iPad, englische Oberfläche.

## Für Schritt 2 und 3 wichtig
- `main.js` der Probe enthält die Regeln für fremde Seiten (Rechte, neue Fenster, kein Preload, eigener Speicher `persist:portale`) und kann übernommen werden.
- Die Cookies der Portale liegen unverschlüsselt im Speicher der App auf dem Mac (Standard von Electron). Vor Schritt 4 entscheiden, ob sie verschlüsselt werden; dann kann der Mac nach jedem Neubau nach dem Schlüsselbund fragen.
- Anmeldefenster anderer Seiten (`window.open` mit Größe) werden in der Probe ebenfalls Tabs. „Mit … anmelden“ über so ein Fenster ist nicht geprüft.

## Prüfliste A476 für Enrico
1. In der Probe bei GitHub anmelden, mit Cmd+Q beenden, `build/E-Sources Probe.app` wieder öffnen: Die Prüfliste zeigt „erhalten geblieben“.
2. Prüfliste mit der Maus über alle drei Portale ziehen.
3. Google-Anmeldung einmal versuchen.
4. Nach dem cpo: E-Sources neu laden, ein Portal pausieren – eckige Fläche.
5. ES-zen am iPhone öffnen: Der Kopf reicht bis unter Uhrzeit und Akku, unten runde Ecken.

## Offen
- Prüflisten A379–A476, P9 (76/75). Sonst wie in A467 unter „Offen“.
- In `~/Projects/_to_delete/` liegen `A476_desktop.tgz`, `A476_pf.tgz` und `A476.patch` (Zwischendateien, können weg).

## Werkzeuge
Wie A475, dazu:
- **Probe im Container prüfen:** `desktop/` mit `npm ci` und `node node_modules/electron/install.js`, dann `xvfb-run -a -s "-screen 0 1600x1000x24" node pruefen/pruefen.mjs <Ordner>`. GitHub, ChatGPT und Google sind dort nicht erreichbar.
- **Auf dem Mac:** Startdatei im Finder doppelklicken; App und Finder über die Hintergrund-Werkzeuge der Computer-Steuerung bedienen (`io.github.schulzenrico.e-sources.probe`). Ziehen mit der Maus kommt dort im Hintergrund nicht verlässlich an.
- **Zwei Stände abgleichen:** `git clone` vom öffentlichen Repo im Container, geänderte Dateien mit `device_commit_files` zurück (vorher einmal laden, `expectedMtimeMs`).
