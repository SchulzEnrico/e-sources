# A479 – Übergabe E-Sources (Desktop-App: fremde Seiten direkt im Portal, Start ohne Internet bestanden)

Stand: 23.12.2026 · Chat A479 · Nächster Chat: **A480 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Startanweisung für den neuen Chat
> Das ist Chat **A480 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann Lastenheft **F-80** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–419). **Online-Lauf zum letzten Commit prüfen (3488 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308; rund 4 Minuten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A479 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). **Git in der VM nur lesend** (`GIT_OPTIONAL_LOCKS=0`, Lehre 392).

## Auftrag A480
1. **Rückmeldungen von Enrico zuerst.**
2. **A479 online prüfen:** Menü zeigt „Version A479“. Im Browser bleibt bei gesperrten Seiten alles wie bisher, nur aus der Library öffnen sie sich gleich in einem neuen Fenster.
3. **Portale am Mac prüfen:** Die Datei „E-Sources bauen und öffnen“ baut Fassung 1.1.0 (`desktop/protokoll/bau.jsonl` zeigt den Lauf). Claude kann sie selbst im Finder starten und die App ansehen (Computernutzung, Freigabe je Chat: Finder, Terminal, `io.github.schulzenrico.e-sources`). Dann GitHub, ChatGPT und Google im Portal. Anmelden nur Enrico.
4. **Schritt 4 (Daten)**, sobald die Portale am Mac bestehen: F-80, Entscheidungen 3 bis 6, nicht noch einmal fragen. Übernahme einmal per Sicherung aus dem Browser, tägliche Sicherungsdatei in „Dokumente/E-Sources Sicherungen“ (die letzten 14), vor dem Umzug Abgleich mit zwei Geräten prüfen (F-278). Danach führt auch der Launcher der Online-Version keine gesperrten Sources mehr auf (Entscheidung 11).
5. Am Ende: `python3 tools/live_project.py A480 <Datum>`, `web/src/workspace/version.ts`, Übergabe A480, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geändert in A479
- **Fremde Seiten im Portal (F-80, Schritt 3, Fassung 1.1.0):** neu `web/src/workspace/webPage.ts` (einzige Stelle mit `<webview>`) und `components/WebPage.tsx`; eingebaut in `PanelFrame.tsx` und `KeptFrame.tsx`. Eigener Verlauf je Seite, echte Adresse und Titel, neue Fenster als Tab, Meldung ohne Verbindung, „Im Browser öffnen“, „Überall abmelden“, Entwicklerwerkzeuge statt Erweiterung.
- **Hülle:** Regeln für fremde Seiten, getrennter Speicher `persist:portale`, Rechtsklick auf Links, Rückfrage bei ungespeicherten Eingaben, Cookies werden vor dem Beenden abgelegt.
- **Im Browser:** Gesperrte Seiten aus der Library öffnen sich gleich in einem neuen Fenster (Entscheidung 11).
- **Begrüßung (Bild Enrico 07:34):** Text stößt nicht mehr an die Knöpfe, „nur auf diesem Gerät“ statt „in diesem Browser“.
- `a479.test.ts` (9 Tests), `desktop/pruefen/portale.mjs`, Lastenheft F-80, Lehren 416–419, Handbuch Kapitel 11.

## Geprüft in A479
- **Online-Lauf zu `80cbdd8` (A478):** build und deploy „success“, 0 Anmerkungen. Briefkasten und „2 Aus ES-zen“ leer. „Version A478“ im Menü, Portfolio lädt `style.css?v=20261223c`, Hover bei EN, E, Z und Menü gleich.
- **Grundgerüst am Mac:** gebaut 07:26, startet, startet auch ohne WLAN (Enrico, 07:32).
- **Portale** unter Linux mit nachgestellten Seiten: `portale.mjs` und `app.mjs` ohne Fehler. 3488 Tests grün, Typprüfung ohne Fehler, E-Sources gebaut.
- **Nicht geprüft:** echte Seiten (GitHub, ChatGPT, Google) in der neuen Fassung, die Mac-App mit Fassung 1.1.0, die Rückfrage bei ungespeicherten Eingaben, der Rechtsklick, das Begrüßungsfenster am Bild.

## Prüfliste A479 für Enrico
1. Nach dem cpo rund 5 Minuten warten, dann „E-Sources bauen und öffnen“ doppelklicken (vorher die App mit Cmd+Q beenden).
2. Unten im Rad „Sources“ wählen, in einem Portal `github.com` öffnen, einem Link folgen, Zurück und Vor.
3. Bei GitHub anmelden, App beenden und wieder öffnen: noch angemeldet?

## Offen
- Prüflisten A379–A478, P9 (76/75). Sonst wie in A467 unter „Offen“.
- **Aus Schritt 3:** freiwillige Abfrage beim Start (Entscheidung 10); Anmeldefenster, die mit der öffnenden Seite sprechen müssen, werden ein Tab und können dort scheitern; Anmeldungen liegen im Speicher der App unverschlüsselt.
- **Probe:** Enrico hat „E-Sources Probe“ aus `desktop/build` entfernt. Der Ordner `~/Library/Application Support/E-Sources Probe` mit den Anmeldungen der Probe muss noch weg (nur Enrico). Danach können `desktop/app/`, `Probe bauen und öffnen.command` und `pruefen/pruefen.mjs` entfallen, `a479.test.ts` braucht sie nicht.
- Enrico arbeitet bis nach Schritt 4 in der Chrome-App weiter, die Desktop-App ist leer.
- In `~/Projects/_to_delete/` liegen `A479_stand.tgz`, `A479_neu.tgz` und die Dateien aus A476 bis A478 (können weg).

## Werkzeuge
Wie A478. Desktop-App im Container: `npm ci` in `desktop/`, danach `node node_modules/electron/install.js`, dann die beiden Prüfungen aus `desktop/LIESMICH.md`.
