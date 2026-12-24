# A493 – Übergabe E-Sources (Absturz behoben, „Anmeldung speichern?“ fällt auf)

Stand: 24.12.2026 vormittags · Chat A493 · Nächster Chat: **A494 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was Enrico tun muss |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A493** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App | **1.5.2** | **neu bauen**: im Terminal `bash ~/Projects/e-sources/desktop/E-Sources*.command`, dann E-Sources mit Cmd+Q beenden |
| ES-zen | **A493** | nichts |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A494 E-Sources**. **Möglichst selbstständig arbeiten**, bei längerem Bauen zwischendurch kurz melden. Zuerst diese Datei, dann Lastenheft **F-288**, **F-289**, **F-278**, **F-286**, **F-287**, **F-80** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–475). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A493 noch nicht im Commit, fehlt das cpo. Dann auf den Dateien im Projektordner weiterbauen und den Commit-Text für A493 und A494 zusammen liefern. Nach dem cpo: Versionen prüfen und den Online-Lauf (build und deploy grün, 0 Anmerkungen; GitHub-API mit `curl` aus `device_bash`). Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) und „2 Aus ES-zen“ nachsehen. Prüflisten A379–A493 und P9 (76/75) kommen von Enrico, nicht danach fragen. Schutzregeln aus Doc A362 gelten fest. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282).

## Geändert in A493
- **Absturz (Enrico 11:09, F-80):** Die App ging 14 Sekunden nach einer Anmeldung bei der Telekom aus. Der Absturzbericht nennt mit den Symbolen von Electron `BrowserPluginGuest::CreateNewGuestWindow`, Fehler 56288 in Electron 45: Schließt sich eine Seite im Portal selbst und öffnet danach ein Fenster, bricht die App ab. Nachgestellt (alte Hülle stürzt ab, neue nicht). **Dass die Telekom-Seite genau das getan hat, ist erschlossen, nicht gesehen.**
- Schutz doppelt: `anmeldung.js` macht `window.close()` wirkungslos (Hülle 1.5.2). `webPage.ts` nimmt eine Seite bei „close“ sofort weg und zeigt „Die Seite hat sich geschlossen“ mit „Erneut laden“; das wirkt schon mit Hülle 1.5.1, sobald A493 online ist.
- Behoben in Electron erst ab 46 (Vorabfassung beta.7, 21.12.), in 45.8.2 nicht. Für 45 ist eine Reparatur vorgemerkt.
- **„Anmeldung speichern?“ (Enrico 11:08, F-288):** gelbe Leiste in jedem Design, große Schrift, Knopfleiste, leuchtet zweimal auf.
- **F-288 am Mac bestätigt:** Speichern bei GMX (10:54) und Telekom, Einsetzen in zwei Schritten mit nur einer Freigabe (11:08). Warum die Frage bei GMX unter 1.5.0 ausblieb, ist offen: Die Anmeldeseite hat keine gekapselten Felder, und unter 1.5.1 kam die Leiste nach 3 Sekunden.
- A492 (`e6aef66`) online geprüft: build und deploy „success“, 0 Anmerkungen.
- Neu: `a493.test.ts`, `desktop/pruefen/schliessen.mjs`, Lehren 474 und 475. 3631 Tests.
- **Offene Entscheidung (aus A492):** verschlüsselte Sicherungsdatei für Passwörter mit eigenem Kennwort und frei wählbarem Ordner. Nicht ohne Enricos Ja bauen.

## Mit Enrico, immer nur ein Schritt
1. **Hülle 1.5.2 bauen**, dann noch einmal bei der Telekom anmelden: Läuft die App weiter? Fällt die gelbe Leiste auf? Danach F-289 (Kontakt, Karte; nichts bezahlen).
2. Passwörter aus Chrome nach „Passwörter“ übernehmen (K2), nur wenn Enrico das will. Die Zwischendatei ist unverschlüsselt und muss danach weg.
3. „New“ in „Notes & Docs“: Das Rad steht auf „Pad“, „Slot“ wechselt nach „Sources“.
4. Ziehen am Mac: ein Sheet am Reiter und einen Tab. Pad zurück in den Main Desk: Der leere Notizblock muss verschwinden.
5. **Profilbild:** Enrico setzt eins, danach Main Desk, Desk 2 und ein zweites Gerät prüfen.
6. **Monitore:** Desk 2 breiter als 1728 ziehen, einen dritten Desk auf den HP M27f legen, neu starten, dann einmal umstecken.
7. **„Desk 2“:** Enrico fragte am 24.12. 07:52, ob er ihn schließen kann. Antwort: ja, der Inhalt bleibt.
8. **Aus A488:** einen Desk neu laden, sobald A493 online ist: Alle müssen folgen. Am Mac Desk 2 ändern und am iPhone den Main Desk: Beides muss bleiben.

## Grenzen
- Apples Liste ist nicht nach der Seite gefiltert.
- Der Befehl ist von Apple nicht öffentlich beschrieben, nach großen Updates von macOS prüfen.
- Aus A488: Ändern beide Geräte denselben Desk und fehlt danach nur ein Tab in einem Portal, das beide haben, legt der Abgleich kein Layout an.

## Offen
- Prüflisten A379–A493, P9 (76/75). In „Downloads“ zwei unverschlüsselte Sicherungen vom 23.12. (09-01 und 09-23), können weg.
- Hat ein Desk nur ein Layout, geht dessen eigener Name beim Neuladen verloren (`parseDeskLayouts`).
- `~/Projects/_to_delete/` und `Claude outputs/A487_fertig.tgz`, `A493_pruef.tgz`, `A493_pruef2.tgz` und `A493_fertig.tgz` können weg.
