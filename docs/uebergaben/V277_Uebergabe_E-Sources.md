# Übergabe V277 → V278 E-Sources

Stand: 05.12.2026 · Chat V277 · Nächster Chat: **V278 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V278 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V277“**, **„Gebaut V276“** und **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V270_Uebergabe_E-Sources.md` (**31 Docs**, Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md`; Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1` – Inhalt lesen, Spalte „Befund Enrico“). Feedback in E-Sources nur lesend prüfen wie V274 (`localhost`-Datei-Seite, `…feedback`).
>
> **Testphase läuft ab 07.12.2026** (Weiterbildung). Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback in E-Sources, Doc V272) einarbeiten – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** die offenen Punkte unten. Neue Funktionen in den Erklär-Katalog. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge** wie V276 (Online-Bau über den eingebauten Browser, `api.github.com/…/actions/runs?per_page=2&branch=main`). **Neu V277:** (1) **Fokus:** Auch bei sichtbarem Browser ist `document.hasFocus()` nach `goto`/`reload` erst false – einmal `tab.click()` auf eine leere Stelle (vorher `tab.screenshot()`, Klick-Punkte in Pixeln des ungeschrumpften Bildes, Ansicht 1156 × 935), dann true. (2) Test-Gerüst: `/tmp` ist in der VM nicht beschreibbar – Skript nach `$HOME/vt.sh` schreiben (Inhalt wie `V157_Uebergabe_E-Sources.md` Z. 11–17, `npx tsc` mit `timeout 178`), dann `bash $HOME/vt.sh`; Lauf `TESTS="…" bash $HOME/vt2/run.sh`. (3) In Prüfskripten Knöpfe, die ein Pad überdeckt, per `focus()` + `Enter` bedienen statt `click()`. (4) Prüfdaten auf `127.0.0.1` (normaler Modus, nicht `?test=voll`): „Prüfnotiz Dokumente“ (fällig heute, wichtig, Erinnerung 12.12., 2 Dokumente, Quelle Wikipedia „Key Account Management“) in „Notizblock 2“, „Prüfaufgabe A/B“ im Eingang, „Kanban-Board“ mit „Prüfkarte K“, Portale „Portfolio“ (Wikipedia) und „Kontakt“ (Neues Dokument.docx).
>
> Sonst wie V276: Enricos Daten nicht verändern (Prüfen auf `127.0.0.1`); vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **231 / 235**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V277:** **1492** grün (**122** `*.test.ts`, neu `v277.test.ts` 6), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert.

## Was in V277 geschah

1. **Docs geprüft:** alle 31 ohne neue Kommentare, Start-Prüfliste V272 – „Befund Enrico“ leer; keine Feedback-Meldungen. **Online:** Bau V276 erfolgreich (Lauf #314).
2. **Fokus am Bildschirm geprüft** (Enrico zeigte den Browser): 18, 19, 21, 23, 24, 25 bestanden – nach den beiden Korrekturen unten.
3. **Aufgeklappte Leiste hält nur, wer sie braucht** (`escLayer.ts` `OVF_HOLD`, `ovfMayClose`; `Overflow.tsx`): Der eigene Knopf „»“ (`aria-expanded`) zählte in `busy()` als offenes Menü → Wegfahren und Fokusverlust schlossen nie, `ovf-lift`/`ovf-top` hielten das Portal auf Ebene 1190 über allen Pads. Folge: „Neue Notiz zu dieser Seite“ öffnete die Notiz **verdeckt** hinter dem Portal. Jetzt zählt der Knopf nicht, und jeder Fokuswechsel nach außerhalb (`focusin` am Dokument) prüft neu. Geprüft: Maus weg → zu; Tastatur + Tab in der Leiste → bleibt; Esc → zu, Fokus auf „»“.
4. **Leere Entwürfe aus einer beendeten Sitzung fallen beim Start weg** (`notes.ts` `staleEmptyDrafts`, `STALE_DRAFT_MS` 2 min; `useWorkspace.ts` Start über `noteDiscard`). Vorher blieb jede beim Neuladen offene leere Notiz als „Ohne Titel · Entwurf“ stehen.
5. Kein Fehler: **Enter auf dem Rad „Arbeitsweise“** = nächste Stellung (Pendel, am Ende Umkehr).
6. Handbuch 5 + Änderungsverzeichnis, Lastenheft „Gebaut V277“ und F-267, APP_VERSION V277, Live-Projekt V277 (235 F-Punkte, 187 fertig, 18 teilweise, 26 offen).

## Offen für V278

- **Prüfliste 20** (Dokument aus einer anderen Notiz auf eine Notiz mit zugeklappten Details ziehen) am Bildschirm – Ziehen per `tab.drag`.
- Weitere Fokus-Wege durchspielen, in denen ein Menü aus einer Leiste etwas **anderswo** öffnet (Pad-Kopf „+ Sheet“, ⋮, Portal-Kopf „Notizen zu dieser Seite“ › vorhandene Notiz) – Ebene mit dem Fokus muss sichtbar vorne liegen.
- Nach Kanban **Strg+Enter** Fokus auf „Karte hinzufügen“ – so lassen, außer Enrico wünscht anderes.
- F-253 Schritt 6 (ruht), Punkte aus V260/V267 (Fragen an Enrico: Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“; Amiga-Signalrot; erledigte Karten auf dunklem Silber).

## Prüfliste für Enrico

Doc **„V272 – Start-Prüfliste Testphase E-Sources“** (17 Punkte), 18–32 aus V273–V276 (18, 19, 21–28 von mir geprüft), dazu neu:

- 33. Source Desk mit schwebendem Notiz-Pad: Portal-Kopf „»“ aufklappen › „Notizen zu dieser Seite“ › „Neue Notiz zu dieser Seite“ → die Notiz liegt **vorne** im Pad neben der Seite, du schreibst sofort.
- 34. Eine Kopfleiste per Maus aufklappen und wegfahren → sie klappt nach kurzer Zeit wieder zu.
- 35. Neue Notiz anlegen, leer lassen, Seite neu laden, 2 Minuten später noch einmal neu laden → kein „Ohne Titel · Entwurf“ in der Liste.
