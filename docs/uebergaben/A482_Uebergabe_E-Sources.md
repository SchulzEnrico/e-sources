# A482 – Übergabe E-Sources (Umzug in die Desktop-App abgeschlossen, Gast-Modus)

Stand: 23.12.2026 · Chat A482 · Nächster Chat: **A483 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Startanweisung für den neuen Chat
> Das ist Chat **A483 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann Lastenheft **F-285**, **F-80**, **F-07** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–434). **Online-Lauf zum letzten Commit prüfen (3528 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308; rund 4 Minuten, nicht länger als 60 Sekunden am Stück warten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A482 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282). **Git in der VM nur lesend** (`GIT_OPTIONAL_LOCKS=0`, Lehre 392).

## Auftrag A483
1. **Zuerst, Enrico 23.12. 09:50 „Da ist mein Bild nicht drin“:** In der Desktop-App zeigt die Kopfleiste statt seines Profilbilds nur ein „E“ (Bild von Desk 2, im Main Desk ebenso). Ursache noch nicht untersucht. Bekannt: Die geladene Sicherung enthielt 3 Bilder, das Portal ES-zen zeigt sein Foto. Klären, wo das Profilbild von E-Sources liegt, ob es in „Alles sichern“ und im Abgleich fehlt oder im Browser nie gesetzt war. Die Lösung muss für jedes Gerät gelten.
2. **A482 online prüfen:** „Version A482“ im Menü, `?gast` zeigt die Anmeldung, Zahnrad › Daten & Geräte › „Als Gast öffnen …“, QR-Code im Fenster „Abgleich zwischen Geräten“ in der App. Einmal mit echtem Schlüssel anmelden kann nur Enrico, dazu Safari.
3. **Monitore zu Ende prüfen (Fassung 1.3.1):**
   - Das Hauptfenster lag nach drei Neustarts verschieden: 0/33, −480/102, 9/41, immer 1728 × 1084. Ungeklärt, ob Enrico es verschoben hat oder die App es versetzt. Zuerst ohne Berührung zweimal neu starten und vergleichen.
   - Ein Fenster mit eigener Breite über 1728 auf dem C49 (nicht „Füllen“), dritter Desk auf dem HP M27f, Umstecken (macht Enrico).
4. **„Desk 2“ hat Claude für die Prüfung angelegt**, er ist leer. Nach der Prüfung Enrico fragen, ob er ihn behält.
5. Am Ende: `python3 tools/live_project.py A483 <Datum>`, Übergabe A483, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geändert in A482
- **Gast-Modus (F-285):** `web/src/workspace/guestMode.ts` (Speichertausch), `guest.ts` (Sitzung, Abmelden, Dateien), `components/Guest.tsx` (Anmeldung, Gast-Leiste, Seite nach dem Abmelden, QR-Code). Weichen in `main.tsx`, `App.tsx`, `Sync.tsx`, `useWindows.ts`, `useGistSync.ts`, `transfer.ts`, `lang.ts`, `launcher.ts`, `zenWindow.ts`, `ZenFloat.tsx`, `PanelFrame.tsx` und den vier Dateispeichern.
- **Desktop-App 1.3.1 (F-07):** Ein Desk behält auf einem Monitor, der breiter als der Hauptbildschirm ist, seine Breite.
- **Text zum Abgleich:** gesendet wird nach 5 Sekunden, nicht nach 30.
- `a482.test.ts` (11 Tests), `web/scripts/gast_pruefen.py`, Lastenheft F-07, F-80, F-285, Lehren 431–434, Handbuch Kapitel 11, Hilfe deutsch und englisch.

## Geprüft in A482
- **Online-Lauf zu `71a4486` (A481):** build und deploy „success“, 0 Anmerkungen. Briefkasten und „2 Aus ES-zen“ leer.
- **A481 online:** „Version A481“, Anfasser im Kreuz ändert alle vier Portale, gesperrte Source (GitHub) steht von selbst im Launcher.
- **Umzug:** Browser und App zählen gleich: 558 Notizen, 67 Sources, 3 Bilder, 0 Dokumente, 1 Tonaufnahme, 0 Handschriften. „Alles sichern“ aus der App: 1,6 MB. Abgleich 09:33 und ES-zen verbunden (Enrico). Nach dem Abgleich nicht noch einmal gezählt.
- **Tägliche Sicherung:** Die von heute (09:23, 296 KB) enthält noch die Testdaten, sie entstand direkt vor dem Laden. Die erste mit Enricos Daten kommt am 24.12.
- **Gast-Modus im Container** (Chromium, GitHub nachgestellt, offenes E-Sources des Besitzers daneben): 24 Punkte ohne Fehler. Speicher des Rechners vorher und nachher gleich, Schlüssel nirgends.
- **Fassung 1.3.1 am Mac:** gebaut, Daten erhalten, Desk 2 kommt gefüllt (3840 × 1050) auf den C49 zurück.
- 3528 Tests grün, Typprüfung ohne Fehler.
- **Nicht geprüft:** Gast-Modus online, mit echtem Schlüssel, in Safari und Firefox; englische Gast-Seiten nur als Text; neue Bilder als Gast (Meldung).

## Offen
- Prüflisten A379–A482, P9 (76/75). Sonst wie in A467 unter „Offen“.
- **Aus Schritt 3:** freiwillige Abfrage beim Start (Entscheidung 10); Anmeldefenster, die mit der öffnenden Seite sprechen müssen; Anmeldungen liegen im Speicher der App unverschlüsselt.
- **Aus Schritt 5:** ein Desk über mehrere Bildschirme (F-07, erster Halbsatz).
- **„Alles sichern“ in der App** meldet „Gesichert“, bevor der Sichern-Dialog bestätigt ist.
- **Probe:** Den Ordner `~/Library/Application Support/E-Sources Probe` löscht Enrico selbst. Danach können `desktop/app/`, `Probe bauen und öffnen.command` und `pruefen/pruefen.mjs` entfallen.
- In „Downloads“ liegen zwei Sicherungen vom 23.12. (09-01 und 09-23), unverschlüsselt. Enrico kann sie löschen, wenn alles passt.
- In `~/Projects/_to_delete/` liegen Dateien aus A476 bis A482 (können weg).

## Werkzeuge
Wie A481, dazu `web/scripts/gast_pruefen.py`. Gebaut und getestet im Arbeitsbereich in einem frischen Klon von GitHub, danach auf den Mac gelegt.
