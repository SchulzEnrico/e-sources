# Übergabe V276 → V277 E-Sources

Stand: 05.12.2026 · Chat V276 · Nächster Chat: **V277 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V277 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V276“**, **„Gebaut V275“** und **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V270_Uebergabe_E-Sources.md` (**31 Docs**, Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md`; Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1` – Inhalt lesen, Spalte „Befund Enrico“). Feedback in E-Sources nur lesend prüfen wie V274 (`localhost`-Datei-Seite, `…feedback`).
>
> **Testphase läuft ab 07.12.2026** (Weiterbildung). Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback in E-Sources, Doc V272) einarbeiten – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** die offenen Punkte unten. Neue Funktionen in den Erklär-Katalog. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge** wie V274/V275. **Neu V276:** (1) **Online-Bau** frisch über den eingebauten Browser lesen: `browser.tabs.create("https://api.github.com/repos/schulzenrico/e-sources/actions/runs?per_page=2&branch=main")`, dann `JSON.parse(await tab.page.locator('body').innerText())` – WebFetch lieferte bis zu 15 min alte Stände, andere Adress-Varianten lehnt es ab. (2) Der **verdeckte** Browser hatte in V276 **Fokus** (`document.hasFocus()` true, `focus()` und Tastendrücke wirkten) – vor Fokus-Prüfungen einfach `document.hasFocus()` lesen; nur wenn false, Enrico um Cmd+Shift+B bitten. (3) Echte Maus-Zustände messen: `locator.hover()` vor dem Messen (nachgestellte Inline-Farben täuschen, weil Retro-Designs Knöpfe mit höherer Spezifität gestalten). (4) Prüfdaten auf `127.0.0.1` jetzt zusätzlich: Erinnerung 12.12. an „Prüfnotiz Dokumente“, „Prüfaufgabe A/B“ im Eingang, „Kanban-Board“ mit „Prüfkarte K“.
>
> Sonst wie V275: Enricos Daten nicht verändern (Prüfen auf `127.0.0.1`); vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **231 / 235**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V276:** **1486** grün (**121** `*.test.ts`, neu `v276.test.ts` 9), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert.

## Was in V276 geschah

1. **Docs geprüft:** alle 31 ohne neue Kommentare, Start-Prüfliste V272 – „Befund Enrico“ leer; keine Feedback-Meldungen in E-Sources. **Online:** Bau V275 erfolgreich (Lauf #313).
2. **Rad „Arbeitsweise“ – schnelles Drehen (allgemeine Regel für alle Räder):** Eine begonnene Drehung hat Vorrang vor Werten von außen (`modeWheel.ts` `outsideMay`, `ROLL_IDLE_MS`; `ModeWheel.tsx` `busy()`, `roll` setzt `own`, Rückfall `idle`). Ursache: Die übernommene Wahl stellte das Rad genau dann zurück, wenn schon die nächste Taste gedrückt war. Geprüft: 3 × Pfeil im Abstand 280–360 ms → immer richtig.
3. **Schreibfläche nie kleiner als ihr Inhalt** (`.nedit-wrap` `min-height: min-content`): im schmalen Pad mit offenen Details war sie 0 px hoch, der Text lief unter die Speichern-Leiste.
4. **Notizliste lesbar** (`App.css` `.pad .nblock__item, .pad .nblock__new`): Knete über dem Chip-Grund mit `--chip-ink` (wie V263 für die gewählte Notiz); Maus darüber ändert nur `--clay`, nie den Grund; `.pad .nblock__new:hover` ohne eigenen Grund (Amiga).
5. **„Neues Kanban-Board als Pad …“** (`newDe` in `terms.ts`, Artikel nach dem letzten Wortteil).
6. **Gemessen** (15 Darstellungen, ohne Befund): Notiz mit Erinnerung/Dokumenten/Quelle, Notizliste Ruhe/Maus, „Space: …“. **Fokus geprüft:** Prüfliste 22, 26, 27, 28 – alle wie erwartet.
7. Handbuch 5 + Änderungsverzeichnis, Lastenheft „Gebaut V276“ und F-267, APP_VERSION V276, Live-Projekt V276 (235 F-Punkte, 187 fertig, 18 teilweise, 26 offen).

## Offen für V277

- **Prüfliste 21** (schmales Portal, Leiste per Maus „»“, Esc in Notiz) und **18–20, 23–25** am Bildschirm durchspielen, soweit der Browser Fokus hat.
- Nach Kanban **Strg+Enter** geht der Fokus auf „Karte hinzufügen“ der Spalte (Karte wandert nach „Erledigt“) – so lassen, außer Enrico wünscht, dass der Fokus der Karte folgt.
- F-253 Schritt 6 (ruht), Punkte aus V260/V267 (Fragen an Enrico: Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“; Amiga-Signalrot; erledigte Karten auf dunklem Silber).

## Prüfliste für Enrico

Doc **„V272 – Start-Prüfliste Testphase E-Sources“** (17 Punkte), 18–28 aus V273–V275 (22, 26–28 von mir schon geprüft), dazu neu:

- 29. Notiz im schmalen Pad, „Details“ aufklappen → Werkzeugleiste und Text bleiben voll sichtbar, die Notiz rollt; nichts liegt unter „Speichern“.
- 30. Notizliste in **Dunkel** und **Hell**: „Neue Notiz“, „Entwurf“, „offen“ gut lesbar – auch mit der Maus darüber; in **Amiga** behält „Neue Notiz“ beim Darüberfahren ihre weiße Fläche.
- 31. Rad „Arbeitsweise“ schnell mit Pfeil runter/hoch drehen → landet immer dort, wo du aufhörst.
- 32. Task Desk: Der Knopf für ein neues Board heißt (Tooltip) „Neues Kanban-Board als Pad im Task Desk“.
