# V298 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V298 · Nächster Chat: **V299 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V299 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V298“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V297_Uebergabe_E-Sources.md` (32 Docs: 28 Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md` plus Doc V245, V247, V272, V282; Abfrage je Doc `query` mit `container: {kind: "project", id}`, `object: "utterance"`, in Blöcken zu 10). Doc V272 Start-Prüfliste, Knoten `6b68f17f-6a96`: **jetzt 105 Punkte**, Tabelle `memxwjne4af.2224`, **rev 46** (ist die rev unverändert, ist „Befund“ leer). Stand V298: alle 32 ohne neue Kommentare (neueste 28./29.11.), „Befund Enrico“ leer, Feedback leer (`localhost:2910/scripts/kontrastMesser.js`, Schlüssel auf `feedback` – Ergebnis `[]`).
>
> **Enrico 06.12.: heute (So) so viel wie möglich bauen; Testphase in Teilen heute, ab Montag 07.12.** Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht. **„So automatisiert wie möglich“.** **„Wir bauen nach deinen Vorschlägen.“** Nicht nach einem neuen Wunsch fragen.
>
> **Browser V298:** `browser.show()` gab einmal `true`, später `false` – Fokus per Seitenskript (`document.activeElement`) prüfen, das klappt auch verdeckt. **Vorsicht:** `pad.getByRole('button', {name: /Sheet/}).first()` trifft „Pad schließen“ (Titel enthält „Sheet“) – Knöpfe im Pad immer mit genauem Namen ansprechen. Kanban-/Matrix-Probe-Boards sind wegen des Projekt-Filters „Nur ColorGentlemen“ nicht im Rad „Vorhandenes“; Enricos Layout nicht umbauen, um sie zu holen.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback, Docs V272 und V282) – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer wie V297. **Danach (Funktion vor Design)** „Offen für V299“. Online-Bau von V298 auf https://github.com/SchulzEnrico/e-sources/actions wie V297 lesen (`let tab = await browser.tabs.create("about:blank");` wirft – egal; dann `var gh = await browser.tabs.create("https://example.com")`, `await gh.page.goto(url)`, `gh.page.getByRole('listitem').filter({hasText:'V298'}).first().getAttribute('aria-label')`). Test-Ausgaben immer mit `cut -c1-250`.
>
> **Prüfliste (F-269):** neue Punkte ans Ende von `PRUEFLISTE` in `web/src/workspace/pruefliste.ts` (**hinter 105**) **und kurz ins Doc V272** wie V297 – **Zellen brauchen Absätze:** `{type:"cell", content:[{type:"paragraph", content:[{type:"text", text:"…"}]}]}`, leere Zelle `[{type:"paragraph"}]`; Kopf per `replace` `find` „(1–105)“ und „(V298) “ (`with: {as:"text", from:{kind:"inline", content:"…"}}`). `PRUEF_REV` = 4.
>
> **Werkzeuge** wie V297: Test-Gerüst `sed -n 11,17p docs/uebergaben/V157_Uebergabe_E-Sources.md > $HOME/s.sh; bash $HOME/s.sh`, dann `timeout 178` und die `KEEP`-Zeile aus V279 per `sed`; Übersetzen im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`. Liste jetzt **143** Dateien: erste Hälfte `head -72`, zweite `tail -n +73`. Typprüfung `timeout 170 npx tsc --noEmit -p .` mit `timeout_ms: 180000`. Neue Test-Datei in der Cloud-Arbeitsfläche schreiben und per `device_commit_files` ins Repo. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`, `gpm.test.ts` Z. 761 (237 / 241); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V298:** **1727** grün (**143** `*.test.ts`, neu `v298.test.ts` 11; `v296`/`v297` an die neue Prop `onNotes` bzw. Punkte hinter 103 angepasst), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert.

## Was in V298 geschah

