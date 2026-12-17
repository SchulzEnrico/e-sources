/** Hinweis ganz oben, wenn eine neue Fassung veröffentlicht ist. Einträge sind schon gespeichert, neu laden verliert nichts. */
import { useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import { loadFresh, useFresh } from '../model/fresh';

export function FreshBar() {
  const fresh = useFresh();
  const [busy, setBusy] = useState(false);
  return (
    <div role="status">
      {fresh && <div className="syncbar syncbar--fresh" data-fb="Neue Fassung"><button type="button" className="btn" aria-disabled={busy} onClick={() => { if (!busy) { setBusy(true); void loadFresh(); } }}><Icon name="sync" size={18} /> {busy ? 'Lädt …' : 'Jetzt laden'}</button><span><b>Neue Fassung da.</b> Deine Einträge bleiben erhalten.</span></div>}
    </div>
  );
}
