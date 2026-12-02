# Übergabe V262 → V263 E-Sources

Stand: 02.12.2026 · Chat V262 · Nächster Chat: **V263 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V263 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V262“**, **„Gebaut V261“**, **F-116** (entschieden V251), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V253_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie dort plus Doc V245 und Doc V247). Stand V262: neueste Kommentare vom 28./29.11. (Docs 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33), alle verarbeitet; die übrigen 25 ohne Kommentare.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt (Termin Fr 04.12.). Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1) mit dem Kontrast-Messer. Enrico in V262: **„wir bauen nach deinen Vorschlägen“** – Vorschläge ohne Rückfrage umsetzen.
>
> **Danach die offenen Messpunkte unten** (Notiz geöffnet im Pad, Kanban-Board mit Karten, Docs-Desk mit offenem Doc – jeweils in allen 15 Darstellungen). **F-116** erst **nach dem 04.12.** (Datenmodell → Ausblenden überall → Vorlagen). Funktion vor Design. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178`, `timeout_ms: 180000`; Summe `grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. **Löschen im Projektordner ist gesperrt.** Kein „↔“ o. Ä. in Quelltext-Kommentaren ohne U+FE0E. Neue Dateien: in der Cloud schreiben, nach `/mnt/user-data/outputs/` kopieren, per `device_commit_files` ins Repo (**Achtung:** ein zweites Commit derselben Datei kurz danach schrieb in V262 noch die alte Fassung – ein paar Sekunden warten, mit `force: true` erneut schreiben und per `grep` prüfen).
>
> **Browser (eingebauter Browser):** `browser_repl`; zuerst `browser.show()`. `http://localhost:2910/?test=voll&lang=de`, `setViewportSize({width:1440,height:900})`. Hilfsfunktion zum Messen aller 15 Darstellungen in einem Aufruf (in V262 bewährt, ca. 10 s): `messAlle(themes)` ruft per `page.evaluate` mit **String** `m.darstellung(t)` und `m.messen(body,{max:400})` je Design auf und gruppiert die Fehler nach `wo` (letzte 2 Glieder) + `schrift/grund`. Rad „Arbeitsweise dieses Desks“: Fokus, Home = Notes & Docs, ArrowRight +1 = Tasks, +2 = Projects, End = Sources; danach Escape. **Ansichts-Rad im Projekt reagiert verzögert** – nach jedem Pfeil kurz warten. Task Desk: Knopf „Eisenhower-Matrix“ legt eine Matrix als Pad an; Karten per `locator.dragTo('.mcell--tl|tr|bl|br')` einsortieren; Kartenfenster per Klick auf den Kartentitel. Menüzeile bei Maus messen: `getByRole('menuitem').last().hover()`. **Achtung:** Änderungen an `look.ts`/`App.tsx` laden die Seite neu (Testdaten weg); CSS-Änderungen nicht.
>
> **Kontrast-Messer** `web/scripts/kontrastMesser.js` wie V261; seit V262 löst `darstellung` die Designvariablen über ein Probe-Element auf (wie `App.tsx`) und rechnet die Knopfflächen über dem Chip-Ton mit. Darstellungen: `light`, `dark`, `aero`, `amiga`, `aqua`, `atari`, `beos`, `macos9`, `next`, `snowleopard`, `system7`, `terminal`, `ubuntu`, `win2000`, `winxp`.
>
> Sonst wie V261: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V262:** **1378** grün (**107** `*.test.ts`, neu `titelleiste` mit 13 Prüfungen), `npx tsc --noEmit -p .` sauber.

## Was in V262 geschah

1. **Docs geprüft:** alle 30 ohne neue Kommentare. Enrico: „wir bauen nach deinen Vorschlägen“.
2. **Gemessen, danach ohne Befund in allen 15 Darstellungen:** Sources-Desk (10 Slots, 1 aktiv), Cockpit, To-do mit erledigtem Eintrag, Eisenhower-Matrix mit Karten in drei Feldern, Kartenfenster, Einstellungsmenü (Hauptmenü + 8 Untermenüs, jeweils mit Maus über einer Zeile).
3. **Allgemeine Regeln gebaut** (Einzelheiten im Lastenheft „Gebaut V262“):
   - **Titelleisten** aktiv und inaktiv auf jeder Verlaufsstufe ≥ 4,5 : 1 (Aqua, Mac OS 9, Snow Leopard, Ubuntu, Windows 2000, XP).
   - **Knopfschrift verschachtelt:** 18 Retro-Regeln (`.win__bar button`, `.menu__list button:hover` …) setzen `--btn-ink`; `--name-accent` in Retro-Knöpfen = `--btn-ink`.
   - **Akzent-Tinte in Retro-Designs** auch gegen 8 % dunklere Fläche (`inkGrounds`, `RETRO_SHADE`).
   - **Kartenfenster/offene Notiz:** Neumorph-Knöpfe nur hell/dunkel, hellste Stufe schwächer, Schrift `--strong`; `chipButtonGrounds` und `cssHex` (Variablen aufgelöst); `--chip-tone` (Amiga 0,5).
   - **Schilder auf Karten** mit Grund aus `--panel`; Terminal: in umgekehrten Knöpfen ohne Grund.
   - **Menüzeile bei Maus** lesbar (Aqua, Snow Leopard, Ubuntu, Windows 2000), Amiga-Menü mit eigenen Schriftvariablen, Terminal-Menüzeile bei Fokus umgekehrt.
4. APP_VERSION V262, Handbuch Kap. 11 + Änderungsverzeichnis, Lastenheft „Gebaut V262“, Live-Projekt V262 (234 F-Punkte, 186 fertig, 18 teilweise, 26 offen).

## Offen für V263

- **Noch nicht gemessen:** Notiz geöffnet im Pad (Notes & Docs), Kanban-Board mit Karten (auch erledigte), Docs-Desk mit offenem Dokument, Kalender/Stechuhr-Fenster – jeweils in allen 15 Darstellungen.
- **Aus V260 weiter offen:** `ktag--plain` in erledigter Karte nur per Regel; erledigte Karten auf dunklem Silber (Unterschied über Durchstreichen/Haken) – Enrico fragen; Panel-eigene Akzentfarbe (`PanelFrame` tint) rechnet `--muted-chip` nicht neu.
- **Fragen an Enrico (nur mit seiner Antwort):** Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“ ändern?; Amiga-Signalrot fast weiß (`#fff2ef`) – reicht das, oder Amiga-Auswahlzeile dunkler?
- **Nach dem 04.12.:** F-116 bauen (3 Schritte).

## Prüfliste für Enrico (zusätzlich zu V77–V261, ab 07.12.)

- **Sources-Desk in Retro-Designs:** Slot-Namen auch in inaktiven Titelleisten gut lesbar; Windows 2000 aktiv dunkel links, inaktiv hellgrau; Zähler „10“ in der Titelleiste (Ubuntu, Terminal) lesbar.
- **Cockpit in Retro-Designs:** Kachel- und Zeilennamen in Knopfschrift; Überschrift „Cockpit“ gut lesbar.
- **Kartenfenster dunkel:** Knöpfe weniger hell, Schrift kräftig; Retro-Designs: Knöpfe im Aussehen des Designs; Amiga: Kartenfenster weniger silbrig.
- **Matrix/Kanban:** Schilder „wichtig“/„dringend“ mit dunklem Grund (dunkel) bzw. hellem Grund (hell).
- **Einstellungsmenü:** Zeile unter der Maus in Aqua, Snow Leopard, Ubuntu kräftiger; Amiga-Menü schwarz auf Weiß; Terminal: Zeile mit Fokus umgekehrt.