1. **Docs geprüft:** alle 32 ohne neue Kommentare, „Befund Enrico“ leer (V272 rev 43), Doc V282 ohne Kommentare, Feedback leer, keine Rückmeldung im Chat. **Online:** Bau V297 erfolgreich (Lauf #335).
2. **Leitsatz „gleicher Aufbau“ – Mehrfachauswahl überall:** neuer Hook `useTaskPick` in `SheetViews.tsx` (Auswahl, Erledigt, Auf morgen, Fällig am, Zuständig, Meldung unter der Leiste mit Fokus auf „Rückgängig“, danach wieder gewählt). To-do-Liste umgestellt; **Kanban-Board** (`KanbanSheet.tsx`, nur Ansicht „Board“) und **Eisenhower-Matrix** (`MatrixSheet.tsx`) neu: „Mehrere …“ im Kopf, Leiste darunter, Wahl-Kästchen statt Haken (`tp.tick`), Leertaste bzw. Klick wählt statt anzuheben/zu öffnen, Ansage „gewählt/nicht gewählt“, Rahmen `.kcard.is-picked`.
3. **Allgemeine Regel aus dem Browser-Befund:** Esc auf einer Zeile/Karte beendet die Auswahl wie Esc in der Leiste (`tp.esc`), Fokus auf „Mehrere …“, Pad bleibt offen; Esc beim Anheben bleibt vorrangig. Im Browser (Prüfliste) bestätigt.
4. **Recherche – Notiz-Bibliothek nach Source filtern (Gegenstück zu V297):** `noteSources.ts` `sourcesOfNotes` (Zahl je Source, meiste zuerst, dann Titel) und `notesWithSource` (gleiche Regel wie `notesOfSource`, Id oder Adresse). `LibraryNotes.tsx` `NoteLibrary`: Feld „Source“ (`.libnotes__src`) neben dem Filter, Ansage „n Notizen zu …“, steuerbar über `src`/`onSrc`. `SourceChips.tsx` `SourceNotes` Prop `onNotes` → „↳ Alle … Notizen in der Notiz-Bibliothek zeigen“ (`.srcnotes__filter.srcnotes__tonotes`, vor „+ Neue Notiz“). Portal-Library (`Bookmarks.tsx`): Rad springt auf „Notizen“, Notizen der Source außerhalb des Portals kommen dazu, zurück auf „Sources“ hebt den Filter auf; Cockpit „Library“ (`SourceCockpit.tsx`) gleich. Fokus springt aufs Feld „Source“.
5. Prüfpunkte **104–105**, Doc V272 (rev 46, „(1–105)“, „(V298)“), Handbuch Kap. 3 und 5 + Änderungsverzeichnis, Hilfe „Aufgaben und Task Desk“ und „Library“ (de/en), Erklär-Katalog `srcToNotes`, `libSrcPick` (de/en), Lastenheft „Gebaut V298“, APP_VERSION V298, Live-Projekt V298 (241 F-Punkte, 193 fertig, 18 teilweise, 26 offen).
6. Beim Prüfen versehentlich das Pad mit der Prüfliste geschlossen; wiederhergestellt (neues leeres Sheet → „Vorhandenes“ → Prüfliste; „Notizblock 3“ liegt unverändert im Überlauf „1“ desselben Pads).

## Offen für V299

- Rückmeldung zu V287–V298.
- Fokus-Prüfungen (Punkte 79, 81, 82, 85, 88, 92, 95–105); Kanban/Matrix-Auswahl live durchspielen, sobald ein Board ohne Projekt-Filter offen ist; Notiz-Bibliothek „Source“ im Portal durchspielen.
- Lesbarkeit: Feld „Source“ (`.libnotes__src`) nutzt dieselben Farben wie die in V297 gemessenen Felder der Auswahlleiste – bei Gelegenheit im echten Rahmen (`aside.drawer`) über 15 Darstellungen messen; ebenso `.kcard.is-picked`.
- Vorschläge Schwerpunkt: im Notizblock „Mehrere …“ für Notizen (Verschieben nach …, Projekt) mit gleicher Leiste; Notiz-Bibliothek: Mehrfachauswahl „Mit Source verknüpfen“; Kanban-Listenansicht ebenfalls mit „Mehrere …“.
- Weitere Lesefläche prüfen, die auf Mischfarben aus `--lo` liegt.
- F-271: Ende einer Serie – erst nach Enricos Rückmeldung. Doc V272 Punkte 1–65 bei Gelegenheit an `pruefliste.ts` angleichen.
- Fragen an Enrico (so lassen): „+“ im neuen Tab immer mit Adresszeile? „Prüfliste Testphase“ als Ziel in „Punkte als Aufgaben“ ausnehmen?
- F-268 Graph später; F-253 Schritt 6 ruht.
- Testdaten auf localhost: „Prüfnotiz Punkte“, „Angebot vergleichen“, „Notizblock 2.docx“, „Notizblock 2 2.docx“, „Kanban-Board.docx“ – dürfen weg.

## Prüfliste für Enrico

In E-Sources: Task Desk › „Prüfliste Testphase“ (105 Punkte). Befunde ins Doc **„V272 – Start-Prüfliste“** (Spalte „Befund Enrico“) oder über Feedback (Alt/⌥+F). Neu: **104** Mehrfachauswahl im Kanban-Board und in der Eisenhower-Matrix · **105** Notiz-Bibliothek nach Source filtern.
