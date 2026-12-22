# A466 – Übergabe E-Sources (Untersuchen verständlicher und eingefärbt, eckiger Hover in der Library)

Stand: 22.12.2026 · Chat A466 · Nächster Chat: **A467 E-Sources** · ein Commit nach Enricos „cpo“ (nur E-Sources, Portfolio unverändert)

## Startanweisung für den neuen Chat
> Das ist Chat **A467 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` („Untersuchen (E-Sources, A465)“, „Code einfärben“ und Lehren 373–382) und Lastenheft F-200 („Gebaut A466“ mit den Entscheidungen aus Doc A466). **Online-Lauf zum letzten Commit prüfen (3426 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A466 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A467
1. **Rückmeldungen von Enrico zuerst.** Die Erweiterung ist seit dem 22.12. in seinem Chrome eingerichtet (1.0.0). Für die Angaben im Baum einmal in `chrome://extensions` auf den Pfeil zum Neuladen (dann 1.1.0) und E-Sources neu laden. Er wurde gebeten, „Element wählen“ und „Download SVG“ an svgviewer.dev auszuprobieren; seine Antwort steht noch aus.
2. **„Untersuchen“ als eigener Slot bauen** (Doc A466 „Untersuchen als eigener Slot neben dem Portal“, https://claude.ai/artifact/EJfN164pEsSBc7oQQNJSyE, PDF `docs/Arbeitspakete/A466_Untersuchen_eigener_Slot.pdf`). Enricos Antworten, alles entschieden:
   1. **Alle drei Orte**, Rad im Kopf „Daneben · Im Portal · Schwebend“, Standard „Daneben“, Wahl je Gerät merken.
   2. **Daneben:** Slot rechts neben dem Portal, teilt sich dessen Fläche, verschiebbar wie jeder andere. Kein Platz: im Portal, mit Hinweis dort.
   3. **Schwebend:** Fenster wie bei ES-zen; es überlagert die Main Stage nicht.
   4. **Ein Untersuchen-Slot je Desk, je untersuchtem Portal ein Reiter.** Das gerade untersuchte Portal und der Untersuchen-Slot tragen dieselbe deutliche, aktive Hervorhebung; beim Wechsel des Reiters springt sie sichtbar mit. Nicht nur Farbe (NF-03): Name des Portals im Reiter und Kopf.
   5. Tab-Wechsel im Portal: Er fragte „was ist am Besten?“ – Empfehlung im Doc: Der Reiter folgt dem sichtbaren Tab.
   6. Portal zu oder „</>“ aus: Reiter schließt mit, mit dem letzten auch der Slot, Fläche zurück.
   7. Zählt nicht in der Fokusanzeige.
3. **A466 online prüfen** (`?test=slot`, frisch laden, Lehre 357): Portfolio untersuchen – Baum mit Angaben, „Gewählt: …“, Quelltext und Stile farbig, Markierung nach Wechsel der Ansicht am gewählten Element; „Erneut versuchen“ bei einer fremden Seite. Library: Hover eckig über die ganze Zeile, auch in „Weiterbildung KAM“.
4. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A467, Commit-Text, Begrüßungstext mit Titel, Projektstand.

### Gedanken zum Bau von 2 (gelesen, noch nichts angelegt)
- Reiter in Portalen zeigen schon anderes als Webseiten: `Tab.note`, `view`, `project`, `doc`, `folder` (`types.ts`, `tabShow` in `useWorkspace.ts`, `PortalShow.tsx`). Naheliegend ist ein weiterer Verweis, z. B. `Tab.inspect` = Id des untersuchten Portals. Verschieben, Stapeln, Speichern gehen dann wie bei jedem Portal. In `storage.ts` beim Laden prüfen, dass das Portal noch da ist.
- „Offen“ bleibt `devView.inspect` am untersuchten Portal. Portal und Reiter gleicht eine reine Funktion nach jeder Aktion ab: Reiter ohne untersuchtes Portal weg; Reiter von Hand geschlossen = Untersuchen aus.
- `Inspector` bekommt den Rahmen über `frame()` – von außen erreichbar über `keptFrameOf('<Portal>:<Tab>')` oder das sichtbare `iframe.win__frame` im Portal. `pageKey` braucht Tab, Adresse und Neuladen des untersuchten Portals.
- Zu bedenken: Pausieren (das untersuchte Portal darf nicht einschlafen, solange sein Reiter vorn ist), Vollbild und Stack (untersuchtes Portal verdeckt: Satz mit Knopf „Nach vorn“), Zusatzfenster (`win`, zieht mit), „zuletzt geschlossen“, `focus.ts` (nicht zählen), Mindestgröße 240 × 160, Telefon nur „Im Portal“.
- Neuer Slot: `newSlot(side, near, …)` in `App.tsx`, Aktion `addArea`; Fokus nach Lehren 366–368. Schwebend: `ZenFloat.tsx`, `zenWindow.ts` als Muster.

## Geprüft in A466
- **Online-Lauf zu `cbb648a` (A465):** build „success“ 11:50:20 UTC, deploy „success“ 11:50:40 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- **A465 online** (`?test=slot`, 1440 px): „Ändern“ am Portfolio (Text, Farbe, Ablehnung, Rückgängig, Zurücksetzen), Anleitung ohne Erweiterung an svgviewer.dev, „</>“ aus im schmalen Portal: Fokus auf „☰“, „Eigener Tab“ ganz zu sehen. Drei Befunde, behoben (unten).
- **Erweiterung mit echter Seite:** Enricos Bilder von 13:04 und 13:06 zeigen svgviewer.dev mit Baum und Quelltext in seinem Chrome.
- **A466** im Container in Chromium mit und ohne Erweiterung an einer Testseite, Library im Demo-Bestand dunkel und hell, mit Maus und Tastatur.
- **Nicht geprüft:** A466 online, Erweiterung 1.1.0 an echten Seiten, Seiten ohne Einbettung, „Weiterbildung KAM“ mit verbundenem Ordner, englische Oberfläche, Safari, iPhone, iPad.

## Gebaut in A466
- **Library (Enrico 12:57):** Hover eckig und über das ganze Lesezeichen, bei Tastaturfokus derselbe Rahmen kräftiger. Namen links in einer Flucht: Ein gleichnamiger Stil aus dem Formular (V208, `.bm-open`) hatte sie in die Mitte gerückt, das Formular heißt jetzt `.bm-openform`.
- **Baum (Enrico 13:04):** Hinter jedem Namen Text oder wichtigste Angabe (`nodeMore`), nie Werte aus Feldern. Unter der Suche „Gewählt: …“ mit „Stile“ und „Ändern“. Ohne Fläche: Satz statt „0 × 0“. Nach „Element wählen“, einem Treffer und beim Zurückkehren rollt der Baum zur gewählten Zeile.
- **Einfärbung (Enrico 13:07):** `highlight.ts` für HTML, CSS, JavaScript; Quelltext, Baum, Stile; Farbwerte mit Farbfeld; ab 2000 Zeichen je Zeile ohne Farbe.
- **Befunde aus der Online-Prüfung:** Markierung blieb nach Wechsel der Ansicht auf einer anderen Zeile. Schild lag bei großen Elementen unter dem Portal. „Erneut versuchen“, Treffer, „Ändern …“ und „Setzen“ verloren den Fokus.
- Erweiterung 1.1.0 (nur `leser.js`, `INSPECT_V` gleich), Handbuch, Lastenheft F-200, Lehren 378–382, `live_project.py A466 2026-12-22`, Tests `a466.test.ts` (8) und `highlight.test.ts` (4). Hilfe und Tour unverändert, sie kommen mit dem eigenen Slot.

## Prüfliste A466 für Enrico
Erweiterung in `chrome://extensions` neu laden, dann svgviewer.dev › „Untersuchen“: Angaben im Baum, „Element wählen“, Quelltext in Farbe. Library: Hover. „Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Tooltip nach Esc:** Klappt die Leiste eines Portals mit Esc zu oder mit Enter auf, erscheint am Knopf mit dem Fokus sofort sein Tooltip und liegt über der Leiste darunter (`Overflow.tsx`: dort `focus()` statt `focusQuiet`, Lehre 359). Von Enrico nicht gemeldet; beim Umbau des Portal-Kopfs mitnehmen.
- **Untersuchen, Grenzen:** Das Innere von Rahmen in der Seite und von Bauteilen mit Schattenbaum zeigt der Baum nicht. Fehler, die schon beim ersten Laden entstehen, stehen erst nach Neuladen bei offenem Slot in der Konsole.
- Weg C (Erweiterung im Store, mit „An E-Sources senden“, F-198): später, nur auf Enricos Wunsch.
- Alles Weitere unverändert wie in A465 unter „Offen“ (ab „Ältere offene Fenster“), Prüflisten jetzt A379–A466.

## Werkzeuge
Wie A465, dazu:
- **Container:** `git clone --depth 1` von GitHub, `npm ci`; geänderte Dateien als Archiv nach `/mnt/user-data/outputs` und mit `device_commit_files` zurück.
- **Library mit Lesezeichen im Testbrowser:** `?demo=crm&voll`, Rad auf „Sources“, Library eines Portals, Rad auf „Alle“ (30 Lesezeichen). `?test=slot` und `?test=voll` haben keine.
- **Klicks in fremde Rahmen:** `device_scale_factor` 1 lassen (Lehre 382).
