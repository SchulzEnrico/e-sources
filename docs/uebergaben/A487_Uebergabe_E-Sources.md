# A487 – Übergabe E-Sources (Abgleich für Vorlagen, Regeln und Layouts; Tabs auf Main Stage und Gast-Portal)

Stand: 23.12.2026 abends · Chat A487 · Nächster Chat: **A488 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was Enrico tun muss |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A487** | in der offenen App „Neu laden“, auch auf iPhone, iPad und in jedem Browser einmal neu laden |
| Hülle der Desktop-App | **1.3.1** | nicht neu bauen |
| ES-zen | **A487** | nichts |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

**Alle Geräte neu laden ist diesmal wichtig:** Ein Gerät mit A486 oder älter führt Spaces, Vorlagen, Regeln und Layouts noch nicht zusammen und kann sie beim Abgleich weiter verlieren.

## Startanweisung für den neuen Chat
> Das ist Chat **A488 E-Sources**. **Möglichst selbstständig arbeiten**, bei längerem Bauen zwischendurch kurz melden. Zuerst diese Datei, dann Lastenheft **F-286**, **F-287**, **F-278**, **F-80** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–456). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A487 noch nicht im Commit, fehlt das cpo. Dann auf den Dateien im Projektordner weiterbauen und den Commit-Text für A487 und A488 zusammen liefern. Nach dem cpo: Versionen prüfen (Tabelle oben) und den Online-Lauf (3588 Tests, build und deploy grün, 0 Anmerkungen; `curl` aus `device_bash`, Zwischendatei nur unter `$HOME/w`). Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) und „2 Aus ES-zen“ nachsehen. Prüflisten A379–A487 und P9 (76/75) kommen von Enrico, nicht danach fragen. Schutzregeln aus Doc A362 gelten fest. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282).

## Auftrag A488
**Am 24.12. mit Enrico, nach dem cpo, immer nur ein Schritt:**
1. „New“ in „Notes & Docs“: Das Rad steht auf „Pad“, „Slot“ wechselt nach „Sources“.
2. Ziehen am Mac: ein Sheet am Reiter und einen Tab. Pad zurück in den Main Desk: Der leere Notizblock muss verschwinden.
3. **Sicherung vom 24.12.** in „Dokumente/E-Sources Sicherungen“ (Zugriff anfragen, nur lesen): erwartet rund 1,6 MB, 558 Notizen oder mehr, 67 Sources, 3 Bilder, 1 Tonaufnahme. Der Mac war in der Nacht im Ruhezustand: Die App sichert erst, wenn sie am 24.12. läuft (Blick alle 10 Minuten). Die zwei Dateien vom 23.12. haben Testdaten. **Bis dahin die Chrome-App nicht löschen.**
4. **Profilbild:** In beiden Desks steht das „E“. Enrico setzt eins, danach Main Desk, Desk 2 und ein zweites Gerät prüfen.
5. **Monitore:** Desk 2 breiter als 1728 ziehen, einen dritten Desk auf den HP M27f legen, neu starten, dann einmal umstecken. Am 23.12. um 18:37 lag der Main Desk auf dem C49 und Desk 2 auf dem MacBook, also andersherum als in A485.
6. **„Desk 2“:** Bleibt er? Frage ist gestellt und offen.

**Entscheidung von Enrico nötig (nicht vorher bauen):** Nach Z2 kommen Desks mit ihren Portalen ganz von der neueren Seite. Legt ein Gerät einen Desk oder ein Portal an und ändert ein zweites danach etwas, ist beides weg. Vorschlag: je Desk zusammenführen, je Desk gilt die spätere Änderung. Als Entscheidungs-Doc vorlegen.

Am Ende: `python3 tools/live_project.py A488 <Datum>`, Übergabe A488, Commit-Text, Begrüßungstext mit Titel, Projektstand mit der Zeile „Versionen“.

## Geändert in A487
- **F-278, Abgleich:** Bisher galt für alles ohne eigenes Zusammenführen die ganze neuere Seite. Jetzt je Eintrag: Spaces, Cases, Vorlagen (Case, Board, Formular, Bericht), Timer-Regeln (`SYNC_LISTS`). Je Schlüssel: Tag- und Dokumentfarben, gemerkte Kategorien, Regeln, Knöpfe, Schalter, freie Tage, Räder, Einstellungen (`PARTS` in `mergeParts.ts`). Benannte Desk-, Notizen- und Aufgaben-Layouts der älteren Seite bleiben erhalten (`rescueLayouts`).
- Gleiche Namen bekommen eine Nummer, ein gebliebener Case behält seinen Space (`mendRefs`), Höchstzahlen gelten beim Laden dreifach (`syncRoom.ts`).
- **F-286, Gast-Portal:** nimmt Tabs auf und gibt sie ab, Anzeige liegt richtig darüber.
- **F-286, späte Antwort:** Das Startfenster wartet bis zu 1 s auf den anderen Desk, statt sofort abzusagen (`LATE_MS`, `useDeskDrag.ts`, `track` in `App.tsx`, `Pad.tsx`).
- `a487.test.ts` (21 Tests), neu `abgleich_teile_pruefen.py`, `stage_ziehen_pruefen.py`, `safari_ziehen_pruefen.py`, Handbuch, Lastenheft, Lehren 452–456.

## Geprüft in A487
- **Online-Lauf zu `8a9a570` (A486):** build und deploy „success“, 0 Anmerkungen. Briefkasten leer. „2 Aus ES-zen“ und die Versionsanzeige in der App nicht nachgesehen (Mac im Ruhezustand).
- **Zwei nachgestellte Geräte:** Inhalte beider Seiten auf beiden da, ein weiterer Abgleich ändert nichts.
- **Zwei echte Fenster (Linux):** Main Stage frei und fest, Gast-Portal, dazu alle bisherigen Prüfungen des Ziehens.
- **WebKitGTK, zwei Fenster:** Tab, Portal, Pad und Sheet. Das ist der Kern von Safari, nicht Safari selbst.
- 3588 Tests, Typprüfung und beide Builds.

## Offen
- Prüflisten A379–A487, P9 (76/75). In „Downloads“ zwei unverschlüsselte Sicherungen vom 23.12. (09-01 und 09-23), erst nach Punkt 3 löschen.
- Hat ein Desk nur ein Layout, geht dessen eigener Name beim Neuladen verloren (schon vor A487, `parseDeskLayouts`).
- Leere Portale (23 und 24 im Main Desk, 20 in Desk 2) und leere Notizblöcke (6, 7, 8) schließt Enrico selbst.
- In `~/Projects/_to_delete/` liegen Dateien aus A476 bis A487 (können weg).

## Werkzeuge
Wie A486, dazu die drei neuen Prüfskripte. Einrichten von WebKitGTK steht im Kopf von `safari_ziehen_pruefen.py` (Lehre 456). Bauen im Container: Repo klonen, `npm ci` in `web/`; bei fehlendem cpo die geänderten Dateien aus dem Projektordner darüberlegen.
