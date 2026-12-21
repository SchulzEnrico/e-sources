/**
 * A383 (Doc A382 D1, CD1–CD10): Fenster „Freunde“ – Freund werden (Code zeigen, Code der anderen Person scannen), Freunde verwalten,
 * angekommene Kacheln ansehen. Übernommen wird nie hier, sondern immer in der Vorschau „Geteilte Kachel“ mit „von …“ (CD6).
 * Meldungen stehen am Ort und verschwinden nach 2 Sekunden. Als Gast ist alles aus.
 */
import { type ChangeEvent, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Icon } from '../../../src/components/Icon';
import { qrSvg } from '../../../src/workspace/qr';
import type * as D from '../model/data';
import * as F from '../model/friends';
import { isGuest } from '../model/keep';
import * as M from '../model/mailbox';
import { offerShare } from '../model/share';
import { update } from '../model/store';
import { LiveScan } from './LiveScan';
import { canLive } from './scan';
import { Sheet } from './Sheet';

export const FRIENDS_TITLE = 'Freunde';
export const FRIENDS_SUB = 'Kacheln direkt schicken und bekommen';
export const FRIENDS_NOTE = 'So funktioniert es: Ihr scannt einmal gegenseitig einen Code. Danach kannst du eine Kachel direkt an diese Person schicken. Sie liegt verschlüsselt in deinem eigenen Briefkasten bei GitHub (ein geheimes Gist), bis sie abgeholt ist, höchstens 14 Tage. Lesen kann sie nur, wer mit dir verbunden ist. Es geht nur, was die Kachel beschreibt: Name, Nährwerte, Portion, Strichcode. Nie deine Einträge, dein Profil, Gewohnheiten oder Medikamente. Beim Abholen sieht GitHub die Netzadresse. Schicken braucht den Abgleich, bekommen nicht.';
export const NOT_FRIEND = 'Das ist kein Code zum Freund werden aus ES-zen.';
/** A384: eigener Briefkasten neu angelegt, obwohl es schon Freunde gab */
export const BOX_NEW = 'Dein Briefkasten ist neu. Deine Freunde kennen noch den alten: Zeig jeder Person einmal deinen Antwort-Code (unten bei ihr „Meinen Antwort-Code zeigen“), sonst kommt bei ihr nichts von dir an.';
/** A384 (C1) */
export const SHORT_NOTE = 'Sag diesen Code einer Person, mit der du verbunden bist. Sie gibt ihn unter „Geteilte Kachel einfügen oder scannen“ › „Kurzen Code eingeben“ ein. Er gilt einen Tag; einlösen können ihn nur Menschen, die mit dir verbunden sind.';
export const NO_SEND = 'Ohne Abgleich kannst du Kacheln bekommen, aber keine schicken. Einrichten: Menü › Synchronisieren.';
const fromOf = (pid: string, w: M.Waiting) => ({ name: w.name, pid, friend: w.friend, mid: w.mid });

/** CD6: „1 Kachel von Maike“ – für Knöpfe und Hinweise */
export function useWaiting(pid: string): M.Waiting[] {
  useSyncExternalStore(M.subBox, () => M.waiting(pid).length);
  return M.waiting(pid);
}
export const waitText = (w: M.Waiting[]): string => {
  if (!w.length) return '';
  const names = [...new Set(w.map((x) => x.name))];
  return `${w.length} ${w.length === 1 ? 'Kachel' : 'Kacheln'} von ${names.join(', ')}`;
};

type Step = { kind: 'idle' } | { kind: 'code'; url: string; answer?: boolean; who?: string } | { kind: 'scan' } | { kind: 'name'; v: F.Invite };

