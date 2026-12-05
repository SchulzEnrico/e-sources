# Übergabe V263 → V264 E-Sources

Stand: 05.12.2026 · Chat V263 · Nächster Chat: **V264 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V264 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V263“**, **„Gebaut V262“**, **F-116** (entschieden V251, **jetzt baubar** – der Termin 04.12. ist vorbei), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V253_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie dort plus Doc V245 und Doc V247). Stand V263 (geprüft 02. und 05.12.): neueste Kommentare vom 28./29.11. (Docs 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33), alle verarbeitet; die übrigen 25 ohne Kommentare.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt. Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1) mit dem Kontrast-Messer. Enrico: **„wir bauen nach deinen Vorschlägen“** – Vorschläge ohne Rückfrage umsetzen.
>
> **Danach F-116 bauen** in den drei Schritten aus dem Lastenheft (Datenmodell → Ausblenden überall → Vorlagen), Funktion vor Design; neue Oberflächen gleich in allen 15 Darstellungen messen. Daneben die Reste unten. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178`, `timeout_ms: 180000`; Summe `grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. **Löschen im Projektordner ist gesperrt.** Kein „↔“ o. Ä. in Quelltext-Kommentaren ohne U+FE0E. Dateien lassen sich direkt per `device_bash` (Heredoc/Python) im Repo schreiben. **Achtung beim Einfügen per Python-Anker:** Anker nie mitten in einem Kommentar enden lassen (V263: eingefügte Zeilen landeten in einem `/* … */`, Vite brach mit „Unknown word“ ab).
>
> **Browser (eingebauter Browser):** `browser_repl`; zuerst `browser.show()`. `http://localhost:2910/?test=voll&lang=de`, `setViewportSize({width:1440,height:900})`, am Ende `setViewportSize(null)`. Bewährte Hilfsfunktionen (in einem Aufruf anlegen, `globalThis.…`): `messAlle()` (15 Darstellungen, ca. 10 s, Fehler gruppiert nach `wo` letzte 2 Glieder + `schrift/grund`; Import mit `?v=Date.now()` gegen Zwischenspeicher), `zeige()`, `nur()` (nur Designs mit Befund), `deskModus(n)` (Rad „Arbeitsweise“: Home, n × ArrowRight, Escape; 0 = Notes & Docs, 1 = Tasks, 2 = Projects), `notizAnlegen()` („Neue Notiz“, Text, Aufgabe, Liste, „wichtig“). Task Desk: Knopf „Kanban-Board …“ legt ein Board als Pad an; Karten per Spalte (`region` „Spalte „Offen“…“) › „Karte hinzufügen“, `insertText`, Enter, Escape; erledigte Karten über „1 erledigt“ aufklappen. Docs: Rad „New – Inhalt“ Home + ArrowRight + Enter öffnet das Menü „Doc“ (Neues Text-Dokument / Neue Tabelle). **Gerätespeicher `esource.docs` ist echt** – vorher Schlüssel merken (`getAllKeys` im Speicher `files`), nach „Dokument entfernen“ 15 s warten oder übrig gebliebene eigene Schlüssel löschen und vergleichen. Uhr: Knopf „Uhr, …“, Rad „Timer und Stechuhr oder Kalender“. Ein Script darf höchstens 45 s laufen – nicht mehr als zwei `messAlle()` je Aufruf. `tab.hover(x, y)` nur innerhalb des Bildes (1389 × 868 bei 1440 × 900). Testdaten gehen bei Änderungen an `App.tsx`/`look.ts` verloren (Seite lädt neu), auch sonst gelegentlich.
>
> **Kontrast-Messer** `web/scripts/kontrastMesser.js` wie V262; seit V263 setzt `darstellung` auch `--accent-ink-chip`. Darstellungen: `light`, `dark`, `aero`, `amiga`, `aqua`, `atari`, `beos`, `macos9`, `next`, `snowleopard`, `system7`, `terminal`, `ubuntu`, `win2000`, `winxp`.
>
> Sonst wie V262: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V263:** **1381** grün (**108** `*.test.ts`, neu `docStoreKeys` mit 3 Prüfungen), `npx tsc --noEmit -p .` sauber.

## Was in V263 geschah

