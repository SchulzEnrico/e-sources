/** Ordner verbinden (Enrico 17.12. 06:50): ein Fenster zum Einrichten, eine Zeile unter „Synchronisieren“ */
import { useState, useSyncExternalStore } from 'react';
import { Icon } from '../../../src/components/Icon';
import type { Profile } from '../model/data';
import * as F from '../model/folder';
import { BEFORE, FEEDBACK, IN, OUT } from '../model/folderData';
import { Sheet } from './Sheet';
import { useSync, when } from './SyncSheet';

export const useFolder = (pid: string): F.FolderState => useSyncExternalStore(F.subFolder, () => F.folderState(pid));

/** Nur zu sehen, wenn ein Ordner verbunden ist */
export function FolderBar(props: { pid: string; onOpen: () => void }) {
  const f = useFolder(props.pid);
  if (f.status === 'off') return null;
  return (
    <div className="syncbar syncbar--folder" data-fb="Ordner">
      {f.status === 'ask'
        ? <button type="button" className="btn" onClick={() => void F.allowFolder()}><Icon name="inbox" size={20} /> Ordner freigeben</button>
        : <button type="button" className="btn" onClick={props.onOpen}><Icon name="inbox" size={20} /> Ordner</button>}
      <p role="status" className={f.status === 'error' ? 'err' : undefined}>{f.status === 'ask' ? 'Der Browser möchte nach dem Neustart einmal dein Ja. Nimm „Bei jedem Besuch zulassen“, dann fragt er nicht mehr.' : f.status === 'error' ? f.error : f.say ? `${f.say} ✓` : f.out ? `„${f.name}“ – gesichert ${when(f.out)}` : `„${f.name}“ ist verbunden`}</p>
    </div>
  );
}

export function FolderSheet(props: { profile: Profile; onClose: () => void; onBack?: () => void }) {
  const p = props.profile;
  const f = useFolder(p.id);
  const synced = useSync(p.id).status !== 'off';
  const [err, setErr] = useState('');
  const pick = () => { setErr(''); F.pickFolder(p.id).catch(() => setErr('Dieser Ordner lässt sich nicht verbinden. Nimm einen Ordner unter „Schreibtisch“ oder „Dokumente“.')); };
  return (
    <Sheet title="Ordner verbinden" sub={`Profil „${p.name}“`} onClose={props.onClose} onBack={props.onBack}>
      {!F.canFolder() ? (
        <><p>Auf diesem Gerät kann der Browser keinen Ordner öffnen. Das geht am Rechner mit Chrome oder Edge.</p><p className="hint hint--left">Was dort aus dem Ordner kommt, steht über den Abgleich auch hier.</p></>
      ) : f.status === 'off' ? (
        <>
          <p>Du wählst den Ordner einmal. Danach läuft es von selbst, solange ES-zen offen ist:</p>
          <ul className="plain"><li>Neue Dateien aus <b>„{IN}“</b> kommen in deine Workbooks.</li><li>Deine Workbooks und Spielregeln werden in <b>„{OUT}“</b> gesichert, zum Beispiel zum Auswerten mit Claude.</li><li>Dein <b>Feedback zu ES-zen</b> landet daneben unter „{FEEDBACK}“. Mit Abgleich auch das vom iPhone und iPad.</li></ul>
          <button type="button" className="go" data-first="" onClick={pick}>Ordner wählen …</button>
          <p className="hint hint--left">Wähle den Ordner, in dem diese beiden liegen, zum Beispiel „ES-zen Austausch“. Fehlen sie, legt ES-zen sie an. Fragt der Browser, ob Änderungen gespeichert werden dürfen, erlaube es.</p>
        </>
      ) : (
        <>
          <p><b>„{f.name}“</b> ist verbunden.</p>
          <p role="status" className={f.status === 'error' ? 'err' : 'hint hint--left'}>{f.status === 'error' ? f.error : f.status === 'ask' ? 'Der Browser braucht noch dein Ja.' : f.say ? `${f.say} ✓` : f.out ? `Zuletzt gesichert ${when(f.out)}` : 'Alles auf dem neuesten Stand ✓'}</p>
          {f.status === 'ask' ? <button type="button" className="go" onClick={() => void F.allowFolder()}>Ordner freigeben</button> : <button type="button" className="btn btn--wide" onClick={() => void F.runFolder()}><Icon name="sync" size={18} /> Jetzt nachsehen</button>}
          <h3>Was gesichert wird</h3>
          <p className="hint hint--left">Workbooks und Spielregeln, je Tag eine Datei. Die Dateien sind nicht verschlüsselt.</p>
          <label className="check"><input type="checkbox" checked={f.all} onChange={(e) => void F.folderAll(e.target.checked)} /> Auch Essen, Trinken, Körperwerte, Befinden und Notizen sichern</label>
          <label className="check"><input type="checkbox" checked={f.fb} onChange={(e) => void F.folderPost(e.target.checked)} /> Mein Feedback zu ES-zen hier ablegen</label>
          <p className="hint hint--left">{!f.fb ? 'Meldungen bleiben dann auf dem Gerät, bis du sie selbst sendest.' : synced ? `Meldungen von allen deinen Geräten kommen unter „${OUT}“ › „${FEEDBACK}“ an, samt Bildschirmfotos.` : `Meldungen von diesem Rechner kommen unter „${OUT}“ › „${FEEDBACK}“ an. Für iPhone und iPad richte im Menü „Auf allen meinen Geräten“ ein.`}</p>
          <p className="hint hint--left">Einträge aus dem Bereich „Gewohnheiten“ kommen nie in diesen Ordner. Auf einem Bildschirmfoto im Feedback ist aber zu sehen, was darauf ist.</p>
          <p className="hint hint--left">Bevor eine Datei etwas ändert, legt ES-zen den Stand davor unter „{OUT}“ › „{BEFORE}“ ab.</p>
          <h3>Verbindung</h3>
          <button type="button" className="btn btn--wide" onClick={pick}><Icon name="inbox" size={18} /> Anderen Ordner wählen …</button>
          <button type="button" className="btn btn--wide" onClick={() => void F.dropFolder()}><Icon name="close" size={18} /> Verbindung trennen – die Dateien bleiben</button>
        </>
      )}
      {err && <p className="err" role="alert">{err}</p>}
    </Sheet>
  );
}
