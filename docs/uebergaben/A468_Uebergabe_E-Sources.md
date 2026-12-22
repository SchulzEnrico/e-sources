# A468 – Übergabe E-Sources (Farbe im Entwickler-Modus)

Stand: 22.12.2026 · Chat A468 · Nächster Chat: **A469 E-Sources** · ein Commit nach Enricos „cpo“ (nur E-Sources, Portfolio unverändert)

## Startanweisung für den neuen Chat
> Das ist Chat **A469 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` („Farbe im Entwickler-Modus (E-Sources, A468)“ und Lehre 386) und Lastenheft F-200 („Gebaut A468“). **Online-Lauf zum letzten Commit prüfen (3438 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A468 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A469
1. **Rückmeldungen von Enrico zuerst.** Erweiterung: Er wurde in A468 wieder gefragt, ob in `chrome://extensions` 1.0.0 oder 1.1.0 steht. Immer nur den nächsten Schritt nennen und fragen, was er sieht (auf den Pfeil zum Neuladen, dann E-Sources neu laden, dann svgviewer.dev › „Element wählen“ und „Download SVG“).
2. **A468 online prüfen** (`?test=slot`, frisch laden, Lehre 357): Rad „Farbe“ durchdrehen, Untersuchen daneben und schwebend in derselben Farbe, aus und wieder an; heller Desk: Knöpfe im Kopf lesbar.
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A469, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A468
- **Online-Lauf zu `46860aa` (A467):** build „success“ 13:22:25 UTC, deploy „success“ 13:22:44 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- **A467 online** (`?test=slot`, 2400 px, frisch geladen): Portfolio und ES-zen untersucht, daneben mit zwei Reitern, Rahmen springt mit, im Portal, schwebend, Raster mit Lineal (64, 128, 192 …), Fokus nach jedem Schritt richtig, keine Seitenfehler. Kein Befund. Vollbild online nicht geprüft.
- **A468** im Container in Chromium (1920 und 2400 px): alle fünf Farben mit den Pfeiltasten, Fokus bleibt am Rad, Slot daneben und schwebendes Fenster in der Farbe des Portals, aus und wieder an, Raster je Farbe gemessen, Kontrast in allen 15 Designs, Stack-Leiste auf- und zugeklappt auf hellem Desk.
- **Nicht geprüft:** A468 online, Mausrad und Finger am Rad „Farbe“, Safari, iPhone, iPad, englische Oberfläche, Markierung an einer fremden Seite in anderer Farbe.

## Gebaut in A468
- **Rad „Farbe“ in der Entwickler-Leiste** (Enrico 14:22 „Da geht Grün nicht immer“): Grün, Weiß, Bernstein, Cyan, Magenta. `DEV_COLORS`, `devColorVars`, `devColorAuto` in `dev.ts`, gespeichert in `devView.color`.
  - Von mir festgelegt: gilt je Portal, bleibt beim Ausschalten erhalten; ohne Wahl wie bisher Grün, im Design „Terminal“ Weiß. Kein Rot, weil Fehler rot sind.
- **Raster und Markierung** mit dunklem Saum, damit sie auf hellen Seiten zu sehen sind; kräftige Rasterlinien deckender.
- **Behoben:** Auf hellen Desks waren die Knöpfe im Kopf eines Portals im Entwickler-Modus weiß mit grüner Schrift. Ebenso schlafende Tabs, Stack-Leiste und in Retro-Designs der Name.
- Tour „Entwickler-Modus“ mit Schritt „Farbe“, Hilfe, Handbuch, Lastenheft F-200, Lehre 386, `live_project.py A468 2026-12-22`, Tests `a468.test.ts` (3). Erweiterung unverändert (1.1.0).

## Prüfliste A468 für Enrico
Portal › „</>“ › Rad „Farbe“ drehen, „Raster“ einschalten, „Untersuchen“ öffnen: alles in derselben Farbe. „</>“ aus und wieder an: Farbe bleibt. „Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- Das **Lineal** hat weiter seine eigene Farbe (eigene Einstellung). Nur koppeln, wenn Enrico es möchte.
- Alles Weitere unverändert wie in A467 unter „Offen“, Prüflisten jetzt A379–A468.

## Werkzeuge
Wie A467, dazu:
- **Portale im Testbrowser:** `?test=slot` öffnet im Container mit Pads; Rad „Arbeitsweise dieses Desks“ fokussieren und „Ende“ drücken zeigt „Sources“.
