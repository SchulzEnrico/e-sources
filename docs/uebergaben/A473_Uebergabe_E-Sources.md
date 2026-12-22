# A473 – Übergabe E-Sources (Untersuchen an svgviewer.dev geprüft, zwei Befunde behoben)

Stand: 22.12.2026 · Chat A473 · Nächster Chat: **A474 E-Sources** · ein Commit nach Enricos „cpo“ (nur E-Sources, Portfolio unverändert)

## Startanweisung für den neuen Chat
> Das ist Chat **A474 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Lehren 386–396) und Lastenheft F-200 (Ende: „Gebaut A473“). **Online-Lauf zum letzten Commit prüfen (3453 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308; rund 3 Minuten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A473 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). **Git in der VM nur lesend** (`GIT_OPTIONAL_LOCKS=0`, Lehre 392).

## Auftrag A474
1. **Rückmeldungen von Enrico zuerst.** Die Prüfung an svgviewer.dev ist fertig, nicht wieder danach fragen.
2. **A473 online prüfen** (frisch laden, Lehre 357): Maus in die Seite eines Portals, es erscheint kein Hinweis mit dem Portalnamen. „Untersuchen“ › „Element wählen“ an einer eigenen Seite (Portfolio), Element am rechten Rand: Das Schild bleibt in der Seite. Menüs zeigen „A473“.
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: `python3 tools/live_project.py A474 <Datum>`, Übergabe A474, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A473
- **Online-Lauf zu `ec18b04` (A472):** build „success“ 16:19:34 UTC, deploy „success“ 16:19:54 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- **A472 online** (eingebauter Browser): keine Nummer im Kopf von E-Sources, erste Zeile im Einstellungsmenü „E-Sources, Version A472 · gebaut am 22.12.2026, 17:18“, Fokus auf „Hilfe“. ES-zen: erste Zeile im Menü „ES-zen, Version A472“ (Testprofil angelegt und wieder entfernt).
- **Erweiterung 1.1.0 mit Enrico an svgviewer.dev** (sein Chrome, 17:23 bis 17:32): „</>“ mit Farbe Weiß, „Untersuchen“ daneben mit Baum und Angaben, „Element wählen“ an „Edit“ und „Download“ (der Klick löst auf der Seite nichts aus), danach normaler Klick auf „Download“: Die Datei wird geladen.
- **A473** im Container in Chromium, dunkel, 1600 und 3000 px, mit eigener Testseite: kein Tooltip über der Seite (Gegenprobe am Zahnrad: Tooltip da); Schild an Elementen links, in der Mitte und rechts immer in der Seite, bei 144 px Breite mit gekürztem Namen und ganzen Maßen. 3453 Tests grün, Typprüfung ohne Fehler, beide Apps gebaut.
- **Nicht geprüft:** A473 online, das Schild an einer fremden Seite über die Erweiterung, Dokumente und Kursordner im Browser (nur geändert und über den Test), „Ändern“ an einer fremden Seite, Safari, iPhone, iPad, englische Oberfläche.

## Geändert in A473
- **Hinweis über Reitern und Leiste (F-200):** Seiten-Rahmen heißen über `aria-label` statt `title` (`PanelFrame`, `KeptFrame`, `DocView`, `WbFolder`).
- **Schild bei „Element wählen“:** `screenRect` gibt den Platz links und rechts mit (`--mark-l`, `--mark-r`), `.insp__marklbl` rückt danach; Name (`insp__markname`) kürzbar, Maße nicht.
- Handbuch, Lastenheft F-200, Lehren 394–396, Tests `a473.test.ts` (2), `live_project.py A473 2026-12-22`. Erweiterung unverändert (1.1.0).

## Prüfliste A473 für Enrico
E-Sources neu laden, Maus in die Seite eines Portals: kein Hinweis mehr über den Reitern. „Untersuchen“ › „Element wählen“ › „Download“ bei svgviewer.dev: Das Schild bleibt in der Seite. „Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Weißer Streifen am Rollbalken im Portal:** unverändert wie in A472, Enricos Antwort steht aus.
- Alles Weitere wie in A470 unter „Offen“ (Farbrad und Mausrad, Kopfleiste in hellen Retro-Designs, Lineal), Prüflisten jetzt A379–A473.
- In `.git/objects/` liegt eine leere `maintenance.lock` vom 21.12.; cpo geht trotzdem. Nur bei Fehlern nach Lehre 392 umbenennen.

## Werkzeuge
Wie A472, dazu:
- **Untersuchen im Testbrowser:** Playwright mit `locale='de-DE'`, `?test=slot`, Rad „Arbeitsweise dieses Desks“ auf „Ende“, Adresse der Testseite eintragen, „Portal-Kopf“ (☰) › „Entwickler-Modus“, dann Alt+Umschalt+I (`Alt+Shift+KeyI`; geht nur bei eingeschaltetem Entwickler-Modus).
- **Typprüfung immer nach dem letzten Test-Edit:** `vitest` läuft auch mit Typfehlern grün, der Online-Bau nicht.
