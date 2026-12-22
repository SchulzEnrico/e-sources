# A472 – Übergabe E-Sources (Versionsnummer ins Menü)

Stand: 22.12.2026 · Chat A472 · Nächster Chat: **A473 E-Sources** · ein Commit nach Enricos „cpo“ (nur E-Sources, Portfolio unverändert)

## Startanweisung für den neuen Chat
> Das ist Chat **A473 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` („Versionsnummer (A471, geändert A472, F-284)“ und Lehren 386–393) und Lastenheft F-284. **Online-Lauf zum letzten Commit prüfen (3451 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308; rund 3 Minuten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A472 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). **Git in der VM nur lesend** (Lehre 392).

## Auftrag A473
1. **Rückmeldungen von Enrico zuerst.** Erweiterung 1.1.0 ist in seinem Chrome geladen, svgviewer.dev ist dort in einem Portal offen (17:00 „Na den SVG Viewer“). Offen: „</>“, „Untersuchen“, „Element wählen“ und „Download SVG“, falls in A472 nicht mehr erledigt. Immer nur den nächsten Schritt nennen und fragen, was er sieht.
2. **A472 online prüfen** (frisch laden, Lehre 357): Im Kopf steht keine Nummer mehr. Erste Zeile im Einstellungsmenü von E-Sources: „E-Sources, Version A472 · gebaut am …“, im Menü von ES-zen: „ES-zen, Version A472“ (nach dem nächsten Lauf von `live_project.py` und cpo die neue Nummer).
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: `python3 tools/live_project.py A473 <Datum>`, Übergabe A473, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A472
- **Online-Lauf zu `2d61b62` (A471):** build „success“ 15:55:31 UTC, deploy „success“ 15:55:46 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer. „A471“ stand online in beiden Apps.
- **A472** im Container in Chromium: beide Menüs in 1440 und 390 px, E-Sources dunkel und hell. Der Fokus liegt beim Öffnen weiter auf „Hilfe“. 3451 Tests grün, Typprüfung ohne Fehler, beide Apps gebaut.
- **Nicht geprüft:** A472 online, Safari, iPhone, iPad, englische Oberfläche, die Retro-Designs.

## Geändert in A472
- **Versionsnummer (F-284):** Enrico 17:00 „an der Stelle ist ja eine Katastrophe“, 17:07 „mach das ins Menü ganz oben rein. bei Esources dann ins Einstellungsmenü“. Aus beiden Köpfen entfernt, Symbole und Kopfleisten wie vor A471. Erste Zeile im Einstellungsmenü (mit Zeitpunkt des Bauens) bzw. im Menü von ES-zen. Unten im Einstellungsmenü steht nur noch „© 2026 Enrico Schulz“, damit die Nummer nicht doppelt erscheint.
- Verworfen: rechts im Kopf neben dem Zahnrad und hochkant am Rand.
- Handbuch, Lastenheft F-284, Lehre 393, Test `a471.test.ts`, `live_project.py A472 2026-12-22`.

## Prüfliste A472 für Enrico
E-Sources neu laden, Zahnrad öffnen: oben steht die Version. ES-zen neu laden, Menü am Avatar öffnen: oben steht dieselbe Nummer. „Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Weißer Streifen am Rollbalken im Portal:** Im eingebauten Browser ist die Rollbalken-Spur bei Seiten mit durchsichtiger Spur (Portfolio, `scrollbar-color … transparent`) weiß, weil `.win__frame` weißen Hintergrund hat. Mit dunklem Hintergrund am iframe war er im Versuch weg. Enrico gemeldet, seine Antwort steht aus; in seinem Chrome nicht geprüft. Vorsicht: Fremde Seiten ohne eigenen Hintergrund brauchen das Weiß.
- Alles Weitere wie in A470 unter „Offen“ (Farbrad und Mausrad, Kopfleiste in hellen Retro-Designs, Lineal), Prüflisten jetzt A379–A472.
- In `.git/` liegen zwei leere, umbenannte Sperrdateien (`stale-HEAD-lock-a471`, `stale-main-lock-a471`); sie stören nicht.

## Werkzeuge
Wie A471, dazu:
- **ES-zen im Container bauen:** `npx vite build es-zen --base … --outDir …` im Ordner `web`. Mit `-c es-zen/vite.config.ts` baut Vite stattdessen E-Sources.
