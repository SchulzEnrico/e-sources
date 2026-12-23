# A484 – Übergabe E-Sources (Slots und Portale zwischen Desks ziehen, Schritt 1–2 von 5)

Stand: 23.12.2026 · Chat A484 · Nächster Chat: **A485 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Startanweisung für den neuen Chat
> Das ist Chat **A485 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann Lastenheft **F-286**, **F-278**, **F-80**, **F-07** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–442). **Online-Lauf zum letzten Commit prüfen (3546 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308; nicht länger als 60 Sekunden am Stück warten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A484 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282). **Git in der VM nur lesend** (`GIT_OPTIONAL_LOCKS=0`, Lehre 392).

## Auftrag A485
1. **A484 online und in der Desktop-App prüfen:** „Version A484“. Dann mit Enrico am Mac: einen Slot am Griff ⠿ vom Main Desk in Desk 2 auf dem C49 ziehen und zurück, beide Desks auf „Sources“. Am Mac über zwei Monitore ist das noch nicht geprüft, auch nicht in Safari.
2. **F-286 weiterbauen** (entschieden, Z1–Z7 im Lastenheft, Doc https://claude.ai/artifact/GSmAtfrBkpvpfKxSECJdVw): Schritt 3 Pads und Sheets, Schritt 4 Tabs (zuerst zwischen Portalen im selben Desk), Schritt 5 Tastatur. Grundlage: `useDeskDrag.ts`, `deskDrag.ts`, in `App.tsx` `farTarget`, `startDrag`, `startStackDrag`; für Pads `movePadToDesk` und `startTearDrag`.
3. **Tägliche Sicherung (ab 24.12.):** Die App zeigt als letzte Sicherung 23.12., 09:23, **296 KB**. Erwartet sind mit Enricos Daten rund 1,6 MB, 558 Notizen oder mehr, 67 Sources, 3 Bilder, 1 Tonaufnahme. Erst die Sicherung vom 24.12. entscheidet (Zugriff auf „Dokumente/E-Sources Sicherungen“ nötig). **Bis dahin die Chrome-App nicht löschen.**
4. **Profilbild:** In der App steht noch das „E“, Enrico hat noch kein Bild gesetzt (oder es fehlt wieder). Nach dem Setzen prüfen, ob es nach dem Abgleich bleibt, im Main Desk, in Desk 2 und auf einem zweiten Gerät.
5. **Monitore, nur mit Enrico:** Desk 2 auf dem C49 breiter als 1728 ziehen (nicht „Füllen“), einen dritten Desk auf den HP M27f legen, neu starten, dann einmal umstecken (Lehre 439).
6. **„Desk 2“:** Frage, ob er bleibt, ist gestellt und offen. ES-zen liegt darin.
7. **Doc A484 als PDF** nach `docs/Arbeitspakete/A484_Zwischen_Desks_ziehen.pdf` ablegen, falls es dort noch fehlt.
8. Am Ende: `python3 tools/live_project.py A485 <Datum>`, Übergabe A485, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geändert in A484
- **F-286, Schritt 1–2:** neu `deskDrag.ts` (Regeln, „Rückgängig“, Umrechnung der Mausstelle), `deskDragTypes.ts`, `useDeskDrag.ts` (Kanal `esource.deskdrag`), Anbindung in `App.tsx`, Aktionen `deskDrop` und `deskDropUndo`, Texte `DESK_DRAG_TEXT` deutsch und englisch.
- `a484.test.ts` (9 Tests), `web/scripts/desk_ziehen_pruefen.py`, Lastenheft F-286, Handbuch, Lehren 441 und 442.

## Geprüft in A484
- **Online-Lauf zu `c2f3f5e` (A483):** build und deploy „success“, 0 Anmerkungen. Briefkasten und „2 Aus ES-zen“ leer.
- **A483 online:** „Version A483“, Gast-Anmeldung mit Logo auf Deutsch und Englisch, `?lang=en` startet ohne Fehler.
- **Desktop-App:** „Version A483“, Fassung 1.3.1. QR-Code mit der Adresse `…/e-sources/?gast` steht im Fenster „Abgleich zwischen Geräten“ (Bild gesehen, nicht gescannt). „Als Gast öffnen …“ fehlt im Zahnrad der App mit Absicht, es steht nur im Browser.
- **Ziehen zwischen zwei echten Fenstern (Linux):** andocken, tauschen, zurück in den Main Desk, „Rückgängig“, letztes Portal, Esc: ohne Fehler.
- 3546 Tests grün, Typprüfung ohne Fehler.
- **Nicht geprüft:** das kleine O genau verglichen (Browser und App); einzelnes Portal aus einem Stack mit der Maus in einen anderen Desk (nur Regel-Test); überlappende Desks mit der Maus; Pads, Sheets und Tabs (nicht gebaut).

## Offen
- Prüflisten A379–A484, P9 (76/75). Sonst wie in A483 unter „Offen“.
- In `~/Projects/_to_delete/` liegen Dateien aus A476 bis A484 (können weg).

## Werkzeuge
Wie A483, dazu `web/scripts/desk_ziehen_pruefen.py`.
