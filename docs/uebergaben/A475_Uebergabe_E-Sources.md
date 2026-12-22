# A475 – Übergabe E-Sources (Desktop-App entschieden, A474 online geprüft)

Stand: 22.12.2026 · Chat A475 · Nächster Chat: **A476 E-Sources** · ein Commit nach Enricos „cpo“ (nur E-Sources, Portfolio unverändert)

## Startanweisung für den neuen Chat
> Das ist Chat **A476 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann Lastenheft **F-80** (alle Entscheidungen zur Desktop-App) und F-285, danach `web/es-zen/LIESMICH.md` (Lehren 386–398). **Online-Lauf zum letzten Commit prüfen (3456 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308; rund 4 Minuten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A474 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). **Git in der VM nur lesend** (`GIT_OPTIONAL_LOCKS=0`, Lehre 392).

## Auftrag A476: Desktop-App, Schritt 1 – die Probe
Doc „A475 – E-Sources als Desktop-App“ (https://claude.ai/artifact/WT7CTZHYUwwQyvuJy52eou, PDF `docs/Arbeitspakete/A475_Desktop-App.pdf`), alle zwölf Fragen „io“. Nicht noch einmal fragen.

1. **Rückmeldungen von Enrico zuerst.**
2. **Probe** in einem eigenen Ordner `desktop/` (E-Sources selbst noch nicht umbauen): kleine Electron-App mit drei Portalen nebeneinander – GitHub, ChatGPT, Google – je als `<webview>`. Darüber ein Menü und ein schwebendes Pad. Dazu eine Startdatei zum Doppelklicken (`.command`), die auf dem Mac baut und öffnet.
3. **Bestanden, wenn:**
   - GitHub und ChatGPT im Portal laden (online gesperrt),
   - Anmelden bei GitHub geht und nach Beenden und Neustart erhalten bleibt (Kennwort tippt Enrico),
   - Menü und Pad über den Seiten liegen, auch beim Verschieben,
   - Zurück und Vor je Portal gelten,
   - Links mit neuem Fenster bei der App ankommen (später Tab im selben Portal),
   - Tab und Umschalt+Tab in die Seite hinein und wieder heraus führen,
   - der erste Start auf dem Mac ohne Warnung klappt.
   - Google-Anmeldung: nur festhalten, was geschieht. Erwartet wird die Sperre, dann gilt „Im Browser öffnen“.
4. **Scheitert ein Punkt:** Ergebnis ins Doc, Entscheidung 2 neu mit Enrico (Option C `WebContentsView`).
5. Danach Schritt 2 (Grundgerüst), dann 3 bis 6 wie in F-80. Am Ende: `python3 tools/live_project.py A476 <Datum>`, Übergabe A476, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Vorbereitet für den Umbau (im Code nachgesehen)
- Fremde Seiten liegen heute an zwei Stellen als `<iframe>`: `components/PanelFrame.tsx` (um Zeile 1866) und `components/KeptFrame.tsx` (Main Stage auf allen Desks, Ablage am Ende von `<body>`). Die übrigen Rahmen (`ZenFloat`, `DocView`, `WbFolder`) zeigen Eigenes und bleiben.
- Vom Rahmen hängen ab: `workspace/frameHistory.ts` (Zurück/Vor über den gemeinsamen Verlauf), `workspace/inspectLink.ts` („Untersuchen“), `workspace/framePaper.ts` (Hintergrund), Tab-Brücke in `KeptFrame`. In der App bekommt jede Stelle einen zweiten Weg hinter **einem** Baustein.
- Ein `<webview>` lädt neu, wenn es im DOM umgehängt wird, genau wie ein `<iframe>`. Die Ablage in `KeptFrame` wird darum auch in der App gebraucht.
- Zugriffe der Oberfläche auf den Mac nur über eine feste Liste im Preload und nur für `https://schulzenrico.github.io/e-sources/`. Das Portfolio hat dieselbe Herkunft, darum den Pfad mitprüfen. Fremde Seiten bekommen nichts.
- Der Abgleich spricht direkt mit `api.github.com` (Schlüssel in `esource.gist.v1`) und braucht keine Anmeldung auf der GitHub-Seite. Die App ist für ihn ein weiteres Gerät. **Vor dem Umzug** der echten Daten: Sicherung und Prüfung mit zwei Geräten (F-278, Prüfpunkt 217) – es gab dort schon Datenverluste.
- Neue Fenster eines Desks öffnet `useWindows.ts` mit `window.open` und verbindet sie über `BroadcastChannel`; Schritt 5 setzt dort an.

## Geprüft in A475
- **Online-Lauf zu `d43ca3c` (A474):** build „success“ 17:38:41 UTC, deploy „success“ 17:39:02 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- **A474 online** (eingebauter Browser, `?test=slot`): Portfolio im Portal ohne weißen Streifen, Rahmen rgb(12, 12, 15); drei Wikipedia-Portale weiter weiß. Windows XP: Kopfleiste dunkel und lesbar, auch bei Hover und offenem Menü. Menü zeigt „Version A474“, ES-zen trägt A474 in der ausgelieferten Datei.
- **Nicht geprüft:** Safari, iPhone, iPad, englische Oberfläche; die übrigen Retro-Designs online.

## Geändert in A475
- Nur Dokumente und Projektdaten: Lastenheft F-80 (Entscheidungen), F-285 (Gast-Modus, neu), Zeilen „Server und Kosten“, „Apple-Entwicklerkonto“, „Lokale Daten“; `live_project.py A475 2026-12-22`. `gpm.test.ts` zählt jetzt 249 F-Punkte (bei jedem neuen F-Punkt mitziehen, sonst scheitert der Online-Bau). 3456 Tests grün, Typprüfung ohne Fehler. **Keine Funktion geändert**, darum kein Eintrag im Handbuch.

## Entschieden (Enrico 22.12.)
- Zeitnah kein Server und keine Konten (F-70 bis F-73, F-81 bis F-83 ruhen). Store-Erweiterung, „Teilen“ auf Android, Foto-Lesung und Teilen von Plänen: später.
- Desktop-App vor den Cases für ganze Desks (F-53). Die Cases sind der Vorschlag danach, noch nicht entschieden.

## Offen
- Prüflisten A379–A474, P9 (76/75). Sonst wie in A467 unter „Offen“.
- In `.git/objects/` lag am 22.12. noch eine leere `maintenance.lock` vom 21.12.; cpo geht trotzdem. Nur bei Fehlern nach Lehre 392 umbenennen.

## Werkzeuge
Wie A474, dazu:
- **Electron im Container:** Die Dateien von `github.com/electron` sind dort erreichbar (22.12. geprüft, aktuell 45.8.2). Lade- und Menü-Prüfung der Probe ist damit vermutlich schon vorab unter Linux möglich (Xvfb); Anmelden, erster Start und Monitore nur auf dem Mac.
