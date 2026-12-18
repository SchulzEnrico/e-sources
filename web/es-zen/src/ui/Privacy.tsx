/** A363 (F-282, Doc A362 „Datenschutz nach DSGVO“): Datenschutzerklärung. Jeder Satz muss zum Code passen – ändert sich dort etwas, hier mitziehen. */
import { OFF_CREDIT, OFF_PRIVACY } from '../model/openFood';
import { Sheet } from './Sheet';

export const PRIVACY_DATE = '18.12.2026';
const IMPRESSUM = 'https://schulzenrico.github.io/impressum.html';
const A = (p: { href: string; children: string }) => <a href={p.href} target="_blank" rel="noopener noreferrer">{p.children}</a>;
export function PrivacySheet(props: { onClose: () => void; onBack?: () => void }) {
  return (
    <Sheet title="Datenschutz" sub={`Stand: ${PRIVACY_DATE}`} onClose={props.onClose} onBack={props.onBack}>
      <div className="legal">
        <h3>Das Wichtigste</h3>
        <ul className="plain">
          <li>Was du einträgst, bleibt auf deinem Gerät. ES-zen hat keinen eigenen Server, und niemand außer dir sieht deine Einträge.</li>
          <li>Es gibt keine Werbung, keine Cookies und keine Auswertung deiner Nutzung.</li>
          <li>Nur wenn du den Abgleich einrichtest, verlassen deine Einträge das Gerät, vorher verschlüsselt.</li>
        </ul>
        <h3>Wer verantwortlich ist</h3>
        <p>Enrico Schulz, Hamburg. Anschrift und E-Mail stehen im <A href={IMPRESSUM}>Impressum</A>.</p>
        <h3>Was auf deinem Gerät liegt</h3>
        <p>Dein Profil, deine Einträge, Workbooks, Notizen und Einstellungen stehen im Speicher dieses Browsers, dazu ein Merker, ob du den Rundgang schon angeboten bekommen hast, und – nur mit PIN für Workbooks – die Zahl falscher Versuche für die Wartezeit. Die PIN selbst wird nie gespeichert, nur ein daraus berechneter Prüfwert im Profil; er wandert verschlüsselt im Abgleich mit und steht in der gesicherten Datei. Das ist nötig, damit die App überhaupt funktioniert (§ 25 Abs. 2 Nr. 2 TDDDG). Auch Feedback bleibt dort, bis du es selbst verschickst oder es über deinen eigenen Abgleich an deinen Rechner geht (siehe unten).</p>
        <p>Die Einträge sind auf dem Gerät nicht zusätzlich verschlüsselt. Wer dein entsperrtes Gerät in der Hand hat, kann sie lesen.</p>
        <h3>Beim Öffnen der Seite</h3>
        <p>ES-zen liegt bei GitHub Pages, einem Dienst der GitHub, Inc. in den USA. Beim Laden der App und beim Nachsehen, ob es eine neue Fassung gibt, erhält GitHub deine IP-Adresse und übliche Angaben wie Uhrzeit und Browser. GitHub speichert die IP-Adresse aus Sicherheitsgründen. Deine Einträge sind nicht dabei.</p>
        <p>Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO, das Interesse an einer sicheren und zuverlässigen Seite. Mehr steht in der <A href="https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement">Datenschutzerklärung von GitHub</A>.</p>
        <h3>Abgleich mit deinen Geräten (freiwillig)</h3>
        <p>Richtest du ihn ein, legt ES-zen alle Einträge des Profils in ein geheimes Gist in <b>deinem eigenen</b> GitHub-Konto. Sie werden vorher auf deinem Gerät mit deinem Kennwort verschlüsselt. Das Kennwort wird nirgends gespeichert, und GitHub sieht nur Zeichensalat. Schlüssel und Verbindung bleiben auf dem Gerät. Beenden kannst du den Abgleich jederzeit im Menü.</p>
        <h3>Als Gast an einem fremden Gerät (freiwillig)</h3>
        <p>Als Gast liegen Profil, Einträge, Schlüssel und Kennwort nur im Arbeitsspeicher dieses Fensters, nicht im Speicher des Browsers. Jede Änderung geht nach wenigen Sekunden verschlüsselt in deinen Abgleich bei GitHub (wie oben). Beim Abmelden – von Hand oder nach der gewählten Zeit ohne Eingabe – leert ES-zen diesen Speicher, versucht die Zwischenablage zu leeren und entfernt die Offline-Fassung der App wieder, wenn sie erst durch diese Sitzung auf das Gerät kam. Ein verbundener Ordner, Dateien und Daten des Gerätebesitzers werden nicht angefasst. Dateien lädt ES-zen als Gast nur nach Rückfrage herunter; sie bleiben dann im Ordner „Downloads“. Der Verlauf des Browsers (die Adresse der Seite) liegt außerhalb von ES-zen, deshalb der Rat zum privaten Fenster.</p>
        <h3>Feedback an deinen Rechner (freiwillig)</h3>
        <p>Hast du den Abgleich eingerichtet und am Rechner einen Ordner verbunden, gehen Meldungen aus „Feedback“ samt Bildschirmfotos von selbst dorthin. Unterwegs liegen sie verschlüsselt in einem zweiten geheimen Gist in <b>deinem eigenen</b> GitHub-Konto. Sobald sie im Ordner sind, nimmt ES-zen sie dort heraus; verschlüsselte ältere Stände bleiben im Verlauf des Gists, bis du es löschst. Im Ordner sind sie nicht verschlüsselt. Löschst du eine Meldung in ES-zen, bleibt ihre Datei im Ordner und wird als zurückgezogen gekennzeichnet. Abschalten kannst du das am Rechner unter „Ordner verbinden“. Ich bekomme davon nichts, außer du schickst es mir.</p>
        <h3>Fotos und Einsprechen</h3>
        <p>Fotos und Screenshots von Packungen und Strichcodes liest ES-zen auf deinem Gerät, sie werden nicht hochgeladen. Liest du einen Strichcode live mit der Kamera, bleibt das Kamerabild im Arbeitsspeicher; gespeichert oder verschickt wird es nicht, und die Kamera geht aus, sobald gelesen ist. Ob der Browser sich die Freigabe der Kamera merkt, regelt der Browser. Auch das Einsprechen über den Knopf der App läuft auf dem Gerät, gespeichert wird nur der Text. Nimmst du das Mikrofon deiner Tastatur, gelten die Regeln deines Geräts.</p>
        <h3>Strichcode bei Open Food Facts nachsehen (freiwillig)</h3>
        <p>Tippst du auf „Bei Open Food Facts nachsehen“ oder „Leere Felder von Open Food Facts füllen“, fragt ES-zen die freie Datenbank Open Food Facts nach diesem einen Strichcode. Betrieben wird sie von einem gemeinnützigen Verein in Frankreich. Dorthin gehen nur die Nummer, deine IP-Adresse und übliche Angaben wie Uhrzeit und Browser. Name, Profil und Einträge gehen nicht mit, ES-zen schickt keine Anmeldedaten und keine Herkunftsseite. Gefragt wird nur, wenn du tippst, jedes Mal neu.</p>
        <p>Rechtsgrundlage ist Art. 6 Abs. 1 lit. a DSGVO, deine Einwilligung durch das Antippen. Ohne Antippen bleibt der Strichcode auf deinem Gerät. Mehr steht in der <A href={OFF_PRIVACY}>Datenschutzerklärung von Open Food Facts</A>. Die Daten stehen unter der Open Database License: {OFF_CREDIT}.</p>
        <h3>Medikamente: Beim BfArM nachsehen (freiwillig)</h3>
        <p>Tippst du bei einem Medikament auf „Beim BfArM nachsehen“, öffnet dein Browser die öffentliche Arzneimittel-Datenbank des Bundesinstituts für Arzneimittel und Medizinprodukte (portal.bfarm.de). ES-zen kopiert dabei nur die PZN in deine Zwischenablage und schickt selbst nichts dorthin. Was du dort eingibst, regelt die Datenschutzerklärung des BfArM. Den Namen einer Nahrungsergänzung holt ES-zen auf Antippen wie bei Lebensmitteln von Open Food Facts.</p>
        <h3>Ordner, Datei, PDF und Tabelle</h3>
        <p>Das entsteht nur, wenn du es auslöst oder einen Ordner verbindest. Diese Dateien sind nicht verschlüsselt. Wohin du sie legst oder wem du sie schickst, entscheidest du.</p>
        <h3>Kacheln teilen (freiwillig)</h3>
        <p>Teilst du eine Kachel, steckt sie im Link hinter „#“ oder in einer kleinen Datei: Name, Nährwerte, Portion, Strichcode, Alkoholgehalt, Quelle und bei Gerichten die Zutaten. Nie deine Einträge, dein Name, dein Profil oder Zeiten. Der Teil hinter „#“ wird nicht an GitHub übertragen, steht aber lesbar in der Nachricht oder Mail, mit der du ihn schickst – wer den Link hat, sieht Name und Werte. ES-zen schickt dabei nichts selbst ins Netz; das Teilen-Menü deines Geräts übernimmt den Versand. Wer eine Kachel empfängt, sieht zuerst eine Vorschau; übernommen wird nur auf Antippen. Kacheln aus Befinden, Gewohnheiten und Medikamente lassen sich nicht teilen.</p>
        <h3>Gesundheitsdaten und „Gewohnheiten“</h3>
        <p>Vieles in ES-zen sagt etwas über deine Gesundheit und ist deshalb besonders geschützt (Art. 9 DSGVO). Du trägst es freiwillig und für dich selbst ein. Dazu gehören auch Werte, die du unter „Soll und Grenzen“ als ärztlich festgelegt einträgst, samt Vermerk. Sie bleiben im Profil wie alle anderen Einträge. Seit dem 18.12.2026 kannst du dazu „Meine Praxen“ (Name, Fachrichtung, freiwillig Telefon) und Empfehlungen ohne Zahl eintragen; frühere ärztliche Angaben bleiben mit Datum und Praxis im Verlauf, bis du sie entfernst.</p>
        <p>Für den Bereich „Medikamente“ (Einnahmeplan und abgehakte Einnahmen) fragt ES-zen eigens nach deiner Einwilligung (Art. 9 Abs. 2 lit. a DSGVO), getrennt von den Gewohnheiten. Dieser Bereich kommt nie in den verbundenen Ordner, in Bericht und Tabellen nur, wenn du ihn antippst. Die Warnung beim Mischen liest dafür die abgehakten Medikamente und Getränke mit Alkohol unter „Trinken“; gezählt oder gespeichert wird dabei nichts zusätzlich. „In den Kalender“ erzeugt eine Datei mit Namen, Stärke, Menge und Uhrzeiten, die du selbst teilst oder sicherst; was dein Kalender damit tut, liegt bei seinem Anbieter. Nimmst du die Einwilligung zurück, werden Plan und Einnahmen gelöscht, mit Abgleich auch auf deinen anderen Geräten und in allen älteren Ständen bei GitHub; Praxen, ärztliche Werte und Empfehlungen bleiben.</p>
        <p>Was du unter „Arbeit und Erholung“ einträgst, sieht ebenfalls niemand außer dir, auch kein Arbeitgeber. Hinweise zu Essen, Arbeitszeit und Schlaf rechnet ES-zen auf deinem Gerät aus. Jeden kannst du unter „Hinweise einstellen“ abschalten.</p>
        <p>Für den Bereich „Gewohnheiten“ fragt ES-zen vorher ausdrücklich nach deiner Einwilligung (Art. 9 Abs. 2 lit. a DSGVO). Du kannst sie jederzeit zurücknehmen: im Bereich unter „Einstellen“. Von Fragebögen merkt sich ES-zen nur Tag und Punkte, nie die Antworten. Ärztlich festgelegte Werte zu Alkohol und Koffein (unter „Soll und Grenzen“) gehören zu diesem Bereich: Sie kommen nie in den verbundenen Ordner. Nimmst du die Einwilligung zurück, wird alles aus diesem Bereich gelöscht, mit Abgleich auch auf deinen anderen Geräten und in allen älteren Ständen bei GitHub. Was bis dahin geschah, bleibt rechtmäßig.</p>
        <h3>Links nach draußen</h3>
        <p>Quellen und die Fragebögen Fagerström und ASSIST stehen auf anderen Webseiten. Erst wenn du einen solchen Link antippst, erfährt deren Betreiber deine IP-Adresse und was du dort eingibst. ES-zen schickt nichts mit.</p>
        <h3>Löschen und mitnehmen</h3>
        <p>Jeden Eintrag und das ganze Profil kannst du selbst löschen. Mitnehmen kannst du alles im Menü unter „Als Datei sichern“. Löschst du ein Profil oder beendest den Abgleich, bleiben die Gists in deinem GitHub-Konto, bis du sie dort löschst. Wie lange GitHub Gelöschtes noch in eigenen Sicherungen hält, steht in dessen Datenschutzerklärung.</p>
        <h3>Deine Rechte</h3>
        <p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch (Art. 15 bis 21 DSGVO). Deine Einträge liegen nur bei dir, deshalb kann ich sie weder einsehen noch für dich herausgeben. Beschweren kannst du dich bei einer Aufsichtsbehörde, zum Beispiel beim <A href="https://datenschutz-hamburg.de/">Hamburgischen Beauftragten für Datenschutz und Informationsfreiheit</A>.</p>
      </div>
    </Sheet>
  );
}
