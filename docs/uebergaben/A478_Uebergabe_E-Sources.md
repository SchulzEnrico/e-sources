# A478 – Übergabe E-Sources (Fenster bleiben über der Bildschirmtastatur, Hover im Portfolio einheitlich, A477 online geprüft)

Stand: 23.12.2026 · Chat A478 · Nächster Chat: **A479 E-Sources** · **zwei Repos** nach Enricos „cpo“: E-Sources und Portfolio

## Startanweisung für den neuen Chat
> Das ist Chat **A479 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann Lastenheft **F-80** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–415). **Online-Lauf zum letzten Commit prüfen (3479 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308; rund 4 Minuten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A478 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). **Git in der VM nur lesend** (`GIT_OPTIONAL_LOCKS=0`, Lehre 392).

## Auftrag A479
1. **Rückmeldungen von Enrico zuerst**, vor allem zur Tastatur auf dem iPhone.
2. **Grundgerüst am Mac:** `desktop/protokoll/bau.jsonl` lesen. Fehlt sie, wurde „E-Sources bauen und öffnen“ noch nicht ausgeführt: Enrico um genau diesen einen Schritt bitten, danach den Start ohne Internet prüfen.
3. **A478 online prüfen:** Menü zeigt „Version A478“, Portfolio lädt `style.css?v=20261223c`, Hover in der Kopfleiste bei EN, E, Z und Menü gleich.
4. **Schritt 3 der Desktop-App (Portale)**, sobald die App am Mac ohne Internet startet: fremde Seiten je als eigener kleiner Browser im Portal (F-80, Entscheidungen 2, 10 und 11, nicht noch einmal fragen). Vorlage: Regeln für fremde Seiten in `desktop/app/main.js`, `neueSeite()` in `desktop/app/probe.js`, Lehren 400–403. Eingebaut wird es in `PanelFrame.tsx` (iframe je Tab, `isBlocked` entfällt in der App) und `KeptFrame.tsx` (feste Ablage der Main Stage); `frameHistory.ts` zählt heute die Schritte und wird in der App durch Zurück/Vor des Bausteins ersetzt. Der Baustein steht nur an einer Stelle im Code. Danach Fassung in `package.json` und `DESKTOP_VERSION` erhöhen.
5. Am Ende: `python3 tools/live_project.py A479 <Datum>`, Übergabe A479, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geändert in A478
- **Bildschirmtastatur (Enrico 07:03, zwei Bilder aus ES-zen):** neu `web/src/workspace/keyboard.ts`, gestartet in beiden Apps. Bei offener Tastatur liegt jedes Fenster im sichtbaren Bereich darüber; Kopf, Feld und Hauptknopf sind gleichzeitig zu sehen. Suche: Das Feld steht oben. Hauptknopf ohne Fußleiste bleibt unten stehen (`data-kb-go`). Regeln in `zen.css` und `App.css`, jeweils am Ende (A478).
- **Portfolio (Enrico 06:58, zwei Bilder):** Hover von E, Z und Sprachwahl wie beim Menü-Knopf (derselbe Ring, derselbe Schein), `style.css?v=20261223c`.
- `a478.test.ts` (4 Tests), Lastenheft F-80 und F-282, Lehren 412–415, Handbuch Kapitel 15 und Verlauf.

## Geprüft in A478
- **Online-Lauf zu `10dd95e` (A477):** build „success“ 05:58:09 UTC, deploy „success“ 05:58:44 UTC, 0 Anmerkungen. Briefkasten und „2 Aus ES-zen“ leer.
- **A477 online** im eingebauten Browser, Design „Dunkel“: „Version A477“ im Menü, Rahmen der Knopfleisten in E-Sources, ES-zen (zwei Knöpfe, ohne Profil) und Portfolio laufen durch.
- **Dienst nur in der App:** `sw.js` ist online, für E-Sources ist kein Dienst eingerichtet. Der eingebaute Browser richtet aber gar keine Dienste ein (Lehre 414), darum zählt der veröffentlichte Code: Er richtet ihn nur mit der Kennung der App ein. In Chrome oder Safari nicht nachgesehen.
- **Tastatur** im Container mit nachgestellter Tastatur, 402 × 874 und 1024 × 1366: Suche, Eintragen (Notiz und Menge), Eigenes Produkt, Gericht, Liste, Strichcode, Nährwerte, Feedback; in E-Sources (402 × 874) Feedback und Hilfe.
- **Hover** im eingebauten Browser an der Online-Seite mit den neuen Regeln.
- 3479 Tests grün, Typprüfung ohne Fehler, beide Apps gebaut.
- **Nicht geprüft:** echtes iPhone und iPad (dort liegt über der Tastatur noch die Leiste mit Pfeilen und Haken), die übrigen Fenster von E-Sources, die Desktop-App am Mac.

## Prüfliste A478 für Enrico
1. iPhone, ES-zen: Suche öffnen und tippen. Das Feld steht oben, Treffer darunter.
2. iPhone, ES-zen: Kachel antippen, Notiz schreiben. „Eintragen“ steht über der Tastatur und lässt sich direkt antippen.
3. „E-Sources bauen und öffnen“ doppelklicken, dann beenden, WLAN aus, wieder öffnen.
4. Portfolio: Hover in der Kopfleiste.

## Offen
- Prüflisten A379–A477, P9 (76/75). Sonst wie in A467 unter „Offen“.
- Nach Schritt 3 mit Enrico klären, ob „E-Sources Probe“ weg kann (Anmeldungen liegen dort unverschlüsselt).
- In `~/Projects/_to_delete/` liegen `A478_web.tgz`, `A478_test.tgz` und die Dateien aus A476 und A477 (können weg).

## Werkzeuge
Wie A477, dazu Tastatur nachstellen: Lehre 415.
