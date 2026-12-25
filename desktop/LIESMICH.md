# Desktop-App (F-80)

**Bauen und starten:** Doppelklick auf `E-Sources bauen und öffnen.command`. Die fertige App liegt danach in `build/`. Neu bauen ist nur nötig, wenn das Zahnrad-Menü von E-Sources eine neue Fassung der Desktop-App meldet; E-Sources selbst kommt immer aktuell aus dem Netz.

**Download (A520):** Bei jedem Push baut GitHub die Windows-App selbst, wenn es zur Fassung in `e-sources/package.json` noch kein Release `windows-<Fassung>` gibt (`windows-bauen` mit Leserecht, `windows-freigeben` als einziger mit Schreibrecht). Ein Release wird nie überschrieben: Nach jeder Änderung an der Hülle die Fassung erhöhen. Seite mit Anleitung: `web/public/windows/index.html`.

**Windows (A509):** `npm ci && node windows_bauen.mjs` in diesem Ordner, auf dem Mac oder unter Linux, rund eine halbe Minute. Ergebnis `build/E-Sources-Windows-<Fassung>.zip`: entpacken, `E-Sources.exe` starten. Daten unter `%APPDATA%\E-Sources`. Ohne Zertifikat warnt Windows beim ersten Start. Was es nur am Mac gibt, hängt an `MAC` in `main.js` und `NUR_MAC` in `preload.js`; `pruefen/windows.mjs` prüft diesen Weg unter Linux. Am echten Windows-Rechner geprüft am 25.12.2026 (A521, Fassung 1.6.5): Download, Entpacken, erster Start, fremde Seite im Portal, Ordner nach `%USERPROFILE%\E-Sources` verschoben, Taskleiste, Abgleich. Offen: Anmeldung bei Claude im Portal, mehrere Monitore, „Meine Angaben“, Sicherung.

**Speicher der App:** `~/Library/Application Support/E-Sources`. Er ist vom Browser getrennt und bleibt beim Neubau erhalten. Sicherungen liegen in „Dokumente/E-Sources Sicherungen“.

| Datei | Inhalt |
| --- | --- |
| `e-sources/main.js` | Schritt 2: Fenster, Menüleiste, Rechte, was in der App und was im Browser öffnet. Schritt 3: Regeln für fremde Seiten (`fremdeSeite`), „Überall abmelden“ |
| `e-sources/preload.js` | die feste Liste der Zugriffe: Fassung, neuer Tab aus einer fremden Seite, „Überall abmelden“, tägliche Sicherung, Desk im eigenen Fenster, „verbietet das Einbetten“ |
| `e-sources/anmeldung.js` | A489: einziger Baustein in fremden Seiten. Erkennt Anmeldefelder; seit A491 gehen Name und Passwort beim Absenden an die Hülle, nur an sie |
| `e-sources/passwoerter.js` | A491: eigener Passwortspeicher, ohne Electron darin |
| `e-sources/passwortdatei.js` | A502: Sicherungsdatei der Passwörter mit eigenem Kennwort, ebenso ohne Electron |
| `e-sources/angaben.js` | A494: „Meine Angaben“ für Kontaktformulare, ebenso ohne Electron |
| `e-sources/lagen.js` | Schritt 5: welcher Desk auf welchem Bildschirm liegt, reine Regeln ohne Electron |
| `e-sources/sperre.js` | liest aus der Antwort einer Seite, ob sie das Einbetten verbietet (F-43) |
| `e-sources/offline.html` | Seite für den allerersten Start ohne Internet |
| `e-sources/package.json` | Fassung der App. Bei jeder Änderung in diesem Ordner erhöhen, zusammen mit `DESKTOP_VERSION` in `web/src/workspace/desktop.ts` |
| `pruefen/app.mjs` | Prüfung unter Linux: in `web/` `npx vite build`, hier `LANGUAGE=de xvfb-run -a node pruefen/app.mjs <Ordner für Bilder>` |
| `pruefen/portale.mjs` | Prüfung der fremden Seiten im Portal, Aufruf ebenso: `LANGUAGE=de xvfb-run -a -s "-screen 0 1500x920x24" node pruefen/portale.mjs <Ordner für Bilder>` |
| `pruefen/sicherung.mjs` | Prüfung von „Alles sichern“, täglicher Sicherung und Laden mit zwei getrennten Speichern, Aufruf ebenso |
| `pruefen/fenster.mjs` | Prüfung der Desk-Fenster nach dem Neustart und der gesperrten Seiten, Aufruf wie `portale.mjs` |
| `pruefen/anmeldung.mjs` | Prüfung der Anmeldefelder, der Kontaktformulare, der Kartenfelder und des Knopfs am Portal, Aufruf wie `portale.mjs`. Apples Fenster selbst gibt es nur am Mac |
| `pruefen/angaben.mjs` | A494: „Meine Angaben“ eintragen, Formulare ausfüllen, abschalten, Neustart, Aufruf wie `portale.mjs` |
| `pruefen/passwortdatei.mjs` | A502: Sicherungsdatei auf einem Gerät anlegen und auf einem leeren laden, Aufruf wie `portale.mjs` |
| `pruefen/schliessen.mjs` | A493: Seite schließt sich selbst und öffnet danach ein Fenster, Aufruf wie `portale.mjs` |
| `protokoll/` (nur lokal) | Ablauf des Bauens und Ergebnis der Probe |

