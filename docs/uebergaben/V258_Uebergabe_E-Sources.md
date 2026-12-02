# Übergabe V258 → V259 E-Sources

Stand: 02.12.2026 · Chat V258 · Nächster Chat: **V259 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V259 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V258“**, **F-116** (entschieden V251), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V253_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie dort plus Doc V245 und Doc V247). Stand V258: neueste Kommentare vom 28./29.11. (Docs 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33), alle verarbeitet.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt (Termin Fr 04.12.). Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1 hell und dunkel) – dafür gibt es jetzt den Messer unten.
>
> **F-116 (Feierabend-Schalter, Case-Vorlagen)** wird **nach dem 04.12.** gebaut (Datenmodell → Ausblenden überall → Vorlagen). Bis dahin kleine offene Punkte (unten), Funktion vor Design. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178`, `timeout_ms: 180000`; Summe `grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. **Löschen im Projektordner ist gesperrt.** Kein „↔“ o. Ä. in Quelltext-Kommentaren ohne U+FE0E (Test `textzeichen`).
>
> **Browser (eingebauter Browser):** wie V257 (`http://localhost:2910/?test=voll&lang=de`, `setViewportSize({width:1440,height:900})`, `es.projectSplit` z. B. `{"mode":"side","view":"decide"}` vor dem Neuladen – gilt für die rechte Seite; Ansichts-Schlüssel: gantt, risks, forms, net, psp, kanban, decide, brief, res, feedback, changes, layout, backlog, toc). Nach dem Neuladen **Escape**, Beispiel per `.pj__sample` (`evaluate(click)`), „Live-Projekt E-Sources“ per `evaluate` (Knopftext). Einladung zur Slotmaschine kommt nach 15 s („Später“ per `evaluate(click)`). Am Ende `setViewportSize(null)` und `es.projectSplit` entfernen.
>
> **Kontrast-Messer (V258):** Skript im Browser, das jede sichtbare Schrift misst (Deckkraft der Vorfahren multipliziert, Hintergrund durch Vorfahren gemischt, Farbverläufe: ungünstigste Farbstufe, `background-clip: text` überspringen, `aria-hidden`/`svg`/gesperrte Knöpfe überspringen; Ziel 4,5 bzw. 3 bei ≥ 24 px oder fett ≥ 18,66 px). **Wichtig:** Hell/Dunkel von Hand per `dataset.theme` umschalten, dann (a) **warten, bis alle `CSSTransition` vorbei sind** (sonst Messung mitten im Farbübergang → falsche 1,1 : 1) und (b) **`--accent-ink` mit umsetzen** (die App rechnet sie nur bei echtem Wechsel; Silber: hell `#5c5e62`, dunkel `#c8ccd6`; Werte per `node -e "require('$HOME/vt2/out/look.js').accentInk(...)"`).
>
> Sonst wie V257: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V258:** **1342** grün (**101** `*.test.ts`), `npx tsc --noEmit -p .` sauber.

## Was in V258 geschah

1. **Docs geprüft:** alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico. Alle kleinen Punkte aus V249–V257 waren schon erledigt; die übrigen offenen F-Punkte warten auf Enricos Prüfung oder eine Entscheidung (F-210 L6 „Dock-Ort“ ausdrücklich „später“).
2. **Lesbarkeitsprüfung aller 14 Projektansichten** (zwei Seiten, hell und dunkel, per Skript). Drei Funde, je als allgemeine Regel gebaut:
   - **Zurückgenommen statt durchsichtig** (`App.css` Ende, `--faded`): Zustände nie per `opacity`; 37 Regeln umgestellt (Netzplan erledigt vorher 3,6 : 1, Änderungen abgeschlossen 3,3 / 4,1 : 1). Test `zurueckgenommen.test.ts` – neue Zustands-Regel mit opacity scheitert, außer sie steht mit Grund in `ERLAUBT`.
   - **Akzent-Tinte** (`look.ts` `accentInk`, App setzt `--accent-ink`, `--accent-ink-light`): Schrift in Akzentfarbe immer ≥ 4,5 : 1; 46 Stellen umgestellt. Silber ab Werk war auf Hell 1,5 : 1 („Hebel ziehen“, „Später“). Test `akzenttinte.test.ts`.
   - **Blatt wie Papier** (`.paper` nach `.paper { container … }`): Farben des hellen Modus auf jedem Blatt; Kästchen der Formular-Blätter jetzt für alle Blätter.
   - Nachmessung: alle 14 Ansichten hell und dunkel ohne Befund.
3. APP_VERSION V258, Handbuch Kap. 11 + Änderungsverzeichnis, Lastenheft „Gebaut V258“, Live-Projekt V258 (234 F-Punkte, 186 fertig, 18 teilweise, 26 offen).

## Offen

- **Fragen an Enrico (nur mit seiner Antwort):** mit welchem Browser er den Bericht als PDF sichert (falls dort Leerseiten bleiben); Spruch „Bereit, wenn du es bist.“ ändern?
- **Messer ausweiten (kleine Punkte):** bisher nur Projektansichten + Einladung gemessen. Noch messen: Desk (Portale, Launcher), Notizen/Pads, Task Desk (Kanban, Kalender, Zeitleiste), Cockpit, Einstellungen, Uhr/Kalender – hell und dunkel. Glasknöpfe der Kopfleiste (`.tb-…`) behielten reine Akzentfarbe als Schrift – dort mit hellem Modus und Silber nachsehen.
- **Retro-Designs:** `--faded` = ihr `--muted`; Akzent-Tinte nutzt dort `BACKGROUND` – nicht im Browser gemessen.
- **Nicht im Browser auslösbar:** Rückdreh-Regel des Rads (V257) – nur Logik und Konstante getestet.
- **Nach dem 04.12.:** F-116 bauen (3 Schritte).

## Prüfliste für Enrico (zusätzlich zu V77–V257, ab 07.12.)

- **Heller Modus, Akzentfarbe Silber:** Einladung zur Slotmaschine – „Hebel ziehen“ und „Später“ gut lesbar (dunkles Silbergrau).
- **Netzplan mit erledigten Kästen, Änderungen mit abgeschlossenen Zeilen:** grau, deutlich blasser als normale Schrift, aber gut lesbar.
- **Dunkler Modus, Steckbrief:** „Unterschreiben“ hell wie „Medien“; Kästchen auf allen Blättern gleich (rotes Häkchen).
