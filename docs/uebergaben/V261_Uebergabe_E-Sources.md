# Übergabe V261 → V262 E-Sources

Stand: 02.12.2026 · Chat V261 · Nächster Chat: **V262 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V262 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V261“**, **„Gebaut V260“**, **F-116** (entschieden V251), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V253_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie dort plus Doc V245 und Doc V247). Stand V261: neueste Kommentare vom 28./29.11. (Docs 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33), alle verarbeitet; die übrigen 25 ohne Kommentare.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt (Termin Fr 04.12.). Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1) mit dem Kontrast-Messer.
>
> **Danach zuerst die offenen Messfunde unten** (Sources-Desk und Cockpit in den Retro-Designs), dann Kartenfenster/Matrix/To-do mit Inhalt in den Retro-Designs, Einstellungsmenü in allen 15 Darstellungen. **F-116** erst **nach dem 04.12.** (Datenmodell → Ausblenden überall → Vorlagen). Funktion vor Design. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178`, `timeout_ms: 180000`; Summe `grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. **Löschen im Projektordner ist gesperrt.** Kein „↔“ o. Ä. in Quelltext-Kommentaren ohne U+FE0E. Neue Dateien: in der Cloud schreiben, nach `/mnt/user-data/outputs/` kopieren, per `device_commit_files` ins Repo.
>
> **Browser (eingebauter Browser):** `browser_repl`; zuerst `browser.show()` (sonst laufen Seiten nicht). `http://localhost:2910/?test=voll&lang=de`, `setViewportSize({width:1440,height:900})`. Beispiel per `.pj__sample` (evaluate click; ColorGentlemen ist abgeschlossen und gewählt). Rad „Ansicht des gewählten Projekts“ (14 Stufen: Fokus, Home, ArrowDown); Rad „Arbeitsweise dieses Desks“: Home = Notes & Docs, +1 Tasks, +2 Projects, End = Sources; danach Escape. Cockpit: Knopf `/Cockpit öffnen/`.
>
> **Kontrast-Messer** `web/scripts/kontrastMesser.js`: im Browser `page.evaluate` mit einem **String** (Funktion mit Rückgabe kam als null an): `` `(async()=>{ const m = await import('/scripts/kontrastMesser.js'); await m.darstellung('amiga'); return JSON.stringify(m.messen(document.querySelector('body'),{max:400})); })()` ``. Seit V261 beendet `darstellung` Übergänge per `finish()` – 15 Darstellungen in rund 10 s. Darstellungen: `light`, `dark`, `aero`, `amiga`, `aqua`, `atari`, `beos`, `macos9`, `next`, `snowleopard`, `system7`, `terminal`, `ubuntu`, `win2000`, `winxp`. Fehler nach `wo + schrift/grund` gruppieren. **Achtung:** Jede Änderung an CSS oder Messer lädt die Seite neu (Testdaten weg, Beispiel neu anlegen). Probe-CSS vorab über ein eingefügtes `<style id="v261probe">`.
>
> Sonst wie V260: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V261:** **1365** grün (**106** `*.test.ts`, neu `knopfschrift`, `signalschrift`, `kartenflaeche`), `npx tsc --noEmit -p .` sauber.

## Was in V261 geschah

1. **Docs geprüft:** alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico.
2. **Messer:** Übergänge hingen im Browser-Fenster (43 offen) → `finish()` statt Abwarten.
3. **Gemessen ohne Befund (nach den Korrekturen), jeweils hell, dunkel und 13 Retro-Designs:** Projektliste (abgeschlossenes Projekt gewählt), alle 14 Projektansichten, Notes & Docs Desk, Task Desk.
4. **Allgemeine Regeln gebaut** (Einzelheiten im Lastenheft „Gebaut V261“):
   - **Knopfschrift in Retro-Designs:** `--btn-ink`/`--btn-danger` in jeder Retro-Knopfregel; in Knöpfen `--text`, `--strong`, `--muted`, `--faded`, `--muted-sel` = `--btn-ink`, `--danger-text` = `--btn-danger`. Test `knopfschrift`.
   - **Signalschrift = `--danger-text`** (≈ 25 feste Rottöne umgestellt), „über Kapazität“ = Fläche `--danger-text`, Schrift `--panel`; `--danger-text` hell `#9e1f18`, Amiga `#fff2ef`, NeXT `#800000`. Test `signalschrift`.
   - **Karten-/Chip-Flächen** setzen `--muted-chip`/`--faded-chip` (14 Stellen, u. a. Netzplan). Test `kartenflaeche`.
   - **Notizblock-Pad:** Kopf ohne Aufhellung/Akzentschleier; Retro-Fläche ohne Schriftbeimischung.
   - Amiga `--muted` `#f5f8ff`, Amiga `--tint` `0, 0, 0`, Ubuntu-Kopfleiste mit eigenen Schriftvariablen, Test-Plakette auf `--panel`.
