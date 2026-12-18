/**
 * A382 (Doc A381 KT2, KT3, Enrico 18.12. 15:24 „Aber das muss noch einfacher gehen“): Fenster „Geteilte Kachel“ – eine Kachel
 * von jemand anderem holen, auf drei Wegen an einer Stelle: Link einfügen, QR-Code mit der Kamera scannen, Bild vom QR-Code wählen.
 * Erreichbar unter „Neue Kachel“ in Essen und Trinken und im Menü. Alles bleibt auf dem Gerät (KT6); übernommen wird nur in der
 * Vorschau „Geteilte Kachel“ nach Antippen.
 */
import { type ChangeEvent, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import { isGuest } from '../model/keep';
import { codeFromText, decodeShare, offerShare, QR_BROKEN, QR_FOREIGN, qrShare } from '../model/share';
import { FRIENDS_TITLE, useWaiting, waitText } from './Friends';
import { LiveScan } from './LiveScan';
import { canLive } from './scan';
import { Sheet } from './Sheet';

export const GET_TITLE = 'Geteilte Kachel einfügen oder scannen';
export const GET_SUB = 'Von jemand anderem – per Link oder QR-Code, erst die Vorschau';
export const NOT_LINK = 'Das ist kein Link einer geteilten Kachel. Es wurde nichts geändert.';
export const BAR_NOT_QR = 'Das war ein Strichcode, kein QR-Code einer Kachel. Für Produkte nimm „Strichcode“.';

export function GetShare(props: { onClose: () => void; onBack?: () => void; /** A383 (D1) */ pid?: string; onFriends?: () => void }) {
  const waits = useWaiting(props.pid ?? '');
  const [paste, setPaste] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const cam = canLive();
  const say = (s: string) => { setMsg(s); window.setTimeout(() => setMsg((m) => (m === s ? '' : m)), 2000); };
  const open = async (code: string | null, bad: string): Promise<boolean> => {
    const sh = code ? await decodeShare(code) : null;
    if (!sh) { say(bad); return false; }
    props.onClose(); offerShare(sh); return true;
  };
  const takeLink = (text: string) => open(codeFromText(text), NOT_LINK);
  const fromClip = async () => {
    try { const t = await navigator.clipboard.readText(); if (t.trim()) { if (await takeLink(t)) return; } } catch { /* nicht erlaubt: Feld zum Einfügen */ }
    setPaste('');
  };
  const chosen = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file || busy) return;
    setBusy(true); setMsg('Wird gelesen …');
    try {
      const { readQrFile } = await import('./scan');
      const text = await readQrFile(file);
      if (!text) { say('Im Bild war kein QR-Code zu lesen. Am besten ein Bildschirmfoto, auf dem der QR-Code ganz zu sehen ist.'); return; }
      const q = qrShare(text);
      if (q === 'fremd') { say(QR_FOREIGN); return; }
      await open(q, QR_BROKEN);
    } catch { say('Das Bild ließ sich nicht lesen.'); } finally { setBusy(false); }
  };

  return (
    <Sheet place="Geteilte Kachel holen" title="Geteilte Kachel" sub="Einfügen oder scannen" onClose={props.onClose} onBack={props.onBack}>
      <input ref={pick} type="file" accept="image/*" hidden onChange={(e) => void chosen(e)} />
      <p className="hint hint--left">So kommt eine Kachel von jemand anderem in deinen Kachelpool. Du siehst immer erst eine Vorschau – übernommen wird nur, wenn du dort „Übernehmen“ antippst. Nichts geht dabei ins Internet.</p>
      {live ? (
        <LiveScan onShare={(c) => { setLive(false); setMsg('Geteilte Kachel erkannt …'); void open(c, QR_BROKEN); }} onCode={() => { setLive(false); say(BAR_NOT_QR); }} onEnd={(m) => { setLive(false); if (m) say(m); }} />
      ) : (<>
        <button type="button" className="shoot" autoFocus onClick={() => void fromClip()}><Icon name="import" size={26} /><span><b>Link einfügen</b><small>Den Link aus der Nachricht vorher kopieren (lange drücken › „Kopieren“). Fragt das iPhone, tippe „Einsetzen“.</small></span></button>
        {paste !== null && <div className="field" role="group" aria-label="Link einfügen"><label htmlFor="get-link">Link hier einfügen</label><input id="get-link" autoFocus value={paste} placeholder="https://…#kachel=…" onChange={(e) => setPaste(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void takeLink(paste); }} /><button type="button" className="btn" disabled={!paste.trim()} onClick={() => void takeLink(paste)}><Icon name="check" size={16} /> Vorschau zeigen</button></div>}
        {cam && <button type="button" className="shoot" onClick={() => { setMsg(''); setLive(true); }}><Icon name="barcode" size={26} /><span><b>QR-Code scannen</b><small>{isGuest() ? 'Die Kamera auf den QR-Code am anderen Gerät halten. Als Gast: Fragt der Browser, wähle „Nur dieses Mal“.' : 'Die Kamera auf den QR-Code am anderen Gerät halten – ES-zen liest von selbst. Das Bild bleibt auf dem Gerät.'}</small></span></button>}
        <button type="button" className="btn btn--wide" aria-busy={busy} onClick={() => !busy && pick.current?.click()}><Icon name="image" size={18} /> <span>Bild vom QR-Code wählen<small className="soft">zum Beispiel ein Bildschirmfoto, das man dir geschickt hat</small></span></button>
      </>)}
      <p className="took" role="status">{msg}</p>
      <p className="hint hint--left soft">Mehrere Kacheln kommen als Datei: Menü › „Datei laden“.</p>
      {/* A383 (D1, CD6): von Freunden – „1 Kachel von …“ */}
      {props.onFriends && !isGuest() && <button type="button" className="btn btn--wide" data-fb="Freunde" onClick={props.onFriends}><Icon name="catPeople" size={18} /> <span>{waits.length ? waitText(waits) : FRIENDS_TITLE}<small className="soft">{waits.length ? 'Ansehen – erst die Vorschau' : 'Kacheln direkt von verbundenen Freunden, ohne Link'}</small></span></button>}
    </Sheet>
  );
}