Den Start ohne Internet macht der Dienst `sw.js` möglich (`web/vite.config.ts`), eingerichtet von `keepOffline()` in `web/src/workspace/desktop.ts`, nur in der App.

## „Passwörter“, „Kontakt“ und „Kreditkarte“ von Apple (A489, F-288, F-289)

Die App löst den Befehl `_handleInsertFromPasswordsCommand:` aus, denselben wie der Menüpunkt „Bearbeiten › Automatisch ausfüllen › Passwörter …“ von macOS. Apple beschreibt ihn nicht öffentlich: nach einem großen Update von macOS prüfen. Ob das Fenster aufging, erkennt die App daran, dass ihr Fenster den Fokus verliert; sonst versucht sie es nach 0,7 s genau einmal noch.

Die Befehle für „Kontakt …“ und „Kreditkarte …“ waren nirgends veröffentlicht. Die Startdatei liest sie beim Bauen mit `osascript` aus macOS ab und legt sie als `befehle.json` in die App, eine Kopie liegt in `protokoll/`. Fehlt die Datei, gelten die vermuteten Namen in `main.js`.

Ab A490 (Fassung 1.4.1) läuft `anmeldung.js` auch in eingebetteten Fenstern (`nodeIntegrationInSubFrames`, trotzdem ohne Node, weil `sandbox` an bleibt). Welches Fenster ein Feld gemeldet hat, merkt sich `gesehen` in `main.js`.

## Eigener Passwortspeicher (A491, F-288)

`~/Library/Application Support/E-Sources/Passwoerter/passwoerter.bin`, verschlüsselt mit `safeStorage`; der Schlüssel liegt als „E-Sources Safe Storage“ im Schlüsselbund. Der Ordner ist von Time Machine ausgenommen. Nach einem Neubau erkennt macOS die App womöglich nicht wieder und fragt einmal nach dem Mac-Kennwort („Immer erlauben“). Freigabe mit Touch ID, ohne Touch ID nur Apples Fenster. Die Freigabe ist eine Abfrage der App, kein zusätzlicher Schutz der Datei. Kommt die Frage „Speichern?“ nicht, zeigt `protokoll/anmeldung.jsonl` (A492, nur lokal, je Start neu) den letzten Schritt mit Uhrzeit und Seite, nie Name oder Passwort. Prüfung `pruefen/passwoerter.mjs`, unter Linux mit einem Schlüssel nur für die Prüfung.

## Sicherungsdatei der Passwörter (A502, F-288, ab Fassung 1.6.4)

`passwortdatei.js` packt alle Anmeldungen, die „Nie“-Seiten und auf Wunsch „Meine Angaben“ in eine Datei `.espw`: scrypt (2^17, r 8) macht aus dem Kennwort den Schlüssel, AES-256-GCM verschlüsselt. Der Schlüsselbund spielt dafür keine Rolle, darum lässt sie sich auf einem neuen Mac laden. Das Kennwort steht nirgends, vergessen heißt verloren. Den Pfad erfährt die Oberfläche nie, nur den Dateinamen. Ändert sich der Aufbau, das Kennzeichen `ESPW1` erhöhen und das alte weiter lesen. Abgleich, tägliche Sicherung und „Alles sichern“ dürfen die Datei nie anfassen.

## „Meine Angaben“ (A494, F-289)

