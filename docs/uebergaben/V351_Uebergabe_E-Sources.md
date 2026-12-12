# V351 – Übergabe E-Sources

Stand: 12.12.2026 ~21:50 · Chat V351 · Nächster Chat: **A352 E-Sources** (BESCHLUSS 14:41: Anwendungs-Chat heißt jetzt „A“, Nummer läuft weiter, Austausch-Ziel `an A`)

## Startanweisung für den neuen Chat

> Das ist Chat **A352 E-Sources**. Zuerst Regelwerk der Weiterbildung lesen (`~/Desktop/WB Key Account Manager/00_Steuerung/00_LIESMICH_ZUERST.md`, R10 oder neuer – L trägt „V → A“ nach), offene Einträge „an A“/„an V“/„an alle“ in `03_Austausch.md`, `04_Status_Anwendung.md`, dann diese Datei, `V350_…`, `V349_…`, `V348_…` (Werkzeug Ersatzfotos) und `V346_…` (Dauerregeln).
>
> **Zuerst Lauf 418 prüfen** (Commit „V351: Übergabe“, nur Doku). Lauf 417 (Stand Präsentation) war grün. Abfrage im Cloud-Arbeitsbereich: `gh api repos/SchulzEnrico/e-sources/actions/runs?per_page=3` (vorher `add_repo` mit `access: push` – Schieben geht trotzdem nicht, nur Lesen).
> Dann: **Enrico testet am So 13.12.** die Präsentation online (Folien, Timer, Vollbild, Windows-Laptop) – Befunde umsetzen; Rückmeldungen von P umsetzen (nur `web/praesentation/`, Inhalte eingefroren So 13.12.).

## Was in V351 geschah (nur `web/praesentation/` + Doku/Tests)

1. **Lauf 411 grün** (Stand V350 online), V350-Übergabe nachgetragen (Lauf 412).
2. **Folien + Countdown (Bestellung P03 14:35, Freigabe P04 16:45), Lauf 413:**
   - `src/assets/folien/` – 56 Schrittbilder von P (`Folie_NN.png`, `Folie_NN_K.png`, `Reserve_RN.png`). Neue Bilder: `web/praesentation/folien_holen.sh` (kopiert aus `07_…/Folienbilder_fuer_Anwendung/`).
   - `src/workspace/folien.ts` – Folienplan **allein aus Dateinamen** (`buildDeck`), `next/prev/backFromLive/gotoSlide`, Live-Folien `LIVE_SLIDES = [5, 9]`, Reserve-Gruppen, Minutenplan `SOLL`, Timer (`toggle/remaining/clock/timerTone`), Speicher `esource.praes.timer.v1` + `esource.praes.folien.v1` (nicht der Demo-Speicher).
   - `src/components/Folien.tsx` – `FolienView` (Verblassen 450 ms, Bilder vorab geladen), `ReserveView`, `useTimer`, `PraesDock` (Leiste unten, 48 px), Vollbild-Hilfen.
   - `src/components/Praesentation.tsx` – Zustand Folien ↔ Live, Tasten in Live nur ohne offenen Dialog (`dialog[open]`).
   - Tasten Folien: → ↓ Bild↓ Leertaste Enter Klick = weiter · ← ↑ Bild↑ Backspace Rechtsklick = zurück · Pos1/Ende · **L** Live · **R** Reserve · **T** Timer · **N** Neu starten · **V** Vollbild. Live: **F** Folien (Folie danach), T, R, N, V.
3. **Enrico 17:31 (Lauf 414):** „↺ Neu starten“ (N) = Folie 1 + Timer 30:00 angehalten + Demo-Ausgangsstand, 2 s Rückgängig; ‹ › in der Leiste; in Live ‹ = zurück auf die Folie, von der man kam.
4. **Enrico 17:50 (Lauf 415):** Vollbild (V, Knopf „⤢ Vollbild“), „Neu starten“ schaltet mit ins Vollbild. Im eingebauten Claude-Browser gesperrt (läuft normal weiter), in Chrome geprüft. Leiste kürzt sich bei schmalem Fenster.
5. **Enrico 21:18 (Lauf 416):** Präsentation **immer dunkel** (`App.tsx`: `PRAES_FROZEN ? 'dark' : resolveTheme(…)`) – Windows im hellen Modus zeigte weiß.
6. **Enrico 21:27 (Lauf 417):** CRM-Sicht passt sich der Breite an: `--praes-zoom` = `praesZoom(clientWidth)` 1,0–1,5 (`PRAES_LAYOUT = 1000`); „Hier klicken“ an „Umsetzen“ **unter** dem Knopf (rechts ragte er über „Planen“ – Abweichung von Enricos Wunsch V350 10:53, ihm gemeldet); Abstand Tabellenköpfe.
7. Alle 56 Folien-PNGs haben rechts eine weiße Pixelspalte → per `clip-path` ausgeblendet, P gemeldet.
8. Test `src/workspace/v351folien.test.ts` (11). Ganze Testreihe grün (192 Dateien, 2246 Tests) vor Lauf 413; danach gezielt v349/v350/v351 + `tsc --noEmit` (web und `-p praesentation`) vor jedem cpo.
9. Ersatzfotos F1–F5 (Folien + Timer) in `Unterlagen_aus_Anwendungs-Chat/Ersatzfotos/`. Die 27 Fotos V350 zeigen „Hier klicken“ noch rechts.
10. Austausch: Meldungen an P 12:15, 17:35, 17:50, 18:05, 18:10, 21:30, 21:45; 14:35/14:40/16:45 erledigt, 14:41 + 15:27 + 12:30 V-Teil erledigt. Handbuch (Präsentation: Folien und Timer) und `web/praesentation/LIESMICH.md` ergänzt.

## Lehren
- **Lehre 101:** Präsentation nie nur im eigenen Browser prüfen – Windows hat 17 px Scrollleiste, oft 150 % Skalierung (≈ 1263 px Breite) und den hellen Modus. Prüfen mit Playwright bei 1263 × 720, `color_scheme='light'`.
- **Lehre 102:** Auf Enricos Gerät kann Vite nicht bauen (esbuild ist die Mac-Fassung). Bauen im Cloud-Arbeitsbereich: `web/`-Teile als tgz über `Claude outputs/v351/` holen, `npm ci`, `VITE_PRAES=1 npx vite build praesentation`, `python3 -m http.server` im Ordner über `e-sources/praesentation/` → Playwright. Enricos laufender Dev-Server (`http://localhost:2911/`) ist im eingebauten Browser erreichbar und lädt Änderungen sofort.
- Prüf-Tabs im eingebauten Browser immer schließen (Lehre 99).

## Offen
- Enricos Test am So 13.12. (Folien, Timer, Vollbild, Windows-Laptop) und Rückmeldungen von P.
- Verdacht „altes Fenster“ in der Haupt-App (Lehre 99) mit Enrico klären – noch keine Antwort.
- F-281 Schritte 4–7, APP_VERSION (weiter V344), Prüfpunkt 224 bei Enrico.

## Prüfliste für Enrico
226 Punkte (unverändert). Für die Präsentation: N → Folie 1 + Vollbild · T → Timer · Folien bis 5 → Live A → F → 6 … 9 → Live B–D → F → 10 … 12 · Reserve R · Windows-Laptop dunkel und nichts überlappt.
