# Übergabe V162 → V163 E-Sources

Stand: 28.11.2026 · Chat V162 · Nächster Chat: **V163 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V163 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V162“** (nach „Gebaut V161“), **F-239** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8 sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`. Stand V162: keine Kommentare. **Erstes Paket V163:** Enricos Rückmeldungen zu den V162-Änderungen (Prüfliste unten), Mängel beheben (Funktion vor Design); **Reiter herausziehen** im Browser prüfen (in V162 nicht möglich, Testdesk voll – siehe Browser-Hinweise); dann offene Punkte unten. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll` + Knopf „Beispielprojekt ‚ColorGentlemen‘ anlegen“, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Enricos Testphase ab 07.12., Termin Fr 04.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4, 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`/`V152_…`/`V156_…`–`V161_…` und unten, kleine Punkte aus `V74_`–`V162_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse in den Chat.

**Ordner:** In V162 war `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources` (in V161 war es `$HOME/mnt/e-sources`). Vor dem Test-Skript mit `ls $HOME/mnt/` prüfen und die Pfade anpassen. Test-Skript wie `V157_Uebergabe_E-Sources.md` (36 `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V162: **820** grün. `npx tsc --noEmit -p .` sauber.

**Löschen:** keine Freigabe in V162 (nichts gelöscht). In `Projects/Claude outputs` können weiter weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`.

## Was in V162 passiert ist

1. **Docs** ohne neue Kommentare. In der Startnachricht bei `npm audit` und iPad-Test wieder nur Platzhalter, keine Prüflisten-Rückmeldung. Enrico schickte während des Chats Rückmeldungen 15:34–15:55 (alle umgesetzt):
2. **Dock fährt beim Überfahren aus (15:34):** `peek` in `App.tsx` (bei `dockEl`), Ebene `.dock__peek` links neben der Lasche (`right: calc(100% - 2px)`), Slots rücken nicht (`keepNow` bleibt 0). Öffnen nach 180 ms Verweilen, Schließen 350 ms nach Verlassen – nicht solange Fokus darin, `.menu__list--float` offen oder Breite gezogen wird (prüft alle 300 ms nach). Esc fährt ein, Klick auf |< bzw. Kürzel klappt fest aus. Nur Maus/Stift. Inhalt über `dockBody(front)` (für festes und Peek-Dock gleich). Texte `DOCK_TEXT.unfoldTitle/peek`. Im eingebauten Browser geprüft. Enricos Bild 15:36 (Ebene unter der Lasche) war der Moment zwischen TSX- und CSS-Neuladen.
3. **Leerer Tab (15:38 „Bedienelemente tiefer“, 15:39 „nicht aus dem sichtbaren Bereich wandern“):** `.ppick` mit `margin-top: auto` am Zeichen und am Namen (freier Platz je zur Hälfte über und unter dem Zeichen), Zeichen `flex: 0 1 clamp(48px, 36cqh, 292px)` gibt in der Höhe nach, `@container (max-height: 300px)` blendet es aus. An einer Attrappe gemessen (900/620/480/400/340 px ohne Überlauf; 300 px 3 px, 240 px 63 px Rollen).
4. **`.ppick` vs. `.srcpick ppick`:** Personen- und Projektwahl (`PersonChips`, `ProjectChips`) tragen dieselbe Klasse – die Regeln des leeren Tabs (auch schon `container-type: size` aus V161!) gelten jetzt nur für `.ppick:not(.srcpick)`.
5. **Gleiches Grau im Portal (15:40):** `.pad--portal` (`::before` ohne Fläche, `--pad-opacity: 1`), `.projlayer.pportal`, `.pnote` ohne eigene Fläche – alles auf dem Grau des Portals. Eingabefelder unverändert (Enrico gefragt, ob die auch grau sollen – Antwort offen).
6. **Reiter herausziehen (15:43, „auch im Desk-Modus“):** `pads.tearOut` + Aktionen `padTearOut` (`notes` für Notizen-Modus) und `padTakeSheet`; in `App.tsx` `startTearDrag`/`tearHit`/`tearDo`/`tearKey`, Prop `tear` an `Pad` (Reiter `onPointerDown`, Umschalt+Enter). Notizen-Modus: `noteHit` → Mitte eines anderen Pads = Reiter dorthin, Rand = neues Pad (`NT.addInTree`); Desk-Modus: Element unter dem Zeiger (`elementsFromPoint` → `[data-pad-id]`), freie Fläche = neues Pad in alter Größe, einziger Reiter = Pad versetzen. Vorschau `.notedrop.teardrop` + `.ghost`. Texte `PAD_TEXT.tear*`. **Nicht im Browser geprüft.**
7. **ES-Zeichen auf freien Flächen (15:48):** `.pad__body.is-empty` (Sheet ohne Einträge, außer Notizblock – der hat sein eigenes), `.empty` (Desk ohne Portale), `.pj__empty` (leere Projektliste, im Browser gesehen) per `::before` hinter dem Inhalt.
8. **Gantt in schmalen Fenstern (offener Punkt seit V159):** Trenner `.gt__split` am Kopf „Name“ (`role="separator"`, Ziehen, Pfeile ±20/Umschalt ±80, Pos1/Doppelklick = automatisch), Breite in `esource.gantt.v1` (`nameW`), CSS `--gt-namew` + `.gt.has-namew .gt__name`. Nicht im Browser angesehen.
9. **Formulare blättern (15:46–15:55):** `pagerNav(top)` in `ProjectForms.tsx` – oben über dem Blatt (Name darüber) und unten (Name darunter): « ‹ **Kapitelnummer** › », Name fett, Knöpfe mittelgrau (`#a9aeb6 → #848a93`, dunkler Pfeil; Enrico: erst „heller“, dann „zu hell“ → Mitte), Doppelpfeile statt |< (sahen aus wie „K“). „Formular x von y“ nur im Tooltip. Im Browser geprüft.
10. Handbuch V162 (Kap. 2, 5, 7, 7.1, Änderungsverzeichnis), Lastenheft „Gebaut V162“, `APP_VERSION = 'V162'`, Live-Projekt V162 (207 F-Punkte, 3 ersetzt, 132 fertig, 25 teilweise, 47 offen).

## Offen

- **Reiter herausziehen** im Browser prüfen (beide Modi, Vorschau, Meldung am Ort, Umschalt+Enter).
- **Grau im Portal:** Sollen Eingabefelder (Notiz-Textfeld, Datumsfelder) auch das Portal-Grau bekommen? (Frage an Enrico.)
- **Grau der Blätter-Knöpfe:** ggf. feinjustieren nach Enricos Rückmeldung.
- **`npm audit`** und **iPad-Test** weiter offen (Anleitung: `web` → `npm run dev -- --host`, dann http://192.168.178.126:2910/).
- **Portale** (aus V161): Rad „Sheet“ nach Pad gruppieren?; „Teilen“ (P6); „+ Neue Notiz“ im Notizblock des Portals.
- **Schmale Formular-Tabellen mit vielen Betragsspalten** – wie V159.
- In Enricos Bildern standen rechts außerhalb der App Buchstabenreste („ch“, „sou“, „u“) neben dem Dock – im Test nicht nachvollziehbar (keine Elemente rechts des Fensters gefunden); bei Gelegenheit ansehen (evtl. Tooltip/Knopf eines Pads im Dock).
- Lastenheft-Vermerke „Noch offen“ bei älteren Punkten teils veraltet – bei Gelegenheit gegen den Code prüfen.

## Prüfliste für Enrico (zusätzlich zu V77–V161)

- **Dock:** eingeklappt kurz mit der Maus auf die Lasche → Pad gleitet links daneben heraus; Maus weg → fährt ein; beim Tippen darin bleibt es; Esc; Klick auf |< klappt fest aus.
- **Leerer Tab:** Leiste und Knöpfe im unteren Teil; Portal flacher ziehen → Zeichen wird kleiner bzw. verschwindet, die Knöpfe bleiben sichtbar.
- **Grau:** Notiz, Sheet und Projekt im Portal auf demselben Grau wie der leere Tab.
- **Reiter herausziehen:** im Notizen-Modus einen Reiter an den Rand eines anderen Pads bzw. in dessen Mitte ziehen; im Desk-Modus auf freie Fläche bzw. auf ein anderes Pad; Umschalt+Enter auf einem Reiter.
- **ES-Zeichen** in leerer To-do-Liste, leerem Kanban, leerer Eisenhower-Matrix, leerer Projektliste.
- **Gantt:** am Kopf „Name“ den Trenner ziehen; Pos1 darauf = wieder automatisch.
- **Formulare:** Pfeilleiste oben und unten, Nummer und Name fett, Grau passt?
- Weiter offen aus V161/V160 (Portale, Stage-Knopf, Formular-Unterschriften, iPad) und V159–V149.

## Browser-Hinweise (V162)

- **Modus wechseln:** Im Testmodus (Main Desk) ist `getByRole('slider', {name: 'Arbeitsweise dieses Desks'})` der Umschalter Notizen · Projekte · Desk – fokussieren, `ArrowLeft/Right`, nach ~1 s `aria-valuetext` lesen. (V161 meinte, das Rad sei nur in Projekt-Desks so – im Main Desk funktioniert es.)
- **Pad anlegen und docken:** Überlauf „Kopfleiste: 4 weitere“ → „Notizen & Aufgaben“ → „Neues Pad“; dann im selben Menü Rad `getByRole('slider', {name: 'Pads', exact: true}).first()` → `ArrowDown` = „Im Dock“.
- **Hover:** `tab.hover(x, y)` mit Bildpunkten des Screenshots (Ansicht 1372×882 bei 1400×900 → Faktor 0,98).
- **Leeren Tab bekommen:** Im Testdesk haben alle Portale schon 9 Tabs („Höchstens 9 Tabs je Portal“, Knopf „Neuer Tab“ gesperrt) und „Neue Spalte“ meldet keinen Platz – für den leeren Tab eine Attrappe mit denselben Klassen ins `body` hängen (`.ppick` > `.esmark--flow`, `.ppick__name`, `.ppick__bar` …) oder in einem Portal per ✕ am Reiter einen Tab schließen (**nicht** „Portal schließen“ – erster „schließen“-Knopf im Portal ist das Portal!).
- **Nie Elemente der App per Skript aus dem DOM entfernen** (z. B. die Begrüßung) – React stürzt dann ab (`removeChild`), die Seite wird schwarz; neu laden hilft.

## Commit-Text V162 (e-sources)

**Summary:** `V162: Dock fährt beim Überfahren aus, Reiter herausziehen, Pfeilleiste in Formularen, Gantt-Trenner, Logo auf freien Flächen`

**Description:**
```
- Dock: eingeklappt fährt es beim Überfahren mit der Maus als Ebene aus (Esc, Klick klappt fest aus)
- Leerer Tab: Bedienelemente tiefer, ES-Zeichen schrumpft in flachen Portalen statt die Knöpfe hinauszuschieben
- Regeln des leeren Tabs treffen die Personen-/Projektwahl (gleiche Klasse) nicht mehr
- Alles, was ein Portal zeigt, auf demselben Grau
- Reiter herausziehen: in ein anderes Pad oder als neues Pad (Desk- und Notizen-Modus, Umschalt+Enter)
- ES-Zeichen in leeren Sheets, auf dem leeren Desk und in der leeren Projektliste
- Gantt: Trenner an der Spalte „Name“ (ziehen, Pfeile, Pos1)
- Formulare: Pfeilleiste oben und unten mit Kapitelnummer und Name
- Handbuch V162, Lastenheft „Gebaut V162“, APP_VERSION V162, Live-Projekt V162, Übergabe V162

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q67Eg6ZF11kCMWhzCf
```
