# Übergabe V196 → V197 E-Sources

Stand: 29.11.2026 · Chat V196 · Nächster Chat: **V197 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V197 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V196“**, **„Gebaut V195“**, **F-90**, **F-91**, **F-246**, **F-250**, **F-148** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, dazu das Doc V195 wie in `V195_Uebergabe_E-Sources.md` – nur auf neue Kommentare prüfen, in V196 keine neuen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V197:** die in V196 gebauten Timer **im Browser (Testmodus) prüfen** – in V196 hing Enricos Dev-Server (Module blieben „offen“, Seite leer); siehe „Prüfung im Browser“ unten. Danach kleine offene Punkte (siehe „Offen“, Funktion vor Design). Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V196: **1016** grün (**63** `*.test.ts`). `npx tsc --noEmit -p .` sauber.

**PDF eines Docs ablegen:** wie V195 (`$HOME/pdf/x.md` → pandoc → soffice). In `docs/Arbeitspakete` liegen **56** Entscheidungs-PDFs (V196: `V195_Mehrere_Timer.pdf` mit Antworten neu erzeugt, kein neues Doc).

**Browser-Hinweise V196:** `browser.tabs.create` mit example.com öffnen (kleiner Snapshot), dann `tab.page.goto(…, {waitUntil: 'domcontentloaded'})`. Lädt die App nicht: `page.requests()` und `r.response()` prüfen – bleiben `/src/…`-Module „offen“, hängt Vite; Enrico bitten, `npm run dev` neu zu starten.

## Prüfung im Browser (offen aus V196)

1. Kopfleiste: neben der Uhr „Fokus“ der kleine Knopf `.tb-ft__more` („+“). **Alt/⌥+R** öffnet `.tb-tl` („Alle Timer“, 0 / 5, Fokus liegt auf „Termin 15 min“).
2. „Ei 7 min“ → Meldung „Countdown „Ei“ läuft – 7 min.“ unter der Uhr; ohne Fokus-Timer zeigt die Uhr jetzt den Countdown (Uhr-Zeichen, „Ei“), `.tb-ft__more` leer („+“). Zweiter Countdown „Termin 15 min“ → „+1“.
3. In der Liste: Anhalten/Weiter, Beenden (Meldung „„Ei“ beendet.“, Fokus wandert in die Liste). Freier Countdown: Name + Minuten + Enter.
4. „Gemeinsamer Timer …“ → Formular (Name, Personen-Häkchen – im Testmodus Personen aus `?test=voll`, Karte), Esc schließt erst das Formular, dann die Liste und gibt den Fokus an den Knopf zurück. Starten → Zeile mit Teilnehmern, „Pause jetzt“ bucht bei gewählter Karte je Teilnehmer (Rückgängig an der Uhr).
5. Fokus-Timer starten → Uhr zeigt Fokus, „+n“ die übrigen; 5 Timer → „Schon 5 Timer – erst einen beenden.“
6. Cockpit › Regeln → Rad „Zeit“: eingebaute „Pause nach 90 Minuten“, „Pausen nach Arbeitszeitgesetz“ (nicht mehr unter „Portale“), „+ Timer-Regel“ anlegen, ändern (Zahl erst beim Verlassen), löschen mit Rückgängig.
7. Dokument im schmalen Portal-Tab: Name nur im Tab-Kopf, Umbruch „V195_“ / „Test.docx“.

## Technik V196

- **`workspace/timers.ts` (neu):** `CountTimer`, `TeamTimer`, `ExtraTimer`, `MAX_TIMERS = 5`, `WARN_MIN = 5`, `PRESETS`, `canAdd`/`countAll`, `newCount`/`countTick` (`warn` einmal, `done`), `newTeam`/`teamTick` (nach Pausenende neue Fokus-Phase, Ereignis `pauseEnd`), `teamToPause`, `teamStop`, `teamSkip`, `bookTeam`/`unbookTeam` (je Teilnehmer, eigene Person ohne `person`), `cleanMore`; Regeln: `timerRuleId`, `RULE_RANGE`, `cleanTimerRules`, `addTimerRule`, `changeTimerRule`, `dropTimerRule`/`putTimerRule`, `activeRules`, `breakMarks` (eingebaute 90 + eigene, sortiert), `cfgFor` (erste „every“-Regel setzt `every`).
- **`focusTimer.ts`:** `Run` (gemeinsame Felder), `elapsed`/`remaining`/`hold`/`resume` generisch; `tick(…, breakRule: boolean | number[])` mit `toldAt` (je Schwelle einmal je Strecke; altes `told` = 90), `Step.breakMin`.
- **`FocusTimer.tsx`:** Store `more`, `sound` (Gerät, Schlüssel `es-focus-timer-v1` unverändert); `openTimerList` (Alt/⌥+R in `App.tsx`); `cfgOf`/`marksOf` mit Regeln; `tickMore` jede Sekunde; `applyTeam` (Aktionen `teamBook`/`teamUnbook`); `front` = Timer mit kürzester Restzeit, wenn kein Fokus-Timer; Liste `.tb-tl` (Portal in `body`, Platz wie der Timer).
- **Regeln:** `RuleKind 'timer'`, `TIME_BUILTINS = ['pause', 'arbzg']`, `deleteRule`/`restoreRule` für `timer:`; `RuleGroup 'time'` (`ruleSet.ts`), `Rules.tsx` `timerFields` (beim Ändern `late` = übernehmen beim Verlassen/Enter), `switchGroup` gibt ohne Schalter `null`. Aktionen `timerRuleAdd`, `timerRuleChange`.
- **Datei:** `Workspace.timerRules`, `FILE_VERSION = 16`, Teil „settings“. **Fehler behoben:** `storage.ts` ließ beim Laden in `rulesOff` nur `ask`/`collect` zu – `invite`, `pause`, `arbzg` waren nach Neuladen wieder an.
- **Dokument-Tab:** `DocView` Prop `inTab`, `FileName` (exportiert aus `DocView.tsx`, `<wbr>` nach `_ - . ␣` und vor der Endung, `.fname__ext` nowrap), `PortalShow` `Head` Prop `file`.
- **Texte:** `TIMERS_TEXT`, `RULES_TEXT.timer*`, `RULE_SET_TEXT.groups.time`, Glossar `timer`, `countdown`, `teamTimer` mit Beispielen.

