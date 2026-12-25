# A520 – Übergabe E-Sources (Windows-App als Download, Cockpit ohne Maus)

Stand: 25.12.2026 mittags · Chat A520 · Nächster Chat: **A521 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A520** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App am Mac | **1.6.5** | gebaut A510, nicht neu bauen |
| Desktop-App für Windows | **1.6.5** | GitHub baut sie nach dem cpo selbst und stellt sie zum Laden bereit; Test an Enricos Windows-Rechner offen |
| ES-zen | **A520** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A521 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-80** (Anfang) und **F-153**, `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 497–543). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A520 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (GitHub-API mit `curl` aus `device_bash`): **build, deploy, windows-bauen und windows-freigeben** grün, 0 Anmerkungen, dann das Release `windows-1.6.5` und ob https://schulzenrico.github.io/e-sources/windows/ und der Download-Link antworten. Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A520 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei. Freigaben braucht der übliche Ablauf keine: Lesen, Schreiben, Tests und GitHub gehen, Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** `device_bash` am Mac ist voll (58 MB frei), dort keine Testkopie. Im Arbeitsbereich in der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Vorher prüfen, dass der Klon denselben Commit hat wie der Projektordner.

## Als Nächstes
1. Enricos Rückmeldung vom Windows-Rechner hat Vorrang. Er lädt die App über die neue Seite.
2. Danach passende kleine Punkte aus dem Lastenheft, Funktion vor Design. Zuerst im Code suchen (Lehren 536, 538, 542). Kandidat: Hinweise an neuen Funktionen (F-95), nicht gebaut; vorher bedenken, dass Enrico keine störenden Meldungen will.

## Geändert in A520
- **Windows-App als Download (F-80), Enricos Wunsch 12:32:** Seite `web/public/windows/index.html` mit Knopf und Anleitung in vier Schritten, ohne Skripte und fremde Inhalte. Eintrag „Desktop-App für Windows …“ im Zahnrad unter „Daten & Geräte“, nur im Browser. Der Hinweis auf eine neue Hülle unter Windows nennt die Adresse.
- **GitHub-Ablauf (`pages.yml`):** `windows-bauen` (Leserecht, nur wenn es das Release zur Fassung noch nicht gibt) und `windows-freigeben` (einziges Schreibrecht, ohne Code aus dem Repo). Veröffentlichtes wird nie überschrieben. Scheitert einer der beiden, geht E-Sources trotzdem online.
- **Cockpit ohne Maus (F-153, NF-03):** Die Knöpfe an Portal-, Pad- und Sheet-Zeilen waren auf iPad und iPhone unsichtbar, aber antippbar, auch „Schließen“. Jetzt sichtbar, 44 Pixel. Ebenso Logo-, Titelbild- und Medienknöpfe auf den Blättern (dort nur per Regel, nicht im Browser geprüft).
- **Rad „Nur dieses Portal“ / „Ganzer Slot“** im Fenster „Verschieben“, damit geht Tauschen auch ohne Umschalttaste. Das Rad steht nur da, wo beides etwas anderes tut.
- **Behoben:** Filterfeld im Cockpit ragte am iPhone über den rechten Rand.
- Nachgezogen: Texte deutsch und englisch, Tour, Handbuch, Lastenheft, Live-Projekt, Lehren 541 bis 543.

## Sicherheit (Enrico 12:34: „dass das keiner klauen oder hacken kann“)
- Geprüft: keine Schlüssel oder Kennwörter im Repo und im Verlauf, keine Daten von Enrico im Windows-Paket. Fremde Seiten in der App laufen abgeschirmt (`contextIsolation`, `sandbox`), Passwörter und Angaben gibt die Hülle nur an E-Sources selbst.
- **Grenze:** Das Repo ist öffentlich, samt Lastenheft und Übergaben. Kopieren ist technisch möglich und nur rechtlich verboten (`LICENSE`: alle Rechte vorbehalten). Privat stellen ginge, braucht für die Webseite aber einen bezahlten GitHub-Plan. Enricos Entscheidung, offen.
- In alten Übergaben (A356 bis A383), im Handbuch und in einem Beispieltext von ES-zen stehen Vornamen bzw. private Ordnernamen. Enrico weiß Bescheid, Entfernen ist offen. Aus dem Verlauf verschwinden sie dadurch nicht.
- Ohne gekauftes Zertifikat warnt Windows beim ersten Start.

## Von Claude festgelegt, noch nicht bestätigt
- Das Fenster „Verschieben“ beginnt wie bisher mit „Nur dieses Portal“ (V) bzw. „Ganzer Slot“ (Umschalt+V).
- Auf schmalen Touch-Geräten weichen in der Zeile Seite und „vorn“ dem Namen.
- Die Downloadseite ist deutsch und für Suchmaschinen ausgenommen.
- Aus A519 und früher: siehe dort.

## Geprüft in A520
- A519 (`b78bf92`) online: build und deploy „success“, 0 Anmerkungen.
- 3862 Tests und der Bau laufen durch, davon 5 neue in `a520.test.ts`.
- Neue Browserprüfung `radar_touch_pruefen.py` (iPad quer und hoch, iPhone, hell, dunkel, englisch) ohne Fehler, ebenso `radar_tauschen_` und `pad_lageplan_pruefen.py`. Downloadseite und Eintrag im Zahnrad im Browser geprüft.
- `windows_bauen.mjs` läuft unter Linux durch. Der GitHub-Ablauf selbst läuft erst nach dem cpo zum ersten Mal.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12.

## Am Mac, iPhone und unter Windows noch nicht geprüft
- Cockpit auf dem echten iPad und iPhone (Safari), geprüft ist nur Chrome mit Touch.
- Die Windows-App auf einem echten Windows-Rechner.
- Unverändert aus A519 und früher.

## Mit Enrico, immer nur ein Schritt
- **Windows:** Nach dem cpo am Windows-Rechner schulzenrico.github.io/e-sources/windows öffnen und auf „Herunterladen“ klicken. Er schreibt, was er sieht.
- Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Nach jeder Änderung an der Hülle die Fassung erhöhen, sonst entsteht kein neuer Download.
- Geprüfte Pakete liegen in `Projects/_to_delete/` (A509_… bis A520_…) und können weg.
- Übrige offene Punkte: siehe Übergaben A519, A518, A517, A516, A515, A514, A513, A512, A511, A510, A508, A507, A505, A504, A503, A501 und A494.