1. **Docs geprüft** (02. und 05.12.): alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico.
2. **Gemessen, danach ohne Befund in allen 15 Darstellungen:** offene Notiz im Pad (Entwurf, gespeichert, erledigt, Maus über Knopf, zwei Pads offen), Kanban-Board mit Karten in allen Spalten inkl. erledigter (Maus über Karte und „Karte hinzufügen“, Tastaturfokus, Tooltip), Notes & Docs Desk mit Menü „Doc“, offenem Word-Dokument (Bearbeiten und Ansicht, Maus über Link) und offener Excel-Tabelle, Meldung „entfernt · Rückgängig“, Uhr-Fenster (Kalender und Timer/Stechuhr).
3. **Allgemeine Regeln gebaut** (Einzelheiten im Lastenheft „Gebaut V263“):
   - **Chip-Ton immer über der Fläche des Designs** (`--chip-ground-a/b`, gesetzt am Notizblock-Pad) – gewählte Notiz, offene Notiz, Speicherleiste, Kartenfenster; nie über der aufgehellten Notizblock-Fläche.
   - **`--accent-ink-chip`** (App und Messer rechnen es wie `--muted-chip`); Chip-Ton-Flächen setzen `--accent-ink` darauf.
   - **Gewählte Notiz** trägt die Schrift des Designs (`--chip-ink` an `.pad .nblock__list`).
   - **Retro-Designs:** gedrückte Werkzeugleisten-Knöpfe und gewählter Kalendertag im `button.on`-Look des Designs (13 Selektoren erweitert); Ubuntu und Mac OS 9 `button.on` dunkler; in Retro-Knöpfen `--accent-ink` = `--btn-ink`.
   - **Durchsichtige Hover-Flächen** (`.kcol__add`, `.kcard__main`) nur in Hell/Dunkel.
   - **Gewählter Reiter** auf der Notizblock-Fläche hell/dunkel in `--strong`.
   - **Links ohne eigene Farbe** in `--accent-ink` (`:where(a:link, a:visited)`).
4. **Funktionsfehler behoben:** „Dokument entfernen“ löschte die gespeicherten Fassungen nie – jetzt `Dc.storedKeys(doc)` (Inhalt + Fassungen) in `App.tsx` `removeDoc`. Test `docStoreKeys`.
5. APP_VERSION V263, Handbuch (Kap. 5 „Dokument entfernen“, Kap. 11 zwei Einträge, Änderungsverzeichnis), Lastenheft „Gebaut V263“, Live-Projekt V263 (234 F-Punkte, 186 fertig, 18 teilweise, 26 offen).

## Offen für V264

- **F-116 bauen** (3 Schritte, siehe Lastenheft).
- **Aus V260 weiter offen:** `ktag--plain` in erledigter Karte nur per Regel; Panel-eigene Akzentfarbe (`PanelFrame` tint) rechnet `--muted-chip`/`--accent-ink-chip` nicht neu.
- **Noch nicht gemessen:** Stechuhr bei laufender Zeit („Kommen“ gedrückt), Kalender in Wochenansicht, Notizen mit Erinnerung/Quelle/Dokument am Chip, andere Akzentfarben als Silber (Messer: `darstellung(t, '#rrggbb')`).
- **Fragen an Enrico (nur mit seiner Antwort):** Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“ ändern?; Amiga-Signalrot fast weiß (`#fff2ef`) – reicht das?; erledigte Karten auf dunklem Silber (Unterschied über Durchstreichen/Haken) – so lassen?

## Prüfliste für Enrico (zusätzlich zu V77–V262, ab 07.12.)

- **Offene Notiz, dunkles Design:** gewählte Notiz in der Liste und die geöffnete Notiz sind jetzt dunkler als die hellgraue Notizblock-Fläche (wie das Kartenfenster); Schrift, Knöpfe und Schild „Entwurf“ gut lesbar.
- **Retro-Designs, Formatleiste:** „Liste“/„Aufgabe“ gedrückt zeigt den gedrückten Look des Designs (Amiga orange, Ubuntu dunkles Orange, Terminal umgekehrt).
- **Retro-Designs, Kanban:** Maus über Karte oder „Karte hinzufügen“ – der Knopf bleibt im Aussehen des Designs.
- **Kalender (Uhr), Amiga:** heutiger/gewählter Tag orange mit schwarzer Zahl.
- **Dokument öffnen:** „In Word öffnen“ in Akzentfarbe statt Browser-Blau.
- **Dokument entfernen:** nach 15 s ist es samt Fassungen aus dem Gerätespeicher verschwunden (Rückgängig innerhalb der Frist holt es zurück).
