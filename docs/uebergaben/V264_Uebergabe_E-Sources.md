# Übergabe V264 → V265 E-Sources

Stand: 05.12.2026 · Chat V264 · Nächster Chat: **V265 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V265 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V264“**, **F-116** (Schritt 1 ✓, Schritt 2 Teil 1 ✓), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V263_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie in `V253_Uebergabe_E-Sources.md` plus Doc V245 und Doc V247). Stand V264 (geprüft 05.12.): neueste Kommentare weiter vom 28./29.11. (Docs 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33), alle verarbeitet; die übrigen 25 ohne Kommentare.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt. Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1) mit dem Kontrast-Messer. Enrico: **„wir bauen nach deinen Vorschlägen“** – Vorschläge ohne Rückfrage umsetzen.
>
> **Danach F-116 weiterbauen:** Schritt 2 Rest, dann Schritt 3 (siehe unten „Offen“). Funktion vor Design; neue Oberflächen gleich in allen 15 Darstellungen messen. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178` vor `npx tsc`, `timeout_ms: 180000`; Summe `grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. **Löschen im Projektordner ist gesperrt.** Dateien direkt per `device_bash` (Python-Anker) schreiben; Anker nie mitten in einem Kommentar enden lassen.
>
> **Browser (eingebauter Browser):** wie V263 (`browser_repl`, `http://localhost:2910/?test=voll&lang=de`, `setViewportSize({width:1440,height:900})`, am Ende `null`). Suche: **Meta+K**, dann `getByRole('combobox').first().fill(…)`, Treffer per `getByRole('option', {name: …}).click()`. **Einrichten für F-116 (V264 bewährt, als `globalThis.awSetup` anlegen):** Suche „Arbeit · Feierabend“ › Option klicken (ohne Arbeits-Space öffnet sich der Dialog) › `dialog.cases` › `getByRole('textbox', {name:'Neuer Space'})` „Geschäftlich“ + Enter, „Privat“ + Enter › Auswahl „Space von Desk „Main Desk““ bzw. „„Desk 2 (Test)““ per `selectOption({label:'Geschäftlich · Arbeit'})` › Häkchen „Feierabend nach Zeitplan“ › „Fertig“. Rad „Arbeitsweise dieses Desks“: **End = Source Desk**, Home = Notes & Docs. Rad „Arbeit · Feierabend“: Home = Arbeit, End = Feierabend. `messAlle(sels)` als `p.evaluate` mit Import `/scripts/kontrastMesser.js?v=…`, je Darstellung `darstellung(t)` und `messen(el)` für die ersten 2 Treffer je Selektor, Fehler gruppiert; am Ende `darstellung('dark')`. Testdaten gehen bei Änderungen an `App.tsx` meist verloren – vorher prüfen, ob `.tb-awbox` noch da ist.
>
> **Kontrast-Messer** `web/scripts/kontrastMesser.js` wie V263. Darstellungen: `light`, `dark`, `aero`, `amiga`, `aqua`, `atari`, `beos`, `macos9`, `next`, `snowleopard`, `system7`, `terminal`, `ubuntu`, `win2000`, `winxp`.
>
> Sonst wie V263: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V264:** **1392** grün (**109** `*.test.ts`, neu `afterWork.test.ts` mit 11 Prüfungen), `npx tsc --noEmit -p .` sauber.

## Was in V264 geschah

1. **Docs geprüft** (05.12.): alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico.
2. **F-116 Schritt 1 – Datenmodell** (`workspace/afterWork.ts`, Dateiformat **18**): `Space.work`, `deskSpaces`, eigener Space an Portal (`sphere`), Pad, Sheet, Notiz, Dokument, Projekt (`space`, '' = bewusst ohne, fehlt = erbt), Erbe-Funktionen `spaceOf…`, Zeitplan `workPlan`, Stellung `afterWork` (geräteeigen), `isOff`, `setOff`, `asksBack`, `setWorkPlan`, `tidyHand`, `offFilter`, `cleanSpaces`, `carrySpaces`. Aktionen in `useWorkspace.ts`: `deskSpace`, `ownSpace`, `spaceWork`, `workPlan`, `afterWork`, `afterWorkTidy`.
3. **F-116 Schritt 2 Teil 1:** Dialog „Spaces und Cases“ (Häkchen „Arbeit“, „Space der Desks“, Zeitplan), Rad „Arbeit · Feierabend“, Alt/⌥+Umschalt+F, Suche, Rückfrage „Jetzt doch arbeiten?“, Ausblenden von Desks, Portalen (Hinweis mit „Jetzt arbeiten“) und Pads. Einzelheiten: Lastenheft „Gebaut V264“.
4. **Allgemeine Regeln beim Prüfen:** Popups aus der Kopfleiste an `body` hängen; eigenes Umschalten löst keine Zeitplan-Meldung aus; Zeitplan setzen = dem Plan folgen.
5. **Gemessen ohne Befund in allen 15 Darstellungen:** Rad, Rückfrage, Feierabend-Hinweis im Portal, Dialog mit allen neuen Abschnitten.
6. APP_VERSION V264, Handbuch Kap. 2 (Arbeit · Feierabend), 12, 14; Hilfe-Eintrag `afterWork` (DE/EN); Lastenheft F-116 + „Gebaut V264“; Live-Projekt V264 (234 F-Punkte, 186 fertig, 18 teilweise, 26 offen).

