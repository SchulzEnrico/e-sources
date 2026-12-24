# A490 – Übergabe E-Sources („Passwörter“, „Kontakt“ und „Kreditkarte“ von Apple in fremden Seiten)

Stand: 24.12.2026 früh · Chat A489 (zwei Versionen, A489 und A490) · Nächster Chat: **A491 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was Enrico tun muss |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A490** | einen Desk neu laden, die anderen folgen (ab A488) |
| Hülle der Desktop-App | **1.4.1** | **noch einmal neu bauen**: Doppelklick auf „E-Sources bauen und öffnen“ |
| ES-zen | **A490** | nichts |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A491 E-Sources**. **Möglichst selbstständig arbeiten**, bei längerem Bauen zwischendurch kurz melden. Zuerst diese Datei, dann Lastenheft **F-288**, **F-289**, **F-278**, **F-286**, **F-287**, **F-80** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–468). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A490 noch nicht im Commit, fehlt das cpo. Dann auf den Dateien im Projektordner weiterbauen und den Commit-Text für A490 und A491 zusammen liefern. Nach dem cpo: Versionen prüfen und den Online-Lauf (build und deploy grün, 0 Anmerkungen; GitHub-API mit `curl` aus `device_bash`). Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) und „2 Aus ES-zen“ nachsehen. Prüflisten A379–A490 und P9 (76/75) kommen von Enrico, nicht danach fragen. Schutzregeln aus Doc A362 gelten fest. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282).

## Geändert in A490
- **Seiten nicht anklickbar (F-189, Enrico 09:16):** Nach einer Web-Suche hielt sich E-Sources für ein Hintergrundfenster, sobald man in eine Seite klickte, und sperrte sie für die Maus. Dasselbe nach einem Link-Ziehen ohne Ende. Beides behoben und abgesichert (`idle` in `App.tsx`), im alten Stand nachgestellt.
- **Hülle 1.4.1 (F-288):** Anmeldung in zwei Schritten (GMX, Miro) am Text erkannt, nicht bei Newsletter und Job-Alarm. Felder in eingebetteten Fenstern.
- A489 (`d41be04`) ist online geprüft (build und deploy „success“, 0 Anmerkungen). Hülle 1.4.0 am Mac gebaut, alle drei Befehle bestätigt (`desktop/protokoll/befehle.json`). Der Doppelklick auf die Startdatei öffnete zuerst nur die alte App; aus dem Terminal ging es: `bash ~/Projects/e-sources/desktop/E-Sources*.command`.

## Geändert in A489 (F-288, Doc „A489 – Passwörter speichern“, Option D)
- E-Sources speichert keine Passwörter. Klick in ein leeres Anmeldefeld öffnet „Passwörter“ von Apple, in der Desktop-App ab Hülle 1.4.0.
- `desktop/e-sources/anmeldung.js`: erster und einziger Baustein in fremden Seiten, meldet nur Ja/Nein. `main.js`: Befehl von macOS, ein zweiter Versuch nach 0,7 s, Menüpunkt „Bearbeiten › Passwort einsetzen …“ (⌘⇧L).
- **F-289, genauso mit „Kontakt“** (Enrico 08:02) **und „Kreditkarte“** (08:06, ⌘⇧B): Kontakt ab zwei Feldern im Formular, nie IBAN, Ausweis; ungenutzt geschlossen bleibt es auf der Seite zu. Person in der Adresszeile, ⌘⇧E. Die Befehle liest die Startdatei beim Bauen vom Mac ab: Ergebnis in `desktop/protokoll/befehle.json`.
- Portal: Schlüssel in der Adresszeile, solange die Seite ein Anmeldefeld zeigt; ⋮ › „Passwort einsetzen …“ und „Passwörter öffnen“.
- **Portal-Kopf (F-228, Enrico 08:40 und 08:42):** Der Stern sprang beim Klick weg, weil die Adresszeile aufklappte. Und passte die Leiste nur knapp nicht, verschwanden alle 13 Knöpfe im ☰. Jetzt bleibt stehen, was passt, in der Rangfolge `BAR_FIRST` (`PanelFrame.tsx`). Prüfung `web/scripts/portalkopf_pruefen.py` von 440 bis 1270 px.
- Neu: `a489.test.ts`, `desktop/pruefen/anmeldung.mjs` (36 Punkte). `app.mjs` nannte noch die Fassung 1.3.0, jetzt liest es sie selbst.
- Geprüft unter Linux mit der echten App. **Ob Apples Fenster von selbst aufgeht, zeigt nur der Mac.**

## Mit Enrico, immer nur ein Schritt
1. **F-288 am Mac:** App neu bauen, ins Anmeldefeld klicken. Geht das Fenster von selbst auf, jedes Mal (GMX, Miro, Wikipedia)? Füllt Apple beide Felder oder nur das angeklickte? Geht es nicht, bleibt der Schlüssel (K7), sonst neu über Option A entscheiden.
   **F-289:** in ein Formular mit Name und Anschrift klicken, `desktop/protokoll/befehle.json` ansehen. Ist dort `kontakt` oder `karte` leer, fehlt der Befehl in diesem macOS. Kartenfelder nur ansehen, nichts bezahlen.
2. Passwörter aus Chrome nach „Passwörter“ übernehmen (K2), nur wenn Enrico das will. Die Zwischendatei ist unverschlüsselt und muss danach weg.
3. „New“ in „Notes & Docs“: Das Rad steht auf „Pad“, „Slot“ wechselt nach „Sources“.
4. Ziehen am Mac: ein Sheet am Reiter und einen Tab. Pad zurück in den Main Desk: Der leere Notizblock muss verschwinden.
5. **Profilbild:** Enrico setzt eins, danach Main Desk, Desk 2 und ein zweites Gerät prüfen.
6. **Monitore:** Desk 2 breiter als 1728 ziehen, einen dritten Desk auf den HP M27f legen, neu starten, dann einmal umstecken.
7. **„Desk 2“:** Enrico fragte am 24.12. 07:52, ob er ihn schließen kann. Antwort: ja, der Inhalt bleibt.
8. **Aus A488:** einen Desk neu laden, sobald A490 online ist: Alle müssen folgen. Am Mac Desk 2 ändern und am iPhone den Main Desk: Beides muss bleiben.

## Grenzen
- Apples Liste ist nicht nach der Seite gefiltert.
- Der Befehl ist von Apple nicht öffentlich beschrieben, nach großen Updates von macOS prüfen.
- Aus A488: Ändern beide Geräte denselben Desk und fehlt danach nur ein Tab in einem Portal, das beide haben, legt der Abgleich kein Layout an.

## Offen
- Prüflisten A379–A490, P9 (76/75). In „Downloads“ zwei unverschlüsselte Sicherungen vom 23.12. (09-01 und 09-23), können weg.
- Hat ein Desk nur ein Layout, geht dessen eigener Name beim Neuladen verloren (`parseDeskLayouts`).
- `~/Projects/_to_delete/` und `Claude outputs/A487_fertig.tgz` können weg.
