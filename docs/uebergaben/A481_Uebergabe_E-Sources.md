# A481 – Übergabe E-Sources (Desktop-App: mehrere Monitore, gesperrte Seiten von selbst im Launcher, Anfasser im Kreuz)

Stand: 23.12.2026 · Chat A481 · Nächster Chat: **A482 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Startanweisung für den neuen Chat
> Das ist Chat **A482 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann Lastenheft **F-80**, **F-07** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–430). **Online-Lauf zum letzten Commit prüfen (3517 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308; rund 4 Minuten, nicht länger als 60 Sekunden am Stück warten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A481 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282). **Git in der VM nur lesend** (`GIT_OPTIONAL_LOCKS=0`, Lehre 392).

## Auftrag A482
Was davon in A481 nach dem cpo noch erledigt wurde, steht im Begrüßungstext.
1. **Rückmeldungen von Enrico zuerst.**
2. **A481 online prüfen:** „Version A481“ im Menü, Anfasser im Kreuz ändert alle vier Portale, Launcher zeigt gesperrte Sources.
3. **Umzug abschließen:** Sicherung aus dem Browser liegt vor („E-Sources 2026-12-23 09-01.zip“, 1.551 KB). In der App „Aus Datei laden …“, Zahlen vergleichen, dann verbindet **Enrico** den Abgleich mit seinem Schlüssel und ES-zen über „Neues Gerät verbinden“. Größe der ersten Sicherung mit echten Daten nennen (14 Stück bleiben).
4. **Fassung 1.3.0 bauen** (Cmd+Q, „E-Sources bauen und öffnen“; Freigabe je Chat: Finder, Terminal, `io.github.schulzenrico.e-sources`) und **mit Enricos drei Monitoren prüfen** (Retina, HP M27f, C49J89x, zeitweise iPad): Desks verteilen, Cmd+Q, neu starten; Monitor ab- und anstecken macht Enrico.
5. **Schritt 6: Gast-Modus** (F-285).
6. Am Ende: `python3 tools/live_project.py A482 <Datum>`, Übergabe A482, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geändert in A481
- **Entscheidung 11 geändert (Enrico 08:57):** Die Online-Version zeigt gesperrte Sources **weiter** im Launcher, von selbst. In der App liegen sie nur in der Library und öffnen im Portal.
- **F-43 automatisch:** Die Hülle liest aus der Antwort einer Seite, ob sie das Einbetten verbietet (`desktop/e-sources/sperre.js`), die Oberfläche merkt die Domain (`learnBarred`, `whenBarred`). Eine eigene Wahl geht vor.
- **Abgleich (F-278):** Sources und Kategorien werden je Eintrag zusammengeführt, die Merkliste gesperrter Seiten vereinigt. Vorher kam die ganze Library von der neueren Seite.
- **Schritt 5, mehrere Monitore (F-07, Fassung 1.3.0):** `desktop/e-sources/lagen.js`, `main.js` (`zeigeDesk`, `bildschirmeNeu`), Zugriff `deskZeigen`, `openAppWindow` nutzt ihn.
- **Anfasser im Kreuz (F-02, Enrico 09:00):** `resizeCross` in `tree.ts`, im Source Desk und in Notes & Tasks.
- **„Neu laden“** im App-Menü wirkt auch, wenn die App nicht vorn ist.
- `a481.test.ts` (16 Tests), `desktop/pruefen/fenster.mjs`, Lastenheft F-02, F-07, F-43, F-80, F-278, Lehren 425–430, Handbuch Kapitel 2 und 11, Hilfe deutsch und englisch.

## Geprüft in A481
- **Online-Lauf zu `9a493e5` (A480):** build und deploy „success“, 0 Anmerkungen. Briefkasten und „2 Aus ES-zen“ leer.
- **A480 online:** „Version A480“, Glasknöpfe der Portal-Leiste in Hell und Dunkel, Klasse für orange Übungsnamen veröffentlicht und wirksam (an Probe-Elementen, nicht im Fenster „Plan ändern“).
- **Fassung 1.2.0 am Mac:** gebaut, geöffnet, Anmeldungen bei GitHub und Google erhalten. Erste tägliche Sicherung 23.12. 08:57, 296 KB, noch mit Testdaten.
- **Fassung 1.3.0 unter Linux:** `app.mjs`, `portale.mjs`, `sicherung.mjs`, `fenster.mjs` ohne Fehler. Anfasser mit nachgestellter Maus in der App gezogen, gerades und versetztes Kreuz.
- 3517 Tests grün, Typprüfung ohne Fehler.
- **Nicht geprüft:** Fassung 1.3.0 am Mac und mit mehreren Monitoren, Umstecken, Vollbild-Fenster; der Umzug mit Enricos Daten; der geänderte Abgleich mit echten Geräten.

## Offen
- Prüflisten A379–A481, P9 (76/75). Sonst wie in A467 unter „Offen“.
- **Aus Schritt 3:** freiwillige Abfrage beim Start (Entscheidung 10); Anmeldefenster, die mit der öffnenden Seite sprechen müssen; Anmeldungen liegen im Speicher der App unverschlüsselt.
- **Aus Schritt 5:** ein Desk über mehrere Bildschirme (F-07, erster Halbsatz).
- **Erkennung gesperrter Seiten:** gilt ab dem ersten Öffnen in der App. Lesezeichen, die dort nie geöffnet wurden, kennt online nur die feste Liste.
- **Probe:** Den Ordner `~/Library/Application Support/E-Sources Probe` löscht Enrico selbst. Danach können `desktop/app/`, `Probe bauen und öffnen.command` und `pruefen/pruefen.mjs` entfallen.
- Pads haben ihre eigenen Knöpfe behalten.
- In `~/Projects/_to_delete/` liegen die Dateien aus A476 bis A480 (können weg).

## Werkzeuge
Wie A480, dazu `fenster.mjs` (Aufruf in `desktop/LIESMICH.md`). Gebaut und getestet im Arbeitsbereich in einem frischen Klon von GitHub, danach auf den Mac gelegt.
