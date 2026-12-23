# A483 – Übergabe E-Sources (Profilbild im Abgleich, Englisch repariert, O im Online-Symbol)

Stand: 23.12.2026 · Chat A483 · Nächster Chat: **A484 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Startanweisung für den neuen Chat
> Das ist Chat **A484 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann Lastenheft **F-286**, **F-278**, **F-80**, **F-07** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–440). **Online-Lauf zum letzten Commit prüfen (3537 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308; rund 4 Minuten, nicht länger als 60 Sekunden am Stück warten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A483 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282). **Git in der VM nur lesend** (`GIT_OPTIONAL_LOCKS=0`, Lehre 392).

## Auftrag A484
1. **A483 online prüfen:** „Version A483“, `?gast` mit Logo, `?gast&lang=en` und `?lang=en` starten, kleines O im E im Browser, kein O in der Kopfleiste der Desktop-App.
2. **Profilbild:** Enrico setzt es nach dem „cpo“ in der Desktop-App neu (Klick auf das „E“ neben dem Logo › „Bild wählen …“). Danach prüfen, ob es nach dem Abgleich bleibt, im Main Desk, in Desk 2 und auf einem zweiten Gerät.
3. **Chrome-App:** Enrico möchte sie löschen (23.12. 10:32). Vorher die erste tägliche Sicherung mit seinen Daten prüfen (24.12., „Dokumente/E-Sources Sicherungen“, Zugriff auf den Ordner nötig): rund 1,6 MB, 558 Notizen oder mehr, 67 Sources, 3 Bilder, 1 Tonaufnahme. Passt sie, freigeben. Das Häkchen zum Löschen der Daten bleibt aus.
4. **Monitore, nur mit Enrico:** Desk 2 auf dem C49 breiter als 1728 ziehen (nicht „Füllen“), einen dritten Desk auf den HP M27f legen, neu starten, dann einmal umstecken. Das Neustarten kann Claude im Hintergrund, Größe und Monitor ändert Enrico (Lehre 439).
5. **„Desk 2“:** Claude hat ihn in A482 zum Prüfen angelegt. Inzwischen liegt ES-zen darin. Fragen, ob er bleibt.
6. **Neu, F-286 (Enrico 23.12. 10:42):** Slots, Portale, Pads, Sheets und Tabs zwischen offenen Desks ziehen, auf mehreren Bildschirmen oder auf einem. Zuerst den technischen Weg prüfen, bei Grundsatzfragen ein Entscheidungs-Doc, dann bauen.
7. Am Ende: `python3 tools/live_project.py A484 <Datum>`, Übergabe A484, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geändert in A483
- **Profil im Abgleich (F-278, F-179):** `merge.ts` mit `mergeProfile`, `keepProfile`, `stampProfile`; `useGistSync.ts` nutzt `keepProfile` beim Holen. Je Feld gilt die spätere Änderung, ein entferntes Bild bleibt weg. Text im Profil-Dialog berichtigt (deutsch und englisch).
- **Englisch (Fehler aus A482):** `GUEST_TEXT` stand in `terms.ts` hinter der englischen Wortliste, dadurch startete E-Sources auf Englisch online nicht. Block steht jetzt am Ende.
- **Logos:** Feste Adressen (`/app-icon.svg`, `/send-icon.svg`, `/favicon.svg`) durch `BASE_URL` ersetzt.
- **Kleines O im E der Online-Fassung** (Enrico 10:38), neu `logo-app.svg` ohne O für die Desktop-App.
- **Startdatei der Desktop-App:** `touch` am Ende, damit der Finder das richtige Symbol zeigt. Fassung bleibt 1.3.1, neu bauen ist nicht nötig.
- `a483.test.ts` (9 Tests), `web/scripts/profilbild_pruefen.py`, `gast_pruefen.py` um vier Punkte erweitert, Lastenheft F-07, F-80, F-179, F-278, F-285, F-286 (neu), Lehren 435–440, Handbuch.

## Geprüft in A483
- **Online-Lauf zu `d02ba9a` (A482):** build und deploy „success“, 0 Anmerkungen. Briefkasten und „2 Aus ES-zen“ leer.
- **Profilbild:** Es fehlte schon in der Sicherung aus dem Browser von 09:01, also vor dem Umzug. Wann es verloren ging oder ob es dort je gesetzt war, ist nicht belegt. Der Fehler beim Zusammenführen kann es gelöscht haben.
- **Gast-Modus online (A482):** Anmeldung erscheint, kein Zugriff auf den Speicher des Browsers. Logo fehlte, Englisch blieb leer, beides behoben. Im Container danach 28 Punkte ohne Fehler.
- **Profilbild mit zwei Browsern und nachgestelltem Abgleich:** 9 Punkte ohne Fehler.
- **Hauptfenster:** −529/33, 1728 × 1084, nach zwei Neustarts ohne Berührung unverändert. Die App versetzt es nicht. Danach hat Claude es beim Prüfen versehentlich verkleinert und wieder auf volle Größe gesetzt, es liegt jetzt bei 0/33.
- **Desk 2** öffnet sich wieder auf dem C49.
- 3537 Tests grün, Typprüfung ohne Fehler.
- **Nicht geprüft:** „Version A482“ im Menü, „Als Gast öffnen …“ im Zahnrad und der QR-Code in der App; Gast-Modus mit echtem Schlüssel und in Safari; breites Fenster und dritter Monitor am Mac.

## Offen
- Prüflisten A379–A483, P9 (76/75). Sonst wie in A482 unter „Offen“.
- **Andere Felder ohne eigenes Zusammenführen** (z. B. eigene Vorlagen, Layouts, Spaces, Timer-Regeln): Ändern zwei Geräte zugleich, gilt weiter die ganze neuere Seite (Lehre 437). Prüfen, welche davon eigene Inhalte tragen.
- In „Downloads“ liegen zwei Sicherungen vom 23.12. (09-01 und 09-23), unverschlüsselt. Erst löschen, wenn Punkt 3 erledigt ist.
- In `~/Projects/_to_delete/` liegen Dateien aus A476 bis A483 (können weg).

## Werkzeuge
Wie A482, dazu `web/scripts/profilbild_pruefen.py`.
