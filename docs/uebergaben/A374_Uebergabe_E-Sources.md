# A374 – Übergabe E-Sources (ES-zen: Ringe überall, Ärztliche Empfehlungen, PIN für Workbooks)

Stand: 18.12.2026 · Chat A374 · Nächster Chat: **A375 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A375 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A374-Commit prüfen (449 erwartet; 448 zu A373 war grün). Dann in „Briefe an Maike/ES-zen Austausch/2 Aus ES-zen“ nachsehen: Liegen dort Meldungen, diese zuerst bearbeiten. Dann das Doc A374 (Medikamente, M1–M10) auf Antworten und Kommentare prüfen; ist es beantwortet („io“ = offene Antworten mit dem Vorschlag füllen), die Medikamente bauen. Sonst **Gast-Modus** (Stufe 5). Das Dashboard mit Erkenntnissen erst, wenn T1–T9 da sind. Die Schutzregeln aus Doc A362 gelten weiter fest.

## Vorgefunden
Lauf **448** (nicht 451, die Nummern zählen anders) zum A373-Commit grün, fertig um 08:28:23. Enricos Bildschirmfoto „keine Ringe“ war von 08:28:05, also noch die alte Fassung; nach dem Neuladen waren die Ringe da. „2 Aus ES-zen“ leer, kein Feedback.

## Gebaut
1. **Ringe überall** (Enrico 08:29 „nur nicht überall. die sollen aber überall zu sehen sein. Ich brauche das“):
   - Neu mit Standard (am 18.12. per Websuche geprüft): Ballaststoffe mind. 30 g (DGE), Salz höchstens 6 g (DGE-Orientierungswert), Eiweiß 0,8 g je kg, ab 65 1,0 g (DGE 2017, aus dem letzten Gewicht), Schlaf 7 Std. oder mehr (AASM/SRS 2015, nur 18–60). Karten: Nährwerte, Schlaf; Seite „Tag“: Essen (mit Nährwerten), Befinden (Schlaf).
   - Energie und Gewicht nur **ärztlich** (`ARZT_ONLY`), nie Standard oder eigenes Ziel (Stufe 2). Gewicht-Ring: „73,4 kg, höchstens 70 kg“.
   - Ohne Standard und ohne Ziel (Mahlzeiten, Ruhe, Workbooks, Gewicht): gestrichelter Ring **„Kein offizieller Standard“** → „Eigenes Ziel festlegen“ bzw. „Ärztlichen Wert festlegen“ (`openOf`). Nie für Energie. Befinden bekommt keinen Ring (keine Punkte für Gefühle).
2. **Ärztliche Empfehlungen** (Enrico 08:32): Fenster mit allen Bereichen auf einmal, im Menü ganz oben und im Überblick über den Karten (`SollSheet arzt`, gleicher Baustein wie „Soll und Grenzen“). Medikamente mit Einnahmeplan: **Doc A374** https://claude.ai/artifact/FNhfN9EraJASXCsnS8YRms (M1–M10, PDF in `docs/Arbeitspakete/`).
3. **PIN für Workbooks (W7)**: `model/pin.ts`, `ui/Pin.tsx`. Menü › „PIN für Workbooks“; 4–8 Ziffern, Prüfwert (PBKDF2) im Profil, wandert mit (`s/pin`, neuere Änderung gilt, Abschalten als `{ off: true }`). Gesperrt: Seite „Workbooks“ zeigt das Eingabefeld, Seite „Tag“ nur „n Workbook-Einträge, gesperrt“, Überblick und Bericht lassen Workbooks weg (`isOn`, `inReport`); Antippen von „Workbooks“ dort fragt nach der PIN. Sperre: Neuladen, Profilwechsel, 60 s im Hintergrund, „Workbooks sperren“. Nach 5 Fehlversuchen 30 s, dann doppelt, höchstens 15 Min. (`esource.zen.pin.v1`, je Gerät). „PIN vergessen?“: mit dem Kennwort des Abgleichs; ohne Abgleich ohne Prüfung, das wird danach angezeigt. „Wenn es zu viel wird“ bleibt immer offen.
4. Hilfe (`PLACES`: „Workbooks entsperren“, „PIN für Workbooks“, „Ärztliche Empfehlungen“; Thema `ov-nostd`), Datenschutz, Handbuch, LIESMICH, Lastenheft.

## Selbst entschieden (Enrico kann es ändern)
- Platzhalter-Ring auch ohne eigenes Ziel, damit „überall“ ein Ring steht; Energie bewusst ohne Platzhalter.
- Schlaf-Standard nur bis 60 Jahre (so die Quelle).
- PIN gilt für alle Geräte (wandert im Abgleich mit); ohne Abgleich lässt „PIN vergessen?“ das Entfernen ohne Prüfung zu, sichtbar vermerkt (schützt vor Blicken, nicht vor Technik – so in Doc A352).

## Geprüft
- ES-zen: **245 Tests grün** (31 Dateien), neu `soll374.test.ts` (8). Erwartet im ganzen Lauf: 2494. `tsc` sauber, Probebau sauber.
- **Nicht im Browser angesehen** (Chat-Platz): Ringe auf Nährwerte/Schlaf/Gewicht, Platzhalter, „Ärztliche Empfehlungen“, PIN-Ablauf. Steht auf der Prüfliste.
- Weiter offen: echte Antwort von Open Food Facts, iPhone/Safari, echtes GitHub, echter Ordner in Chrome, Sprachausgabe, Ausfüllen der AUDIT-PDFs.

## Prüfliste für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Überblick: Ringe auf Nährwerte (Ballaststoffe, Salz, Eiweiß), Schlaf, Gewicht; gestrichelte Ringe bei Essen.
2. Überblick › „Ärztliche Empfehlungen“: mehrere Werte nacheinander eintragen.
3. Menü › „PIN für Workbooks“ einschalten, App eine Minute in den Hintergrund, Workbooks wieder öffnen.

## Danach
Medikamente (Doc A374), Gast-Modus (Stufe 5), Live-Kamera für den Strichcode. Dashboard mit Erkenntnissen wartet auf T1–T9. Stufe 2: Die Ausnahmesituation muss `ringsOf`, `openOf` und `lineOf` leer lassen.

## Lehren
- **142:** Erst nach dem Lauf fragen, dann vermuten: Ein Bildschirmfoto „fehlt“ kann älter sein als das Hochladen. Zeit des Laufs (`updated_at`) gegen die Uhrzeit des Fotos halten.
- **143:** Die Hilfetexte dürfen keinen Gedankenstrich enthalten (`guide.test.ts`) und keine Kennung doppelt (`ov-free` gab es schon).
