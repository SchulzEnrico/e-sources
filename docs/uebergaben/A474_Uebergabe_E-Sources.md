# A474 – Übergabe E-Sources (weißer Streifen am Rollbalken weg, Kopfleiste in Retro-Designs lesbar)

Stand: 22.12.2026 · Chat A474 · Nächster Chat: **A475 E-Sources** · ein Commit nach Enricos „cpo“ (nur E-Sources, Portfolio unverändert)

## Startanweisung für den neuen Chat
> Das ist Chat **A475 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Lehren 386–398) und Lastenheft F-200 (Ende: „Gebaut A474“). **Online-Lauf zum letzten Commit prüfen (3456 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308; rund 4 Minuten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A474 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). **Git in der VM nur lesend** (`GIT_OPTIONAL_LOCKS=0`, Lehre 392).

## Auftrag A475
1. **Rückmeldungen von Enrico zuerst.**
2. **A474 online prüfen** (`?test=slot`, frisch laden, Lehre 357): Portfolio im Portal, rechts kein weißer Streifen, Griff grau; Wikipedia daneben unverändert. Ein helles Retro-Design (Windows XP): Kopfleiste mit dunkler Schrift, auch bei Hover und offenem Menü. Menüs zeigen „A474“.
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: `python3 tools/live_project.py A475 <Datum>`, Übergabe A475, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A474
- **Online-Lauf zu `74d7411` (A473):** build „success“ 16:56:10 UTC, deploy „success“ 16:56:36 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- **A473 online** (eingebauter Browser, frisch geladen): kein Hinweis über der Seite (Gegenprobe am Zahnrad), Schild am rechten Rand in der Seite, „Version A473“ in beiden Menüs.
- **A474** im Container in Chromium mit Testseiten: Rahmen dunkel bei dunkler eigener Seite, folgt Hell/Dunkel in der Seite, weiß bei fremder Seite, nach einem Link zu einer fremden Seite und bei eigener Seite ohne Hintergrund; auch bei Stage auf allen Desks (`KeptFrame`). Kontrast der Kopfleiste in „Hell“ und allen 13 Retro-Designs; Hover, Fokus, offene Menüs in Windows XP und Aqua angesehen. 3456 Tests grün, Typprüfung ohne Fehler, beide Apps gebaut.
- **Nicht geprüft:** A474 online, das Portfolio selbst mit der neuen Fassung (im Container nicht erreichbar), Safari, iPhone, iPad, englische Oberfläche.

## Geändert in A474
- **Weißer Streifen am Rollbalken (F-200):** neu `workspace/framePaper.ts`, benutzt in `KeptFrame` und `PanelFrame`.
- **Kopfleiste (App.css, Block „A474“):** dunkle Schrift in den elf Retro-Designs mit heller Leiste; Zahl der Fokusanzeige in „Hell“ und „Ubuntu“, Datum in „Ubuntu“.
- **`kontrast.js`:** Option `alles: true` (Lehre 398).
- Handbuch, Lastenheft F-200, Lehren 397 und 398, Tests `a474.test.ts` (3), `live_project.py A474 2026-12-22`. Erweiterung unverändert (1.1.0).

## Entschieden (Enrico 22.12., 18:04)
- Farbrad mit Mausrad „funktioniert“: bleibt. Lineal behält seine eigene Farbwahl. Beides nicht wieder fragen.

## Prüfliste A474 für Enrico
E-Sources neu laden, Portfolio im Portal: Die Spur rechts ist dunkel. Zahnrad › Darstellung › „Design anpassen …“ › Windows XP: Knöpfe oben gut lesbar. „Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- Prüflisten A379–A474, P9 (76/75). Sonst wie in A467 unter „Offen“.
- In `.git/objects/` liegt eine leere `maintenance.lock` vom 21.12.; cpo geht trotzdem. Nur bei Fehlern nach Lehre 392 umbenennen.

## Werkzeuge
Wie A473, dazu:
- **Retro-Designs im Test umstellen:** Zahnrad › Darstellung › „Design anpassen …“, dann `.design__retros input` der Reihe nach wählen; `kontrastMessen({ wurzel: '.toolbar', alles: true })`.
- **Adresse im Portal eintragen:** nach dem Tippen rund 0,4 s warten, dann Enter, sonst wird die Eingabe manchmal nicht übernommen.
