# A480 – Übergabe E-Sources (Desktop-App: Daten übernehmen und täglich sichern, Glasknöpfe im Portal)

Stand: 23.12.2026 · Chat A480 · Nächster Chat: **A481 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Startanweisung für den neuen Chat
> Das ist Chat **A481 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann Lastenheft **F-80** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–424). **Online-Lauf zum letzten Commit prüfen (3501 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308; rund 4 Minuten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A480 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). **Git in der VM nur lesend** (`GIT_OPTIONAL_LOCKS=0`, Lehre 392).

## Auftrag A481
1. **Rückmeldungen von Enrico zuerst.**
2. **A480 online prüfen:** Menü zeigt „Version A480“, Glasknöpfe in der Portal-Leiste (Hell und Dunkel), in ES-zen Übungsnamen orange in „Plan ändern“.
3. **Fassung 1.2.0 bauen** (App mit Cmd+Q beenden, „E-Sources bauen und öffnen“, Claude kann das selbst, Freigabe je Chat: Finder, Terminal, `io.github.schulzenrico.e-sources`; Lehre 423). Menü: „Desktop-App, Fassung 1.2.0“.
4. **Umzug mit Enrico:** In seiner Chrome-App Zahnrad › Daten & Geräte › „Alles sichern“, in der Desktop-App „Aus Datei laden …“. Zahlen in der Rückfrage mit dem Browser vergleichen. Danach verbindet **Enrico** den Abgleich in der App mit seinem Schlüssel, ES-zen über „Neues Gerät verbinden“. Die erste tägliche Sicherung in „Dokumente/E-Sources Sicherungen“ prüfen (der Mac fragt einmal nach „Dokumente“) und ihre Größe nennen: 14 Stück davon liegen dort auf Dauer.
5. **Nach dem Umzug (Entscheidung 11):** Der Launcher der Online-Version führt keine gesperrten Sources mehr auf (`inLauncher` in `web/src/workspace/launcher.ts`).
6. Danach **Schritt 5: mehrere Monitore** (F-07): Desks öffnen sich wieder auf dem richtigen Bildschirm. Dann Schritt 6, Gast-Modus (F-285).
7. Am Ende: `python3 tools/live_project.py A481 <Datum>`, Übergabe A481, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geändert in A480
- **Alles sichern (F-80, Schritt 4):** neu `web/src/workspace/fullBackup.ts`. ZIP mit Arbeitsfläche, Bildern, Dokumenten, Ton, Handschrift, Einstellungen; ohne Schlüssel und ohne ES-zen. „Aus Datei laden …“ nimmt sie an, prüft zuerst alles, fragt mit Umfang nach.
- **Tägliche Sicherung (Fassung 1.2.0):** neu `web/src/workspace/dailyBackup.ts`, Hülle `desktop/e-sources/main.js` und `preload.js` (sechs Zugriffe `sicherung…`). Letzte 14, nur eigene Dateien. Vor dem Laden sichert die App ihren bisherigen Stand.
- **Abgleich:** Die App heißt „Mac (Desktop-App)“, damit sie sich vom Browser auf demselben Mac unterscheidet.
- **Portale (Enrico 08:20):** Knöpfe in der Portal-Leiste und im leeren Portal im schwarzen Glas der Kopfleiste, nur Dunkel und Hell. „Stage“ bleibt helles Glas (V160).
- **ES-zen (Enrico 08:24):** Übungsnamen überall orange, Klasse `exn`.
- `a480.test.ts` (13 Tests), `desktop/pruefen/sicherung.mjs`, Lastenheft F-80, F-219, F-278, Lehren 420–424, Handbuch Kapitel 11, Hilfe.

## Geprüft in A480
- **Online-Lauf zu `5ed45df` (A479):** build und deploy „success“, 0 Anmerkungen. Briefkasten und „2 Aus ES-zen“ leer. „Version A479“ im Menü.
- **Portale am Mac (Fassung 1.1.0):** GitHub, ChatGPT und Google-Anmeldeseite laden. Enrico bei GitHub angemeldet, nach Beenden und Neustart noch angemeldet.
- **Schritt 4** mit der echten App unter Linux: tägliche Sicherung, Aufräumen, beschädigte Datei, Laden auf leerem Gerät Byte für Byte gleich (`sicherung.mjs`). `app.mjs` und `portale.mjs` ohne Fehler.
- **Zwei Geräte (F-278)** an einem nachgestellten Gist: Umzug, Änderungen auf beiden Seiten vor und nach dem Verbinden, nichts fehlt, nichts doppelt.
- 3501 Tests grün, Typprüfung ohne Fehler.
- **Nicht geprüft:** Fassung 1.2.0 am Mac, der Umzug mit Enricos echten Daten und deren Größe, Anmelden bei Google und ChatGPT, Links und Zurück/Vor am Mac, Rückfrage bei ungespeicherten Eingaben, Rechtsklick.

## Offen
- Prüflisten A379–A479, P9 (76/75). Sonst wie in A467 unter „Offen“.
- **Aus Schritt 3:** freiwillige Abfrage beim Start (Entscheidung 10); Anmeldefenster, die mit der öffnenden Seite sprechen müssen; Anmeldungen liegen im Speicher der App unverschlüsselt.
- **Probe:** Den Ordner `~/Library/Application Support/E-Sources Probe` löscht Enrico selbst (Ort genannt in A480). Danach können `desktop/app/`, `Probe bauen und öffnen.command` und `pruefen/pruefen.mjs` entfallen.
- In der App liegen drei Testseiten in den Portalen (GitHub, ChatGPT, Google). Der Umzug ersetzt sie.
- Pads haben ihre eigenen Knöpfe behalten, Enrico nannte nur Slots und Portale.
- In `~/Projects/_to_delete/` liegen die Dateien aus A476 bis A480 (können weg).

## Werkzeuge
Wie A479, dazu `sicherung.mjs` (Aufruf in `desktop/LIESMICH.md`).
