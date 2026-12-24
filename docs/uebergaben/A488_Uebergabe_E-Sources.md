# A488 – Übergabe E-Sources (Desks einzeln abgleichen; alle Desks laden zusammen neu)

Stand: 24.12.2026 früh · Chat A488 · Nächster Chat: **A489 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was Enrico tun muss |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A488** | beim Wechsel auf A488 jeden Desk noch einmal einzeln „Neu laden“, ab dann lädt einer alle; auch iPhone, iPad und andere Browser |
| Hülle der Desktop-App | **1.3.1** | nicht neu bauen |
| ES-zen | **A488** | nichts |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

**Alle Geräte neu laden ist wichtig:** Ein Gerät mit A487 oder älter kennt keine Zeiten je Desk und liefert beim Abgleich weiter alle Desks zusammen.

## Startanweisung für den neuen Chat
> Das ist Chat **A489 E-Sources**. **Möglichst selbstständig arbeiten**, bei längerem Bauen zwischendurch kurz melden. Zuerst diese Datei, dann Lastenheft **F-288**, **F-278**, **F-286**, **F-287**, **F-80** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–460). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A488 noch nicht im Commit, fehlt das cpo. Dann auf den Dateien im Projektordner weiterbauen und den Commit-Text für A488 und A489 zusammen liefern. Nach dem cpo: Versionen prüfen und den Online-Lauf (build und deploy grün, 0 Anmerkungen; GitHub-API mit `curl` aus `device_bash`, die Seite selbst nur im eingebauten Browser, github.io ist in der VM gesperrt). Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) und „2 Aus ES-zen“ nachsehen. Prüflisten A379–A488 und P9 (76/75) kommen von Enrico, nicht danach fragen. Schutzregeln aus Doc A362 gelten fest. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282).

## Als Nächstes: Passwörter speichern (F-288)
Enrico, 24.12. 07:21: Wer sich irgendwo anmeldet, soll das Passwort speichern können. Zuerst ein Entscheidungs-Doc, dann bauen. Zu klären: Speicherort und Verschlüsselung (z. B. `safeStorage` von Electron mit dem Schlüsselbund des Macs) oder ein vorhandener Passwortmanager, Freigabe vor dem Ausfüllen, was im Browser geht (dort liegen fremde Seiten im iframe, E-Sources kommt nicht an die Felder), Gast-Modus. Nie ins Gist, nie in die Sicherungen. Fremde Seiten haben bisher kein Preload (F-80, Schritt 3), das müsste sich dafür ändern; wahrscheinlich braucht es eine neue Hülle (Fassung erhöhen).

## Mit Enrico, immer nur ein Schritt
1. „New“ in „Notes & Docs“: Das Rad steht auf „Pad“, „Slot“ wechselt nach „Sources“.
2. Ziehen am Mac: ein Sheet am Reiter und einen Tab. Pad zurück in den Main Desk: Der leere Notizblock muss verschwinden.
3. **Profilbild:** In beiden Desks steht das „E“ (in der Sicherung vom 24.12. ist keins). Enrico setzt eins, danach Main Desk, Desk 2 und ein zweites Gerät prüfen.
4. **Monitore:** Desk 2 breiter als 1728 ziehen, einen dritten Desk auf den HP M27f legen, neu starten, dann einmal umstecken.
5. **„Desk 2“:** Bleibt er? Offen.
6. **Neu in A488:** einen Desk neu laden, sobald A489 online ist: Alle müssen folgen. Am Mac Desk 2 ändern und am iPhone den Main Desk: Beides muss bleiben.

## Geändert in A488
- **A487 eingespielt:** Im Projektordner lag nur die Hälfte, das fertige Paket noch in „Claude outputs“. Commit `050659c`, online geprüft (build und deploy „success“, 0 Anmerkungen, E-Sources und ES-zen A487).
- **Sicherung vom 24.12. bestanden** (02:26 Uhr, 1,6 MB, 561 Notizen, 67 Sources, 3 Bilder, 1 Tonaufnahme). Die Chrome-App darf weg, Daten beim Löschen nicht mitlöschen.
- **F-278, Desks je Desk** (Doc A488, Option B, D1–D7): `mergeDesks.ts` mit drei Teilen in `sync` (`desks`, `deskArr`, `deskOf`), `keepLosers` legt die unterlegene Fassung als Layout ab, Meldung nennt den Desk. `rescueLayouts` arbeitet jetzt je Desk. `unionSync` für zwei Desk-Fenster.
- **F-168, zusammen neu laden:** „hallo“ im Fenster-Kanal nennt die Bau-Kennung, ältere Desks laden sich neu, je Fassung einmal.
- `a488.test.ts`, `desks_abgleich_pruefen.py`, `a487.test.ts` und `v333.test.ts` angepasst, Handbuch, Lastenheft, Lehren 457–460.

## Grenze
Ändern beide Geräte denselben Desk und fehlt danach nur ein **Tab** in einem Portal, das beide haben, legt der Abgleich kein Layout an (D2 nennt nur Portale).

## Offen
- Prüflisten A379–A488, P9 (76/75). In „Downloads“ zwei unverschlüsselte Sicherungen vom 23.12. (09-01 und 09-23), können jetzt weg.
- Hat ein Desk nur ein Layout, geht dessen eigener Name beim Neuladen verloren (`parseDeskLayouts`).
- Leere Portale und leere Notizblöcke vom Ausprobieren schließt Enrico selbst.
- `~/Projects/_to_delete/` und `Claude outputs/A487_fertig.tgz` können weg.
