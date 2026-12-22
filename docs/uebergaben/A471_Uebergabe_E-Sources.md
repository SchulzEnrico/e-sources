# A471 – Übergabe E-Sources (Versionsnummer in der Ansicht, E-Sources und ES-zen)

Stand: 22.12.2026 · Chat A471 · Nächster Chat: **A472 E-Sources** · ein Commit nach Enricos „cpo“ (nur E-Sources, Portfolio unverändert)

## Startanweisung für den neuen Chat
> Das ist Chat **A472 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` („Versionsnummer (A471, F-284)“ und Lehren 386–392) und Lastenheft F-284. **Online-Lauf zum letzten Commit prüfen (3451 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308; rund 3 Minuten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A471 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). **Git in der VM nur lesend** (Lehre 392).

## Auftrag A472
1. **Rückmeldungen von Enrico zuerst.** Erweiterung: 1.1.0 ist seit A471 in seinem Chrome geladen (von ihm bestätigt). Offen: E-Sources dort neu laden, dann svgviewer.dev in einem Portal öffnen (er hatte es geschlossen), „</>“, „Untersuchen“, „Element wählen“ und „Download SVG“. Immer nur den nächsten Schritt nennen und fragen, was er sieht.
2. **A471 online prüfen** (frisch laden, Lehre 357): Unter dem Symbol links oben steht in E-Sources und in ES-zen „A471“, nach dem Lauf von `tools/live_project.py` im neuen Chat und cpo die neue Nummer.
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: `python3 tools/live_project.py A472 <Datum>` (schreibt auch die Versionsnummer), Übergabe A472, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A471
- **Online-Lauf zu `ec96145` (A470):** build „success“ 15:19:55 UTC, deploy „success“ 15:20:11 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- **A470 online** (eingebauter Browser, ohne `?test`, 1920 px, frisch geladen): Rot gewählt, „Untersuchen“ geöffnet, 4 s gewartet: Rot bleibt, der Slot daneben zeigt den Baum. Der echte Fall lag vor: `…/e-sources/index.html` (ältere Fassung, `_w` 1) schrieb zweimal dazwischen, beide Male blieb alles. Weitergedreht: richtig gespeichert; neu geladen: Rot und Slot wieder da. Prüfstand zurückgestellt.
- Das alte Fenster ist weiter offen, vermutlich im Browser eines früheren Chats; von A471 aus nicht erreichbar.
- **A471** im Container in Chromium: E-Sources in 1920, 1440, 756 und 390 px (Kopfleiste so hoch wie ohne Nummer), alle 15 Designs (kleinster Kontrast 4,7 : 1), ES-zen mit Profil und auf der Startseite in 1440, 390, 320 und 844 × 390 px, dunkel und hell (ab 7,8 : 1). 3451 Tests grün, Typprüfung ohne Fehler, beide Apps gebaut.
- **Nicht geprüft:** A471 online, Safari, iPhone, iPad, englische Oberfläche, die beiden Gast-Seiten von ES-zen (nur über den Test).

## Gebaut in A471
- **Versionsnummer in der Ansicht (F-284, Enrico 16:29):** klein unter dem E bzw. Z links oben, in beiden Apps dieselbe Nummer = Chat, in dem gebaut wurde. Tooltip in E-Sources mit dem Zeitpunkt des Bauens (`buildTime` in `update.ts`).
- Eine Quelle: `web/src/workspace/version.ts`, geschrieben von `tools/live_project.py`. Vorher stand `APP_VERSION` seit V344 still, auch im Einstellungs-Menü, in Feedback und Projektbericht.
  - Von mir festgelegt: 12 px (Untergrenze V286). Das E ist dafür 24 statt 28 px groß, das Z 31 statt 36 px, damit die Kopfleisten nicht höher werden.
  - Folge: ES-zen meldet nach jedem cpo mit neuem Chat „Neue Fassung“, auch wenn sich dort sonst nichts geändert hat.
- Handbuch, Lastenheft F-284, Lehren 391 und 392, `live_project.py A471 2026-12-22`, Tests `a471.test.ts` (3), angepasst `v328`, `v344`, `gpm`. Die eigene Kopie `web/praesentation/` bleibt unverändert.

## Prüfliste A471 für Enrico
E-Sources und ES-zen neu laden: Unter dem Symbol links oben steht klein „A471“. „Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- Alles unverändert wie in A470 unter „Offen“ (Farbrad und Mausrad, Kopfleiste in hellen Retro-Designs, Lineal), Prüflisten jetzt A379–A471.
- In `.git/` liegen zwei leere, umbenannte Sperrdateien (`stale-HEAD-lock-a471`, `stale-main-lock-a471`); sie stören nicht.

## Werkzeuge
Wie A470, dazu:
- **Kontrast mit `color-mix`:** `getComputedStyle` liefert `color(srgb 0.87 …)` mit Werten von 0 bis 1, erst mal 255 nehmen, sonst misst man fast Schwarz.
