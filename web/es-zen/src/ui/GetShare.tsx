/**
 * A382 (Doc A381 KT2, KT3, Enrico 18.12. 15:24 „Aber das muss noch einfacher gehen“): Fenster „Geteilte Kachel“ – eine Kachel
 * von jemand anderem holen, auf drei Wegen an einer Stelle: Link einfügen, QR-Code mit der Kamera scannen, Bild vom QR-Code wählen.
 * Erreichbar unter „Neue Kachel“ in Essen und Trinken und im Menü. Alles bleibt auf dem Gerät (KT6); übernommen wird nur in der
 * Vorschau „Geteilte Kachel“ nach Antippen.
 */
import { type ChangeEvent, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import { isGuest } from '../model/keep';
import { type Invite, inviteOf, linked, shortOf } from '../model/friends';
import { findShort, offline } from '../model/mailbox';
import { codeFromText, decodeShare, offerShare, QR_BROKEN, QR_FOREIGN, qrShare } from '../model/share';
import { current } from '../model/store';
import { FRIENDS_TITLE, useWaiting, waitText } from './Friends';
import { LiveScan } from './LiveScan';
import { canLive } from './scan';
import { Sheet } from './Sheet';

export const GET_TITLE = 'Geteilte Kachel einfügen oder scannen';
export const GET_SUB = 'Von jemand anderem – per Link oder QR-Code, erst die Vorschau';
export const NOT_LINK = 'Das ist kein Link einer geteilten Kachel. Es wurde nichts geändert.';
export const SHORT_BAD = 'Ein kurzer Code hat sechs Zeichen, z. B. „K7P-4QX“. Bitte noch einmal prüfen.';
export const SHORT_NONE = 'Zu diesem Code liegt bei deinen Freunden nichts (mehr). Er gilt einen Tag – vielleicht ist er abgelaufen oder vertippt.';
export const BAR_NOT_QR = 'Das war ein Strichcode, kein QR-Code einer Kachel. Für Produkte nimm „Strichcode“.';

export function GetShare(props: { onClose: () => void; onBack?: () => void; /** A383 (D1) */ pid?: string; /** A384: mit Code aus Link oder QR-Code direkt zum Verbinden */ onFriends?: (start?: Invite) => void }) {
  const waits = useWaiting(props.pid ?? '');
  const [paste, setPaste] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(false);
  const [short, setShort] = useState<string | null>(null); // A384 (C1)
  const pick = useRef<HTMLInputElement>(null);
  const cam = canLive();
  const say = (s: string) => { setMsg(s); window.setTimeout(() => setMsg((m) => (m === s ? '' : m)), 2000); };
  const open = async (code: string | null, bad: string): Promise<boolean> => {
    const sh = code ? await decodeShare(code) : null;
    if (!sh) { say(bad); return false; }
    props.onClose(); offerShare(sh); return true;
  };
  // A384: Ein Freundes-Code gehört nach „Freunde“ – dorthin weiter, statt ihn abzulehnen
  const friend = (text: string): boolean => { const v = inviteOf(text); if (!v || !props.onFriends || isGuest()) return false; props.onFriends(v); return true; };
  const takeLink = async (text: string) => (friend(text) ? true : open(codeFromText(text), NOT_LINK));
  // A384 (Doc A382 C1): kurzer Code von verbundenen Freunden
  const canShort = !!props.pid && !isGuest() && !offline() && linked(current().profiles.find((p) => p.id === props.pid)?.friends).some((f) => f.gist);
  const redeem = async () => {
    const c = shortOf(short ?? '');
    if (!c) { say(SHORT_BAD); return; }
    setBusy(true); setMsg('Wird gesucht …');
    try { const hit = await findShort(props.pid!, c); if (!hit) { say(SHORT_NONE); return; } props.onClose(); offerShare({ ...hit.letter.share, from: hit.from }); }
    catch (e) { say(e instanceof Error ? e.message : SHORT_NONE); } finally { setBusy(false); }
  };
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
      if (friend(text)) return;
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
        <LiveScan qr onShare={(c) => { setLive(false); setMsg('Geteilte Kachel erkannt …'); void open(c, QR_BROKEN); }} onFriend={props.onFriends && !isGuest() ? (t) => { setLive(false); friend(t); } : undefined} onCode={() => { setLive(false); say(BAR_NOT_QR); }} onEnd={(m) => { setLive(false); if (m) say(m); }} />
      ) : (<>
        <button type="button" className="shoot" autoFocus onClick={() => void fromClip()}><Icon name="import" size={26} /><span><b>Link einfügen</b><small>Den Link aus der Nachricht vorher kopieren (lange drücken › „Kopieren“). Fragt das iPhone, tippe „Einsetzen“.</small></span></button>
        {paste !== null && <div className="field" role="group" aria-label="Link einfügen"><label htmlFor="get-link">Link hier einfügen</label><input id="get-link" autoFocus value={paste} placeholder="https://…#kachel=…" onChange={(e) => setPaste(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void takeLink(paste); }} /><button type="button" className="btn" disabled={!paste.trim()} onClick={() => void takeLink(paste)}><Icon name="check" size={16} /> Vorschau zeigen</button></div>}
        {cam && <button type="button" className="shoot" onClick={() => { setMsg(''); setLive(true); }}><Icon name="barcode" size={26} /><span><b>QR-Code scannen</b><small>{isGuest() ? 'Die Kamera auf den QR-Code am anderen Gerät halten. Als Gast: Fragt der Browser, wähle „Nur dieses Mal“.' : 'Die Kamera auf den QR-Code am anderen Gerät halten – ES-zen liest von selbst. Das Bild bleibt auf dem Gerät.'}</small></span></button>}
        <button type="button" className="btn btn--wide" aria-busy={busy} onClick={() => !busy && pick.current?.click()}><Icon name="image" size={18} /> <span>Bild vom QR-Code wählen<small className="soft">zum Beispiel ein Bildschirmfoto, das man dir geschickt hat</small></span></button>
      </>)}
      {canShort && !live && (short === null
        ? <button type="button" className="btn btn--wide getshare__short" onClick={() => setShort('')}><Icon name="rename" size={18} /> <span>Kurzen Code eingeben<small className="soft">z. B. „K7P-4QX“ – von jemandem, mit dem du verbunden bist</small></span></button>
        : <form className="field" onSubmit={(e) => { e.preventDefault(); void redeem(); }}><label htmlFor="get-short">Kurzer Code</label><input id="get-short" autoFocus value={short} maxLength={9} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="K7P-4QX" onChange={(e) => setShort(e.target.value)} /><small className="soft">Groß- oder Kleinschreibung ist egal. ES-zen sucht nur in den Briefkästen deiner Freunde.</small><button type="submit" className="go" aria-busy={busy} disabled={!short.trim()}>Einlösen</button></form>)}
      <p className="took" role="status">{msg}</p>
      <p className="hint hint--left soft">Mehrere Kacheln kommen als Datei: Menü › „Datei laden“.</p>
      {/* A383 (D1, CD6): von Freunden – „1 Kachel von …“ */}
      {props.onFriends && !isGuest() && <button type="button" className="btn btn--wide" data-fb="Freunde" onClick={() => props.onFriends!()}><Icon name="catPeople" size={18} /> <span>{waits.length ? waitText(waits) : FRIENDS_TITLE}<small className="soft">{waits.length ? 'Ansehen – erst die Vorschau' : 'Kacheln direkt von verbundenen Freunden, ohne Link'}</small></span></button>}
    </Sheet>
  );
}
