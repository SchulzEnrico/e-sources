# A486 – Übergabe E-Sources („New“ zeigt, was entsteht; Ziehen am Mac: Portal und Pad bestanden)

Stand: 23.12.2026 · Chat A486 · Nächster Chat: **A487 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was Enrico tun muss |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A486** | in der offenen App „Neu laden“ (Lehre 447) |
| Hülle der Desktop-App | **1.3.1** | nicht neu bauen |
| ES-zen | **A486** | nichts |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

**Solange Enrico nicht „cpo“ gemacht hat, gilt online und in der App weiter A485.** Die Änderungen aus A486 liegen dann nur im Projektordner. Der Projektstand am Ende jedes Chats hat immer eine Zeile „Versionen“ mit allen vier Nummern.

## Startanweisung für den neuen Chat
> Das ist Chat **A487 E-Sources**. **Möglichst selbstständig arbeiten**, bei längerem Bauen zwischendurch kurz melden. Zuerst diese Datei, dann Lastenheft **F-286**, **F-287**, **F-278**, **F-80** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–451). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A486 noch nicht im Commit, fehlt das cpo. Dann auf den Dateien im Projektordner weiterbauen, nicht auf dem Stand bei GitHub, und den Commit-Text für A486 und A487 zusammen liefern. Nach dem cpo: Versionen prüfen (Tabelle oben) und den Online-Lauf (3567 Tests, build und deploy grün, 0 Anmerkungen; `curl` aus `device_bash`, Zwischendatei nur unter `$HOME/w`). Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) und „2 Aus ES-zen“ nachsehen. Prüflisten A379–A486 und P9 (76/75) kommen von Enrico, nicht danach fragen. Schutzregeln aus Doc A362 gelten fest. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282).

**Enrico, 23.12. 19:13:** „Du musst heute Abend erstmal alleine weiter arbeiten. Ich kann neue Chats anlegen, aber nichts klicken und testen. Dass müssen wir morgen früh machen.“ Am Abend des 23.12. also nichts von ihm verlangen.

## Auftrag A487
**Allein möglich:**
1. **Abgleich, Felder ohne eigenes Zusammenführen** (F-278, Lehre 437): eigene Vorlagen, Layouts, Spaces, Timer-Regeln. Ändern zwei Geräte zugleich, gilt weiter die ganze neuere Seite. Prüfen, welche eigene Inhalte tragen, und diese zusammenführen wie das Profil (`mergeProfile` in `merge.ts`).
2. **Ziehen von Tabs, noch ungeprüft:** Main Stage und Gast-Portal als Ziel, Safari (WebKit im Container).

**Am 24.12. mit Enrico, nach dem cpo, immer nur ein Schritt:**
3. „New“ in „Notes & Docs“: Das Rad steht auf „Pad“, „Slot“ wechselt nach „Sources“.
4. Ziehen am Mac: ein Sheet am Reiter und einen Tab. Portal und Pad sind bestanden. Pad zurück in den Main Desk: Der leere Notizblock muss verschwinden.
5. **Sicherung vom 24.12.** in „Dokumente/E-Sources Sicherungen“ (Zugriff anfragen, nur lesen): erwartet rund 1,6 MB, 558 Notizen oder mehr, 67 Sources, 3 Bilder, 1 Tonaufnahme. Die App sichert nach Mitternacht von selbst, sobald sie läuft (Blick alle 10 Minuten). Die zwei Dateien vom 23.12. haben Testdaten. **Bis dahin die Chrome-App nicht löschen.**
6. **Profilbild:** In beiden Desks steht das „E“. Enrico setzt eins, danach Main Desk, Desk 2 und ein zweites Gerät prüfen.
7. **Monitore:** Desk 2 breiter als 1728 ziehen, einen dritten Desk auf den HP M27f legen, neu starten, dann einmal umstecken. Am 23.12. um 18:37 lag der Main Desk auf dem C49 und Desk 2 auf dem MacBook, also andersherum als in A485.
8. **„Desk 2“:** Bleibt er? Frage ist gestellt und offen.

Am Ende: `python3 tools/live_project.py A487 <Datum>`, Übergabe A487, Commit-Text, Begrüßungstext mit Titel, Projektstand mit der Zeile „Versionen“.

## Geändert in A486
- **F-287 (neu):** „New › Slot“ und „New › Portal“ legten aus Notes & Docs, Tasks und Projects unsichtbar in „Sources“ an (Enrico 18:48). Jetzt zuerst `toSources()`. Das erste Rad steht in Notes & Docs und Tasks auf „Pad“. „Auf 4 Slots zurück“ zeigt nur „Sources“.
- **F-286:** Der leere Notizblock, den „Notes & Docs“ selbst anlegt, trägt `Pad.filler` und verschwindet, sobald ein Pad kommt (`dropFillers`, `keepFiller` in `pads.ts`). Vor A486 angelegte leere Blöcke (z. B. „Notizblock 8“) haben das Kennzeichen nicht und bleiben, bis Enrico sie schließt.
- **F-286:** Nimmt die Ansicht des Ziels das Gezogene nicht auf, nennt die Meldung den Grund (`why` in `useDeskDrag.ts`).
- `a486.test.ts` (9 Tests), `a464.test.ts` und `gpm.test.ts` angepasst, neu `web/scripts/neu_pruefen.py`, `pads_tabs_ziehen_pruefen.py` erweitert, Handbuch, Lastenheft, Lehren 449–451.

## Geprüft in A486
- **Online-Lauf zu `9140e12` (A485):** build und deploy „success“, 0 Anmerkungen. Briefkasten und „2 Aus ES-zen“ leer.
- **Versionen A485:** online, Desktop-App (nach „Neu laden“), Hülle 1.3.1, ES-zen stimmen. Erweiterung im Projekt 1.1.0, in Chrome nicht nachgesehen.
- **Am Mac (Enrico):** Portal ziehen und Pad ziehen gehen.
- **Zwei echte Fenster (Linux):** beide Prüfungen des Ziehens ohne Fehler, dazu Task Desk als Ziel. „New“ in allen vier Ansichten ohne Fehler.
- 3567 Tests, Typprüfung und beide Builds.

## Offen
- Prüflisten A379–A486, P9 (76/75). In „Downloads“ zwei unverschlüsselte Sicherungen vom 23.12. (09-01 und 09-23), erst nach Punkt 5 löschen.
- Beim Ausprobieren entstanden leere Portale (23 und 24 im Main Desk, 20 in Desk 2) und leere Notizblöcke (6, 7, 8). Enrico schließt sie selbst.
- In `~/Projects/_to_delete/` liegen Dateien aus A476 bis A486 (können weg).

## Werkzeuge
Wie A485, dazu `web/scripts/neu_pruefen.py`. Bauen im Container: Repo klonen, `npm ci` in `web/`; bei fehlendem cpo die geänderten Dateien aus dem Projektordner darüberlegen.