export function FriendsSheet(props: { profile: D.Profile; onClose: () => void; onBack?: () => void; /** A384: Code aus einem Link (Safari, „Link einfügen“ in Geteilte Kachel) */ start?: F.Invite }) {
  const pid = props.profile.id; const area = props.profile.friends;
  const [step, setStep] = useState<Step>(props.start ? { kind: 'name', v: props.start } : { kind: 'idle' });
  const [paste, setPaste] = useState<string | null>(null);
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const [name, setName] = useState(''); const [renaming, setRenaming] = useState<string | null>(null); const [sure, setSure] = useState<string | null>(null);
  const pick = useRef<HTMLInputElement>(null);
  const waits = useWaiting(pid);
  const send = M.canSend(pid);
  const say = (s: string) => { setMsg(s); window.setTimeout(() => setMsg((m) => (m === s ? '' : m)), 2000); };
  const put = (f: (a: F.FriendArea | undefined) => F.FriendArea | undefined) => update((s) => ({ ...s, profiles: s.profiles.map((p) => (p.id === pid ? { ...p, friends: f(p.friends) } : p)) }));
  useEffect(() => { put((a) => F.dropStale(a)); void M.lookNow(pid, true).catch(() => undefined); }, [pid]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isGuest()) return <Sheet place="Freunde" title={FRIENDS_TITLE} sub={FRIENDS_SUB} onClose={props.onClose} onBack={props.onBack}><p className="hint hint--left">Als Gast gibt es keine Freunde. Kacheln kannst du trotzdem per Link oder QR-Code bekommen: „Geteilte Kachel einfügen oder scannen“.</p></Sheet>;

  const box = async (): Promise<string | undefined> => { try { return send ? await M.ensureBox(pid) : undefined; } catch { return undefined; } };
  const showMine = async () => {
    setBusy(true);
    try { const g = await box(); const r = await F.startInvite(area, g); put(() => r.area); setStep({ kind: 'code', url: F.inviteUrl(r.invite) }); } finally { setBusy(false); }
  };
  const got = (text: string) => { const v = F.inviteOf(text); if (!v) { say(NOT_FRIEND); return; } setName(''); setPaste(null); setStep({ kind: 'name', v }); };
  // A384: Link einfügen – für den Code, den die Kamera-App in Safari geöffnet hat, oder einen geschickten Link
  const fromClip = async () => { try { const t = await navigator.clipboard.readText(); if (F.inviteOf(t)) { got(t); return; } } catch { /* nicht erlaubt: Feld */ } setPaste(''); };
  const chosen = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file || busy) return;
    setBusy(true);
    try { const { readQrFile } = await import('./scan'); const t = await readQrFile(file); if (t) got(t); else say('Im Bild war kein Code zu lesen. Am besten ein Bildschirmfoto, auf dem er ganz zu sehen ist.'); }
    catch { say('Das Bild ließ sich nicht lesen.'); } finally { setBusy(false); }
  };
  const join = async (v: F.Invite) => {
    setBusy(true);
    try {
      const r = await F.takeInvite(area, v, name, await box());
      if ('error' in r) { say(r.error); return; }
      put(() => r.area);
      if (r.answer) setStep({ kind: 'code', url: F.inviteUrl(r.answer), answer: true, who: r.friend.name });
      else { setStep({ kind: 'idle' }); say(`Verbunden mit ${r.friend.name} ✓`); }
    } finally { setBusy(false); }
  };
  const look = (w: M.Waiting) => { props.onClose(); offerShare({ ...w.letter.share, from: fromOf(pid, w) }); };
  const list = F.alive(area);

  return (
    <Sheet place="Freunde" title={FRIENDS_TITLE} sub={FRIENDS_SUB} onClose={props.onClose} onBack={props.onBack}>
      <input ref={pick} type="file" accept="image/*" hidden onChange={(e) => void chosen(e)} />
      {!area?.told ? (
        <div className="hint hint--left sharenote" role="note" data-fb="Freunde: Hinweis">
          <p><Icon name="lock" size={16} /> {FRIENDS_NOTE}</p>
          <button type="button" className="btn btn--wide" autoFocus onClick={() => put((a) => ({ ...(a ?? { list: [] }), told: Date.now() }))}><Icon name="check" size={18} /> Verstanden</button>
        </div>
      ) : (<>
        {waits.length > 0 && (
          <section className="friends__in" aria-label="Für dich angekommen" data-fb="Freunde: angekommen">
            <h3>Für dich angekommen</h3>
            {waits.map((w) => <button key={w.mid} type="button" className="btn btn--wide" onClick={() => look(w)}><Icon name="import" size={18} /> <span>Ansehen: {w.letter.share.tiles.map((t) => t.name).join(', ')}<small className="soft">von {w.name} – erst die Vorschau</small></span></button>)}
          </section>
        )}
        {step.kind === 'code' && (
          <div className="friends__code" data-fb="Freunde: Code">
            <p className="hint hint--left">{step.answer ? `Zeig jetzt diesen Code ${step.who}. Sie scannt ihn bei sich unter Freunde › „Code der anderen Person scannen“. Dann seid ihr verbunden.` : 'Die andere Person öffnet ES-zen › Menü › Freunde › „Code der anderen Person scannen“ und hält die Kamera hierauf. Danach zeigt sie dir ihren Code, den scannst du.'}</p>
            <div className="guestqr" role="img" aria-label={step.answer ? 'Mein Antwort-Code' : 'Mein Code zum Freund werden'} dangerouslySetInnerHTML={{ __html: qrSvg(step.url, 220, step.answer ? 'Antwort-Code' : 'Code zum Freund werden') }} />
            {!step.answer && <p className="hint hint--left soft">Nicht zusammen? Mach ein Bildschirmfoto und schick es nur dieser Person. Der Code gilt einen Tag.</p>}
            <button type="button" className="btn btn--wide" onClick={() => setStep(step.answer ? { kind: 'idle' } : { kind: 'scan' })}><Icon name={step.answer ? 'check' : 'barcode'} size={18} /> {step.answer ? 'Fertig' : 'Jetzt ihren Code scannen'}</button>
          </div>
        )}
        {step.kind === 'scan' && <LiveScan qr onFriend={(t) => got(t)} onCode={() => say('Das war ein Strichcode, kein Code zum Freund werden.')} onEnd={(m) => { setStep({ kind: 'idle' }); if (m) say(m); }} />}
        {step.kind === 'name' && (
          <form className="field" onSubmit={(e) => { e.preventDefault(); void join(step.v); }}>
            <label htmlFor="friend-name">{step.v.t === 'i' ? 'Code erkannt. Wie heißt die Person für dich?' : 'Antwort erkannt. Wie heißt die Person für dich?'}</label>
            <input id="friend-name" autoFocus value={name} maxLength={40} autoComplete="off" placeholder="z. B. Maike" onChange={(e) => setName(e.target.value)} />
            <small className="soft">Nur du siehst diesen Namen. Er wird nicht verschickt.</small>
            <button type="submit" className="go" aria-busy={busy} disabled={!name.trim()}>Verbinden</button>
            <button type="button" className="btn btn--wide btn--quiet" onClick={() => setStep({ kind: 'idle' })}><Icon name="close" size={18} /> Abbrechen</button>
          </form>
        )}
        {F.needsAnswer(area) && step.kind === 'idle' && (
          <div className="hint hint--left sharenote friends__new" role="note" data-fb="Freunde: Briefkasten neu">
            <p><Icon name="help" size={16} /> {BOX_NEW}</p>
            <button type="button" className="btn btn--wide" onClick={() => put((a) => (a ? { ...a, boxNew: undefined } : a))}><Icon name="check" size={18} /> Verstanden</button>
          </div>
        )}
        {step.kind === 'idle' && (<>
          <button type="button" className="shoot" aria-busy={busy} onClick={() => void showMine()}><Icon name="share" size={26} /><span><b>Meinen Code zeigen</b><small>Zuerst zeigt eine Person ihren Code, die andere scannt ihn – dann umgekehrt.</small></span></button>
          {canLive() && <button type="button" className="shoot" onClick={() => setStep({ kind: 'scan' })}><Icon name="barcode" size={26} /><span><b>Code der anderen Person scannen</b><small>Die Kamera auf den Code am anderen Gerät halten. Das Bild bleibt auf dem Gerät.</small></span></button>}
          <button type="button" className="btn btn--wide" aria-busy={busy} onClick={() => !busy && pick.current?.click()}><Icon name="image" size={18} /> <span>Bild vom Code wählen<small className="soft">ein Bildschirmfoto, das man dir geschickt hat</small></span></button>
          <button type="button" className="btn btn--wide friends__paste" onClick={() => void fromClip()}><Icon name="import" size={18} /> <span>Link einfügen<small className="soft">den Code als Link – z. B. kopiert aus Safari</small></span></button>
          {paste !== null && <div className="field" role="group" aria-label="Link einfügen"><label htmlFor="fr-link">Link hier einfügen</label><input id="fr-link" autoFocus value={paste} placeholder="https://…#freund=…" onChange={(e) => setPaste(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') got(paste); }} /><button type="button" className="btn" disabled={!paste.trim()} onClick={() => got(paste)}><Icon name="check" size={16} /> Weiter</button></div>}
          {!send && <p className="hint hint--left soft">{NO_SEND}</p>}
        </>)}
        <p className="took" role="status">{msg}</p>
        {list.length > 0 && step.kind === 'idle' && (
          <section aria-label="Meine Freunde" data-fb="Freunde: Liste">
            <h3>Meine Freunde</h3>
            <ul className="friends__list">
              {list.map((f) => (
                <li key={f.id}>
                  {renaming === f.id ? (
                    <form className="field" onSubmit={(e) => { e.preventDefault(); put((a) => F.renameFriend(a, f.id, name)); setRenaming(null); }}>
                      <label htmlFor={`fr-${f.id}`}>Neuer Name</label><input id={`fr-${f.id}`} autoFocus value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
                      <button type="submit" className="btn"><Icon name="check" size={16} /> Speichern</button>
                    </form>
                  ) : <p><b>{f.name || 'Ohne Namen'}</b> <small className="soft">{F.STATE_TEXT[F.stateOf(f)]}</small></p>}
                  <div className="row">
                    {f.wait && <button type="button" className="btn" onClick={() => setStep({ kind: 'code', url: F.inviteUrl({ t: 'i', i: f.id, k: f.key, ...(area?.box ? { g: area.box } : {}) }) })}><Icon name="share" size={16} /> Code zeigen</button>}
                    {!f.wait && !f.ended && <button type="button" className="btn" onClick={() => setStep({ kind: 'code', url: F.inviteUrl(F.answerOf(f, area?.box)), answer: true, who: f.name })}><Icon name="share" size={16} /> Meinen Antwort-Code zeigen</button>}
                    {!f.wait && <button type="button" className="btn" onClick={() => { setName(f.name); setRenaming(f.id); }}><Icon name="rename" size={16} /> Umbenennen</button>}
                    <button type="button" className="btn" aria-pressed={sure === f.id} onClick={() => { if (sure !== f.id) { setSure(f.id); window.setTimeout(() => setSure((x) => (x === f.id ? null : x)), 2000); return; } put((a) => F.removeFriend(a, f.id)); setSure(null); say('Entfernt. Die andere Seite sieht „nicht mehr verbunden“.'); }}><Icon name="trash" size={16} /> {sure === f.id ? 'Wirklich entfernen?' : 'Entfernen'}</button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="hint hint--left soft">{M.boxProblem()}</p>
      </>)}
    </Sheet>
  );
}

/** Im Fenster „Kachel teilen“: an verbundene Freunde schicken */
export function SendToFriends(props: { profile: D.Profile; share: import('../model/share').Share | null }) {
  const pid = props.profile.id; const friends = F.linked(props.profile.friends);
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState<string | null>(null);
  const [code, setCode] = useState(''); const [copied, setCopied] = useState(false);
  if (isGuest() || !friends.length || !props.share) return null;
  // A384 (Doc A382 C1): kurzer Code zum Diktieren – nur verbundene Freunde können ihn einlösen, gilt einen Tag
  const makeShort = async () => {
    setBusy('short');
    try { const { from: _f, ...sh } = props.share!; setCode(await M.sendShort(pid, sh)); setCopied(false); }
    catch (e) { say(e instanceof Error ? e.message : 'Das hat gerade nicht geklappt.'); } finally { setBusy(null); }
  };
  const copy = () => void navigator.clipboard.writeText(code).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 2000); }, () => say('Kopieren geht in diesem Browser nicht.'));
  const say = (s: string) => { setMsg(s); window.setTimeout(() => setMsg((m) => (m === s ? '' : m)), 2000); };
  const go = async (f: F.Friend) => {
    setBusy(f.id);
    try { const { from: _f, ...sh } = props.share!; await M.sendTo(pid, f.id, sh); say(`An ${f.name} geschickt ✓ Liegt bereit, bis es abgeholt ist (höchstens 14 Tage).`); }
    catch (e) { say(e instanceof Error ? e.message : 'Das Schicken hat gerade nicht geklappt.'); } finally { setBusy(null); }
  };
  return (
    <section aria-label="An Freunde schicken" data-fb="An Freunde schicken">
      <h3>An Freunde schicken</h3>
      {M.canSend(pid) ? friends.map((f) => <button key={f.id} type="button" className="btn btn--wide" aria-busy={busy === f.id} data-fb="An Freund schicken" onClick={() => void go(f)}><Icon name="arrowRight" size={18} /> An {f.name} schicken</button>) : <p className="hint hint--left soft">{NO_SEND}</p>}
      {M.canSend(pid) && (code ? (
        <div className="shortcode" data-fb="Kurzer Code">
          <p className="shortcode__code" aria-label={`Kurzer Code: ${[...code].join(' ')}`}>{code}</p>
          <p className="hint hint--left">{SHORT_NOTE}</p>
          <button type="button" className="btn btn--wide" onClick={copy}><Icon name="copy" size={18} /> {copied ? 'Kopiert ✓' : 'Code kopieren'}</button>
        </div>
      ) : <button type="button" className="btn btn--wide" aria-busy={busy === 'short'} data-fb="Kurzen Code erstellen" onClick={() => void makeShort()}><Icon name="rename" size={18} /> <span>Kurzen Code erstellen<small className="soft">zum Diktieren, z. B. am Telefon – für alle, mit denen du verbunden bist</small></span></button>)}
      <p className="took" role="status">{msg}</p>
    </section>
  );
}

// ---------------------------------------------------------------- A384 (D1): Freundes-Code mit der Kamera-App gescannt → Safari
/**
 * Die Kamera-App öffnet den Code als Link `…/es-zen/#freund=…` in Safari. Auf iPhone und iPad hat Safari einen eigenen Speicher,
 * getrennt von der App vom Home-Bildschirm (wie bei Kacheln, KT4): Gibt es hier ein Profil, geht es direkt in „Freunde“ weiter,
 * sonst Link kopieren und in der App unter Freunde › „Link einfügen“. Nichts geschieht von selbst, nichts geht ins Netz.
 */
export const FRIEND_LINK_TITLE = 'Code zum Freund werden';
export const FRIEND_TO_APP = 'In meine ES-zen-App übernehmen';
export function useFriendLink(): [F.Invite | null, () => void] {
  const [v, setV] = useState<F.Invite | null>(null);
  useEffect(() => {
    const read = () => { const x = location.hash.startsWith(`#${F.FRIEND_HASH}=`) ? F.inviteOf(location.hash) : null; if (x) setV(x); };
    read(); window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const clear = () => { setV(null); if (location.hash.startsWith(`#${F.FRIEND_HASH}=`)) history.replaceState(null, '', location.pathname + location.search); };
  return [v, clear];
}
export function FriendLinkSheet(props: { profile: D.Profile | null; invite: F.Invite; onClose: () => void }) {
  const [go, setGo] = useState(false); const [copied, setCopied] = useState('');
  const link = location.href;
  if (go && props.profile) return <FriendsSheet profile={props.profile} start={props.invite} onClose={props.onClose} />;
  const toApp = async () => { try { await navigator.clipboard.writeText(link); setCopied('ok'); } catch { setCopied('Kopieren ging nicht. Halte die Adresse oben gedrückt › „Kopieren“ – dann weiter mit Schritt 2.'); } };
  const guest = isGuest();
  return (
    <Sheet place="Code zum Freund werden" title={FRIEND_LINK_TITLE} sub={props.invite.t === 'i' ? 'Jemand möchte sich mit dir verbinden' : 'Antwort auf deinen Code'} onClose={props.onClose}>
      <p className="hint hint--left sharenote" role="note"><Icon name="lock" size={16} /> Du hast einen Code aus ES-zen geöffnet. Verbunden wird erst, wenn du der Person einen Namen gibst und „Verbinden“ antippst.</p>
      {guest ? <p className="hint hint--left">Als Gast gibt es keine Freunde. Öffne den Code an deinem eigenen Gerät.</p> : (<>
        {props.profile && <button type="button" className="shoot" autoFocus data-fb="Freund-Link: hier" onClick={() => setGo(true)}><Icon name="catPeople" size={26} /><span><b>Hier weiter in Freunde</b><small>Wenn du ES-zen in diesem Browser nutzt</small></span></button>}
        <button type="button" className="shoot" autoFocus={!props.profile} data-fb="Freund-Link: App" onClick={() => void toApp()}><Icon name="copy" size={26} /><span><b>{FRIEND_TO_APP}</b><small>Für deine ES-zen-App vom Home-Bildschirm – auf iPhone und iPad hat sie einen eigenen Speicher</small></span></button>
        <ol className="steps" aria-label="So geht es weiter">
          <li data-done={copied === 'ok' || undefined}><b>1</b> <span>Link kopieren{copied === 'ok' ? ' ✓' : ''}</span></li>
          <li><b>2</b> <span>ES-zen vom Home-Bildschirm öffnen › Menü › „Freunde“ › „Link einfügen“</span></li>
        </ol>
        {copied && copied !== 'ok' && <p className="took" role="status">{copied}</p>}
        <p className="hint hint--left soft">Tipp: Scannst du den Code gleich in ES-zen (Menü › Freunde › „Code der anderen Person scannen“), entfällt dieser Umweg.</p>
      </>)}
      <button type="button" className="btn btn--wide btn--quiet" onClick={props.onClose}><Icon name="close" size={18} /> Schließen</button>
    </Sheet>
  );
}
