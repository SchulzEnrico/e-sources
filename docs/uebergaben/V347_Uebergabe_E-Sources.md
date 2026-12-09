# V347 – Übergabe E-Sources (Zwischenstand 09.12.2026, 06:10)

Stand: 09.12.2026 06:25 · Chat V347 läuft abends weiter (Enrico musste um 6:50 mit dem Rechner los). Falls ein neuer Chat nötig ist: **V348 E-Sources**.

## Startanweisung (falls neuer Chat)

> Das ist Chat **V348 E-Sources**. Zuerst Regelwerk der Weiterbildung lesen (`~/Desktop/WB Key Account Manager/00_Steuerung/00_LIESMICH_ZUERST.md`, R7), offene Einträge „an V“ und „an alle“ in `03_Austausch.md`, `01_Basis_Weiterbildung.md`. Dann diese Datei und `V346_…` (Startanweisung mit Dauerregeln, Schritte 1–7 von F-281), `V344_…`/`V343_…`/`V340_…` wie dort beschrieben.
>
> **Wichtig:** Alles aus V347 ist **lokal, nicht committet** (kein cpo – Enrico 05:53). Online kommt F-281 erst nach grüner Abnahme (Checkliste im Doc V346 unter der Fragentabelle).
>
> **Weiter mit F-281 Schritt 3–7** (Reihenfolge aus V346): 3. In den Sources: Library-Kategorie „Weiterbildung KAM“ + Suche. 4. Notizen aus einer Datei → immer Notizblock „Key Account Manager“ (fehlt er: einmal anlegen), Datei als Quelle. 5. Knopf „Weiterbildung einrichten“ (Source Desk: links Slot mit Ordner-Tab, rechts 2 Slots, schwebendes Pad mit Notizblock; Rückgängig am Ort; Enrico drückt selbst, Lehre 91). 6. iPad/Safari: „Datei wählen …“. 7. Abnahme online Taste für Taste. Danach Prüfpunkte (hinter 226), APP_VERSION, Tests, Handbuch, Lastenheft, Live-Projekt, Austausch 04:40 (L04 an V) `[x]`.
>
> **Vor Schritt 3 mit Enrico in Chrome prüfen** (der eingebaute Browser kann keine Ordner lesen – dort steht nur der Hinweis): leerer Tab › Rad „Zeigen“ › Ordner › Zeigen › „Ordner wählen …“ › `WB Key Account Manager` → Baum, PDF öffnen, Fassung Hell, Drucken, Zum Ordner, Neu einlesen, Browser neu starten → „Freigabe bestätigen“.

## Was in V347 geschah

1. **Lauf 388 grün** (48f44d5, V346 nur Doku, build + deploy `success`). App online weiter V344.
2. **F-281 Schritt 1** – `web/src/workspace/wbFolder.ts`: Ordner nur lesend (`showDirectoryPicker` `mode: 'read'`, `id` „esource-weiterbildung“, IndexedDB `esource-weiterbildung`, `restoreWb`/`connectWb`/`forgetWb`/`rescanWb`/`readWbFile`). Reine Funktionen: `isHidden`, `buildTree`, `fileOrder`, `lightOf`/`darkOf`, `newSince`/`dirsWithNew`, `fileKind`, `niceName`. „Neu“ je Gerät über `localStorage` `esource.wbSeen.v1`. Zustand am `globalThis.__esWb` (Regel V307).
3. **F-281 Schritt 2** – Tab-Feld `folder` (`'.'` = Baum, sonst Pfad; `..` abgewiesen) in `types.ts`, `storage.ts`, `notes.ts` (`showInTab`/`leaveTab`), `useWorkspace.ts`, `workspace.ts` (`tabLabel`), `PanelFrame.tsx`. `components/WbFolder.tsx` (`PortalFolder`) mit `PortalHead` (neu exportiert aus `PortalShow.tsx`). Rad „Zeigen“: fünfte Stellung „Ordner“ (`PORTAL_SHOW_TEXT` de/en). Texte `WB_TEXT` (terms.ts, nur deutsch). CSS `.wb…` ohne Schatten.
4. **Datum 18.12. → 17.12.:** Kommentare (`crm.ts`, `crmDemo.ts`, `Praesentation.tsx`, `v336.test.ts`), Lastenheft F-279/F-280, Live-Projekt neu erzeugt (`python3 tools/live_project.py V347 2026-12-09`, F-281 jetzt dabei → `gpm.test.ts` 245/249), `web/praesentation/LIESMICH.md` (Titelzeile, Auftrag Enrico). **Nicht** angefasst: `web/praesentation/src/…` (nur auf Bestellung von P).
5. Handbuch Kap. 3 + Änderungsverzeichnis, Lastenheft F-281 „◐ Schritt 1–2 gebaut V347“ + „Gebaut V347“.
6. Tests: **2203 grün, 0 rot** (187 Dateien: `head -94` / `tail -n +95`), `wbFolder.test.ts` 7, `explain.test.ts` angepasst; `tsc` sauber. APP_VERSION und Prüfpunkte **noch unverändert** (V344, 226) – kommen mit der Abnahme.

## Offen

- F-281 Schritte 3–7 (siehe oben), dann Abnahme und erst danach cpo.
- Prüfpunkt 224 („Termine entfernen“) bei Enrico. F-278 Bauplan 5 (Punkt 217) nur mit Enrico.

## Prüfliste für Enrico

226 Punkte (unverändert). Neue Punkte für F-281 kommen mit Schritt 3–7.
