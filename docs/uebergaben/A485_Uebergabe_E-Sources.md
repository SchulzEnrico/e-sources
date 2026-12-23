# A485 – Übergabe E-Sources (Pads, Sheets und Tabs zwischen Desks ziehen, Schritt 3–5 von 5)

Stand: 23.12.2026 · Chat A485 · Nächster Chat: **A486 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was Enrico tun muss |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A485** | in der offenen App „Neu laden“ (Lehre 447) |
| Hülle der Desktop-App | **1.3.1** | nicht neu bauen |
| ES-zen | **A485** | nichts |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

**Regel (Enrico, 23.12.2026, gilt in jedem Chat):** Der Projektstand am Ende hat immer eine Zeile „Versionen“ mit allen vier Nummern, die nach dem cpo gelten müssen, und sagt, ob die Desktop-App neu gebaut oder die Erweiterung neu geladen werden muss. Dieselben Nummern stehen in jeder Übergabe und in jedem Begrüßungstext. Zu Beginn jedes Chats zuerst prüfen, ob online und in der App genau das angezeigt wird, und Abweichungen melden.

## Startanweisung für den neuen Chat
> Das ist Chat **A486 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. **Bei längerem Bauen zwischendurch kurz melden** (Enrico, 23.12. 18:34: „Was machst du seit 50min?“). Zuerst diese Datei, dann Lastenheft **F-286**, **F-278**, **F-80**, **F-07** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–448). **Versionen prüfen** (Tabelle oben). **Online-Lauf zum letzten Commit prüfen (3558 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308; nicht länger als 60 Sekunden am Stück warten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A485 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282). **Git in der VM nur lesend** (`GIT_OPTIONAL_LOCKS=0`, Lehre 392).

## Auftrag A486
1. **Ziehen am Mac mit Enrico** (nur er kann über Fenstergrenzen ziehen, Lehre 439): Slot am Griff ⠿ vom Main Desk in Desk 2 auf dem C49 und zurück, dann ein Pad, ein Sheet und einen Tab. Beide Desks auf „Sources“. In Safari ebenfalls ungeprüft.
2. **Tägliche Sicherung ab 24.12.:** In „Dokumente/E-Sources Sicherungen“ (Zugriff anfragen, nur lesen) liegen bisher zwei Dateien vom 23.12. (08:57 und 09:23), beide mit Testdaten: 323 Notizen, 30 Sources, keine Bilder. Erwartet sind rund 1,6 MB, 558 Notizen oder mehr, 67 Sources, 3 Bilder, 1 Tonaufnahme. **Bis dahin die Chrome-App nicht löschen.**
3. **Profilbild:** In der App steht in beiden Desks noch das „E“, es ist kein Bild gesetzt. Enrico setzt eins, danach prüfen, ob es nach dem Abgleich bleibt: Main Desk, Desk 2, zweites Gerät.
4. **Monitore, nur mit Enrico:** Desk 2 auf dem C49 breiter als 1728 ziehen (steht auf 1655), einen dritten Desk auf den HP M27f legen, neu starten, dann einmal umstecken.
5. **„Desk 2“:** Frage, ob er bleibt, ist gestellt und offen. ES-zen liegt darin und im Main Desk.
6. Am Ende: `python3 tools/live_project.py A486 <Datum>`, Übergabe A486, Commit-Text, Begrüßungstext mit Titel, Projektstand mit der Zeile „Versionen“.

## Geändert in A485
- **F-286, Schritt 3–5:** neu `padDrag.ts`, `tabDrag.ts`, `linkSpot.ts`, `DeskMoves.tsx`; `dockAt` in `deskDrag.ts`; in `App.tsx` `farTarget`, `putPortal`, `tabHit`, `putTab`, `startTabDrag`, `placesFor`, `padHitFar`, `putPad`, `padPlaces`; Aktionen `deskDock`, `padDrop`, `tabDrop` und ihre „Rückgängig“; Lageplan-Arten `slotMove`, `portalMove`, `tabMove`.
- **Von Claude festgelegt (nicht in Z1–Z7):** Der letzte Tab lässt sein Portal leer stehen; an den Rand gezogen wandert das ganze Portal. Im Task Desk landen nur Aufgaben-Pads.
- **Behoben:** „Rückgängig“ ließ nach dem letzten Portal ein leeres stehen (A484); Esc ließ die Vorschau von Pads und Sheets stehen; Meldungen lagen unter einer aufgeklappten Kopfleiste.
- **ES-zen:** `ZEN_VERSION` stand aus Versehen auf A368, jetzt immer gleich `APP_VERSION` (Lehre 446).
- `a485.test.ts` (12 Tests), `v302.test.ts` angepasst, Lastenheft, Handbuch, Lehren 443–448.

## Geprüft in A485
- **Online-Lauf zu `dafe90b` (A484):** build und deploy „success“, 0 Anmerkungen. Briefkasten und „2 Aus ES-zen“ leer.
- **Versionen:** online A484. Desktop-App stand auf A483, nach „Neu laden“ A484, Fassung 1.3.1. Erweiterung im Projekt 1.1.0, in Chrome nicht nachgesehen.
- **Zwei echte Fenster (Linux):** `pads_tabs_ziehen_pruefen.py` und `desk_ziehen_pruefen.py` ohne Fehler: Tabs, Pads, Sheets, Notes & Docs Desk, Esc, „Rückgängig“, Menü mit der Tastatur, Tab auf Notiz-Quellen und in ein Textfeld.
- 3558 Tests grün, Typprüfung und beide Builds ohne Fehler.
- **Nicht geprüft:** Mac, Safari, iPad (Tabs am Finger), Task Desk als Ziel, Main Stage und Gast-Portal beim Ziehen von Tabs.

## Offen
- Prüflisten A379–A485, P9 (76/75). Sonst wie in A483 unter „Offen“.
- In `~/Projects/_to_delete/` liegen Dateien aus A476 bis A485 (können weg).

## Werkzeuge
Wie A484, dazu `web/scripts/pads_tabs_ziehen_pruefen.py`.