5. APP_VERSION V261, Handbuch Kap. 11 + Änderungsverzeichnis, Lastenheft „Gebaut V261“, Live-Projekt V261 (234 F-Punkte, 186 fertig, 18 teilweise, 26 offen).

## Offen – Messfunde für V262 (Sources-Desk mit 10 Slots, Cockpit; hell/dunkel ohne Befund)

- **Slot-Titelleiste `.win__bar` (Slotname `.win__area`, `.win__name--sub`):** aqua `#8a8a8a`/`#e2e2e2` 2,66; macos9 `#777`/`#e4e4e4` 3,52; snowleopard `#777`/`#d0d0d0` 2,9; ubuntu `#c9c5bd`/`#5f5e5a` 3,77; win2000 Weiß auf `#a6caf0`/`#c0c0c0` (inaktive Titelleiste) 1,7–1,8; winxp Weiß auf `#3d95ff` 3,0 bzw. `#a2b6e9` 2,0. → vermutlich Regel „Titelleiste setzt ihre Schriftvariablen“ wie Ubuntu-Kopfleiste; inaktive Leisten (win2000/winxp) brauchen dunkle Schrift.
- **Überlauf-Zähler `.ovf__knob .ovf__n`** in der Titelleiste: terminal `#dee0e6` auf `#dee0e6` 1,0 (umgekehrter Knopf – Zähler setzt wohl feste Farbe statt Knopfschrift); ubuntu `#3c3c3c` auf `#3c3b37`/`#5f5e5a` 1,0–1,7.
- **Cockpit:** Kachel- und Zeilennamen `.radar__front`, `.overview__name` (Knöpfe): Schrift `#686a6f`/`#5c5e62`/`#64666b` (gedämpft, gesetzt vermutlich per eigener Farbe oder `--fx`) auf Retro-Knopfflächen 3,7–4,1 (aero, aqua, beos, macos9, snowleopard, ubuntu, winxp); **Amiga** `#c8ccd6` auf Weiß 1,61. Überschrift „Cockpit“ `.overview__head .overview__name` 4,0–4,5 in 11 Retro-Designs. → prüfen, woher die Farbe kommt (wahrscheinlich Fokus-Farbe/Akzent-Silber als Schrift statt `--btn-ink`).
- **Noch nicht gemessen:** Kartenfenster, Matrix, To-do mit erledigtem Eintrag in den Retro-Designs; Einstellungsmenü (8 Untermenüs) in 15 Darstellungen; Notiz geöffnet im Pad.
- **Aus V260 weiter offen:** `ktag--plain` in erledigter Karte nur per Regel; erledigte Karten auf dunklem Silber (Unterschied über Durchstreichen/Haken) – Enrico fragen; Panel-eigene Akzentfarbe (`PanelFrame` tint) rechnet `--muted-chip` nicht neu.
- **Fragen an Enrico (nur mit seiner Antwort):** Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“ ändern?; **neu:** Amiga-Signalrot ist jetzt fast weiß (`#fff2ef`), weil die Auswahlzeile sonst zu hell ist – reicht ihm das, oder soll die Amiga-Auswahlzeile dunkler werden?
- **Nach dem 04.12.:** F-116 bauen (3 Schritte).

## Prüfliste für Enrico (zusätzlich zu V77–V260, ab 07.12.)

- **Retro-Designs, Projektliste:** abgeschlossenes Projekt auswählen – Name in Amiga (weißer Knopf) und Terminal (Fokus) gut lesbar.
- **Gantt/Inhalt/Ressourcen:** rote Hinweise (kritisch, überfällig, „Pflichtfelder leer“, „über Kapazität“) in jedem Design gut lesbar, auch auf der ausgewählten Zeile; Amiga: fast weiß.
- **Netzplan dunkel:** erledigte Kästen gut lesbar.
- **Notizblock-Pad dunkel:** Kopf etwas dunkler als vorher, Reitername gut lesbar; „vorn“ an der Akzentlinie erkennbar.
- **Ubuntu:** Desk-Name in der dunklen Kopfleiste hell.
