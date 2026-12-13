# A352 – Übergabe E-Sources (Zwischenstand)

Stand: 13.12.2026 ~09:10 · Chat A352 (Anwendungs-Chat heißt seit BESCHLUSS 12.12. 14:41 „A“, Nummer läuft weiter) · Nächster Chat: **A353 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **A353 E-Sources**. Zuerst Regelwerk der Weiterbildung lesen (`~/Desktop/WB Key Account Manager/00_Steuerung/00_LIESMICH_ZUERST.md`), offene Einträge „an A“/„an V“/„an alle“ in `03_Austausch.md`, `04_Status_Anwendung.md`, dann diese Datei, `V351_…`, `V350_…`, `V349_…`, `V348_…` (Werkzeug Ersatzfotos) und `V346_…` (Dauerregeln).
>
> **Zuerst den Lauf zum A352-Commit prüfen** (**419** erwartet): `gh api repos/SchulzEnrico/e-sources/actions/runs?per_page=3` im Cloud-Arbeitsbereich (vorher `add_repo` mit `access: push` – Schieben geht nicht, nur Lesen). Schritte `npm test`, „Präsentation (eigene Kopie)“ und deploy müssen `success` sein.
> Dann: Enricos Befunde vom Online-Test (So 13.12., auch Windows-Laptop) und Rückmeldungen von P umsetzen (nur `web/praesentation/`). Danach Verdacht „altes Fenster“ in der Haupt-App klären (Lehre 99).

## Was in A352 geschah (nur `web/praesentation/` + Test + Doku)

1. **Lauf 418 grün** (Übergabe V351) – online Stand Lauf 417.
2. **Soll-Anzeige immer sichtbar (Bitte P05 18:25):** bis 960 px Langform „Folie N · Soll Min. … · jetzt Min. …“, darunter Kurzform „Soll 11–13 · jetzt 4“ (`.praesdock__soll-lang` / `-kurz` in `Folien.tsx`, `App.css`). Vorher unter 1080 px ausgeblendet.
3. **Timer zählt vorwärts (Enrico 13.12. 08:55, passend zum Spickzettel):**
   - `folien.ts`: `clockUp` (m:ss, abgerundet, über 30:00 weiter), `elapsedTone` (grün < 25:00 · gelb < 28:00 · rot), `sollRange`, `pace` („vor“ = jetzt < Soll-Anfang · „im“ · „hinter“ = jetzt ≥ Soll-Ende), `PACE_TEXT`. Gespeichert wird derselbe Timer (`esource.praes.timer.v1`, start/acc) – kein Datenverlust. `remaining`/`timerTone`/`clock` bleiben (Tests V351).
   - `Folien.tsx` (`PraesDock`): Uhr zeigt `clockUp(used)`, Bildschirmleser „Vergangene Zeit … von 30 Minuten“; Soll-Anzeige hängt die Regel an: **„→ Happen erzählen“** · **„im Plan“** · **„→ weglassen“**, Kurzform „Happen / im Plan / weglassen“.
   - **Enrico 09:26: keine Farben** – Uhr und Soll-Anzeige immer hell (#f2f3f5), „sonst macht mich das nervös“. `elapsedTone` bleibt im Code (Klasse `is-tone-…`), wirkt aber nicht mehr farbig (`App.css`). Gilt als Regel für alle Zeitanzeigen der Präsentation.
   - „Neu starten“ / Ansage: Timer 0:00 statt 30:00.
4. **Geprüft** (Lehre 101/102, Bau im Cloud-Arbeitsbereich aus `Claude outputs/a352/web.tgz` + `u1.tgz`, Playwright hell eingestellt): 1263 × 720, 1024 × 768, 900 × 700 – Leiste ohne Überlauf; Fälle Folie 6/Min. 9 „→ Happen erzählen“, Folie 6/Min. 12 „im Plan“, Folie 4/Min. 14 „weglassen“, Min. 26. `tsc --noEmit` (web und `-p praesentation`) sauber, `v351folien.test.ts` 14 grün (3 neue A352-Tests). Ganze Testreihe nicht gelaufen (nur Präsentation geändert).
5. Handbuch (Absatz „Folien und Timer“ + Änderungsverzeichnis A352), `web/praesentation/LIESMICH.md`, Austausch an P, `04_Status_Anwendung.md`.

## Offen
- cpo durch Enrico → Lauf 419 prüfen.
- **Ersatzfotos F1–F5** zeigen noch den Countdown (30:00) – neu machen, wenn P sie braucht (`an A`).
- Enrico arbeitet mit P am Spickzettel (13.12. vormittags) – Wünsche an die Anzeige kommen ggf. `an A`.
- Online-Test Enrico (Windows-Laptop), Rückmeldungen P.
- Verdacht „altes Fenster“ in der Haupt-App (Lehre 99) mit Enrico klären.
- F-281 Schritte 4–7, APP_VERSION (weiter V344), Prüfpunkt 224 bei Enrico.

## Prüfliste für Enrico
226 Punkte (unverändert). Präsentation: N → Folie 1, Timer 0:00 + Vollbild · T → Timer zählt hoch · Soll-Anzeige zeigt „→ Happen erzählen / im Plan / → weglassen“ · Windows-Laptop: Leiste vollständig, nichts überlappt.