## Was in V196 passiert ist

1. Docs K14–V190 ohne neue Kommentare; Doc V195 noch offen → Enrico 17:58 „Wir bauen nach deinen Vorschlägen“ → M1–M11 mit den Vorschlägen gefüllt, M4 Alt/⌥+R, Hinweis „Umsetzung V196“ (kein neues Dateiformat für laufende Timer); PDF neu.
2. Dokument im schmalen Portal-Tab (V195 offen) behoben.
3. F-90 Rest (●) und F-91 ohne Konten (◐) gebaut, eigene Timer-Regeln, Gruppe „Zeit“, Lade-Fehler bei ausgeschalteten Regeln behoben. Neu `timers.test.ts` (8).
4. Hilfe, Glossar, Handbuch (Kap. 5, 6, 12, Änderungstabelle V196), Lastenheft (F-90, F-91, „Gebaut V196“), `APP_VERSION = 'V196'`, Live-Projekt V196 (218 F-Punkte, 157 fertig, 27 teilweise, 30 offen).
5. Browser-Prüfung nicht möglich: Vite auf Enricos Mac lieferte die Module nicht aus.

## Offen

- **Browser-Prüfung der Timer und Regeln** (siehe oben) – zuerst in V197.
- F-91 Abgleich über Geräte erst mit F-81 (Konten).
- Task Desk Solo mit Stage: Pads nur über einen View-Wechsel erreichbar (wie Note Desk Solo, V112).
- Word/Excel-Grenzen wie V194.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit`, Prüfdateien (F9).
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (aus V194).

## Prüfliste für Enrico (zusätzlich zu V77–V195, ab 07.12.)

- **Alle Timer:** „+“ neben „Fokus“ bzw. Alt/⌥+R → Liste; Countdown „Ei 7 min“ starten → Uhr zeigt „Ei“; nach 2 min „Termin 15 min“ → „+1“; 5 min vor Ende von „Termin“ Meldung „noch 5 min“, am Ende „ist fertig“ (mit Ton nur, wenn eingeschaltet).
- **Gemeinsamer Timer:** zwei Personen ankreuzen, Karte wählen, starten, nach einer Minute „Pause jetzt“ → in der Karte je Person ein Zeiteintrag; „Rückgängig“ nimmt beide zurück; Stundenzettel der Personen zeigt die Minuten.
- **Fokus + weitere:** Fokus-Timer läuft, dazu Countdowns → nur der Fokus dunkelt ab; Neuladen → alle laufen weiter.
- **Regeln › Zeit:** „Pause nach 45 Minuten“ anlegen, Fokus 60 min ohne Pause → Hinweis nach 45 min, nach 90 min noch einmal; Regel aus → nur 90; „Lange Pause nach 2 Phasen“ → nach der 2. Phase lange Pause. Pause nach 90 Minuten / ArbZG ausschalten, neu laden → bleiben aus.
- **iPhone/iPad:** Liste mit großen Knöpfen (≥ 44 pt).
- **Dokument im schmalen Portal-Tab:** Name einmal, Umbruch nur an „_“ bzw. vor „.docx“.

## Commit-Text V196 (e-sources)

**Summary:** `V196: Mehrere Timer (Countdowns, gemeinsamer Timer), eigene Timer-Regeln, Dateiname im schmalen Dokument-Tab`

**Description:**
```
- Bis zu 5 Timer gleichzeitig (1 Fokus-Timer): Liste „Alle Timer“ an der Uhr („+n“, Alt/⌥+R) mit Anhalten, Weiter, Beenden
- Countdowns mit Vorschlägen (Termin 15, kurze Pause 5, Mittag 30, Ei 7) und frei; „Noch 5 min“ und „Fertig“ an der Uhr, Ton nur auf Wunsch
- Gemeinsamer Timer (F-91 ohne Konten): Teilnehmer aus „Personen“, gemeinsame Phasen, Buchung je Teilnehmer mit Rückgängig
- Eigene Timer-Regeln im Cockpit › Regeln › Zeit (Pause nach X Minuten, lange Pause nach n Phasen, je für Fokus/gemeinsam), Dateiversion 16
- Fehler behoben: ausgeschaltete eingebaute Regeln (Pause nach 90 Minuten, ArbZG, Zur Runde einladen) waren nach dem Neuladen wieder an
- Dokument im schmalen Portal-Tab: Name nur im Tab-Kopf, Umbruch nur an sinnvollen Stellen
- Doc V195 entschieden (Option B), Hilfe, Glossar, Handbuch, Lastenheft („Gebaut V196“), APP_VERSION V196, Live-Projekt V196, Tests 1016, Übergabe V196

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q47qbKdmEhDFWJuDcp
```