## Offen für V265

- **F-116 Schritt 2 Rest** (Ausblenden über `AW.offFilter(ws, awNow)` – in `App.tsx` stehen `offF`, `awOff`, `awSwitch`, `setAfterWork`):
  - Notizen/Sheets in Listen (Notes & Docs Desk, Task Desk „Aufgaben-Sheets“, „Alle Aufgaben“, Cockpit „Notizen“/„Aufgaben“), Dokumente (Docs-Liste), Projekte (Project Desk, Projekt-Filter), **Suchtreffer** (zentrale Suche und Projekt-Suche), **Erinnerungen und fällige Aufgaben** (Uhr, Meldungen), Dock-Pads.
  - Leerer Desk im Feierabend (z. B. Notes & Docs Desk ohne sichtbares Pad): Hinweis „Feierabend“ mit „Jetzt arbeiten“ am Ort.
  - **Eigener Space einzelner Elemente** („Space: …“ im Portal-⋮ und im Kartenfenster/Sheet-Menü, Aktion `ownSpace`; Auswahl „wie Desk (…)“, „ohne Space (privat)“, Spaces).
  - Desk-Wechsel im Feierabend schließt einen offenen Dialog (beim Prüfen gesehen, als der Main Desk Arbeit wurde) – Wechsel erst nach dem Schließen.
  - Tour-Schritt (Tour „Spaces und Cases“ bzw. Kopfleiste) und Glossar-Begriff „Feierabend“.
- **F-116 Schritt 3:** Case-Vorlagen V1 („Als Vorlage speichern …“ am Case: Space, Layouts mit Portal-Adressen, hervorgehobene Gruppe) und V2 (Recherche, Projektarbeit, Lernen – Inhalte vor dem Anlegen zeigen).
- **Aus V260 weiter offen:** `ktag--plain` in erledigter Karte nur per Regel; Panel-eigene Akzentfarbe (`PanelFrame` tint) rechnet `--muted-chip`/`--accent-ink-chip` nicht neu.
- **Noch nicht gemessen:** Stechuhr bei laufender Zeit, Kalender in Wochenansicht, Notizen mit Erinnerung/Quelle/Dokument am Chip, andere Akzentfarben als Silber.
- **Fragen an Enrico (nur mit seiner Antwort):** Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“ ändern?; Amiga-Signalrot fast weiß (`#fff2ef`) – reicht das?; erledigte Karten auf dunklem Silber – so lassen?

## Prüfliste für Enrico (zusätzlich zu V77–V263, ab 07.12.)

- **Spaces und Cases** (Suche „Spaces und Cases“): neuer Space „Geschäftlich“ hat gleich das Häkchen „Arbeit“; unten „Space der Desks“ und „Zeitplan für den Feierabend“.
- **Rad „Arbeit“** in der Kopfleiste erscheint, sobald ein Space „Arbeit“ ist; **Alt/⌥+Umschalt+F** schaltet um.
- **Feierabend:** Portale eines Arbeits-Desks zeigen „Feierabend – gehört zu „Geschäftlich“, ruht bis zur Arbeit“ mit „Jetzt arbeiten“; Pads bleiben zu; ein Arbeits-Desk verschwindet aus „Desk wechseln“, ein offener wechselt zum privaten Desk.
- **Zeitplan an** (Sa/So frei): am Wochenende oder nach 17:30 steht das Rad auf „Feierabend“; „Arbeit“ fragt erst „Jetzt doch arbeiten?“ – „Feierabend lassen“ dreht das Rad zurück.
- **Nichts geht verloren:** „Arbeit“ holt alle Portale und Pads unverändert zurück.