`~/Library/Application Support/E-Sources/Angaben/angaben.bin`, verschlüsselt wie die Passwörter und von Time Machine ausgenommen. `bieteKontakt` in `main.js` zeigt das Menü am Feld, `setzeKontakt` in `anmeldung.js` füllt aus. Welche Angabe in welches Feld gehört, entscheidet `kontaktArt`: zuerst `autocomplete` der Seite, dann Name, Kennung und Beschriftung. Landet auf einer Seite etwas falsch, dort die Wörter ergänzen und das Formular in `pruefen/angaben.mjs` nachbauen. Welche Felder zusammen eine Anschrift bilden, entscheidet `anschriften` (A498). Ohne sichtbare Trennung eröffnen Firma oder Anrede die nächste (`vorspann`, A501, wirkt ab 1.6.4).

## Karten-Menü (A499, F-289)

`_handleInsertFromCreditCardsCommand:` tut am Mac nichts, wenn die App ihn selbst auslöst. `bieteKarte` in `main.js` zeigt darum ein Menü mit der Angabe `frame`: Nur damit lässt Electron Apples „Automatisch ausfüllen“ zu. Am Mac bestätigt (Enrico 24.12. 16:33, 1.6.3): „Karten Menü geht“. Was danach geschah, steht in `protokoll/anmeldung.jsonl`. **Fassung 1.6.3** schreibt in beiden Fällen „Nach dem Karten-Menü verlor E-Sources den Fokus“, auch wenn nur die Systemeinstellungen aufgingen: kein Beweis für Apples Fenster. **Ab 1.6.4** stehen dort getrennt „Gespeicherte Karten ansehen gewählt“ mit „Systemeinstellungen offen“ und „Fokus weg ohne „Gespeicherte Karten ansehen“, vermutlich Apples Fenster“ (A500).

## Schritt 5: mehrere Monitore (A481)

`fenster.json` im Speicher der App: `anordnungen` (je Kombination der Bildschirme die Lage je Desk, höchstens zwölf) und `offen` (Desks beim Beenden). Gesucht wird zuerst die gleiche Anordnung, dann die ähnlichste, in der der Bildschirm des Desks da ist. Während die Bildschirme wechseln (`umbau`), merkt die App nichts: Was macOS dabei verschiebt, ist keine Wahl von Enrico. Beim Anlegen begrenzt macOS die Größe auf den Hauptbildschirm, darum setzt `zeigeDesk` sie danach noch einmal (A482). Alle Desk-Fenster öffnet die Hülle selbst; `window.open` fände nach einem Neustart die Fenster nicht wieder und legte doppelte an.

## Schritt 4: Daten (A480)

Der Inhalt einer Sicherung entsteht in `web/src/workspace/fullBackup.ts`, dieselbe Datei wie „Alles sichern“ im Browser. `dailyBackup.ts` gibt sie in Stücken an die App (`sicherungBeginnen`, `sicherungTeil`, `sicherungFertig`), ab Fassung 1.2.0. Die App schreibt zuerst in `.wird-geschrieben` und benennt erst am Ende um. Danach bleiben die letzten 14 mit dem Namen `E-Sources JJJJ-MM-TT hh-mm.zip`, alles andere im Ordner bleibt unberührt.

## Schritt 3: fremde Seiten im Portal (A479)

Der Baustein `<webview>` steht nur in `web/src/workspace/webPage.ts`. Die Oberfläche nutzt ihn, sobald die App `beiNeuemTab` anbietet (ab Fassung 1.1.0); in älteren Fassungen und im Browser bleibt es beim iframe. Fremde Seiten liegen im Speicher `persist:portale`, getrennt von den Daten von E-Sources.

**Absturz bei `window.close()` (A493):** Electron 45 stürzt ab, wenn eine Seite im `<webview>` sich selbst schließt und danach ein Fenster öffnet (Fehler 56288, behoben ab 46). `anmeldung.js` macht `window.close()` darum wirkungslos, `webPage.ts` nimmt bei „close“ den Baustein sofort weg. Mit Electron 46 neu prüfen, ob beides noch nötig ist.

## Schritt 1: Probe (A476, bestanden)

`Probe bauen und öffnen.command`, `app/` und `pruefen/pruefen.mjs`: GitHub, ChatGPT und Google in je einem Portal, darüber Menü und Pad. Name und Speicher („E-Sources Probe“) sind von der App getrennt. Die Regeln für fremde Seiten in `app/main.js` sind die Vorlage für Schritt 3.

**1.6.6 (A522):** `esApp.geraet` nennt den Namen des Rechners (`scutil --get ComputerName` bzw. `os.hostname()`), E-Sources schlägt ihn als Gerätenamen vor. Sonst unverändert.
