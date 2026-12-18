/** A374 (F-282, W7): PIN nur für Workbooks – Einstellen, Entsperren, Sperre auf der Seite, Sperren nach einer Minute im Hintergrund. */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as P from '../model/pin';
import { connOf } from '../model/sync';
import { makeSecret } from '../model/cipher';
import { update } from '../model/store';
import { Sheet } from './Sheet';

const ASK = 'zen:pin';
/** Gesperrt? Hört auf Entsperren und Sperren */
export function useShut(p: D.Profile): boolean { return useSyncExternalStore(P.subPin, () => P.shut(p)); }
/** Entsperren erfragen; `then` läuft nach der richtigen PIN */
export const askPin = (then?: () => void) => window.dispatchEvent(new CustomEvent(ASK, { detail: then }));
const save = (pid: string, pin: P.PinSet) => update((s) => D.editProfile(s, pid, (x) => ({ ...x, pin })));
const seconds = (ms: number) => `${Math.ceil(ms / 1000)} Sekunden`;

/** Sperrt nach einer Minute im Hintergrund und beim Wechsel des Profils */
export function useAutoLock(pid: string) {
  useEffect(() => () => P.shutAll(), [pid]);
  useEffect(() => {
    let away = 0;
    const f = () => { if (document.hidden) away = Date.now(); else if (away && Date.now() - away >= P.AWAY_MS) P.shutAll(); };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);
}

/** Feld für die PIN: nur Ziffern, Zahlentastatur auf dem Handy, Enter bestätigt */
function PinField(props: { label: string; value: string; onChange: (v: string) => void; onEnter?: () => void; first?: boolean; fresh?: boolean }) {
  return (
    <label className="field">{props.label}
      <input type="password" inputMode="numeric" pattern="[0-9]*" maxLength={P.PIN_MAX} value={props.value} autoFocus={props.first} data-first={props.first || undefined}
        autoComplete={props.fresh ? 'new-password' : 'current-password'} onChange={(e) => props.onChange(e.target.value.replace(/\D/g, '').slice(0, P.PIN_MAX))}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); props.onEnter?.(); } }} />
    </label>
  );
}

/** PIN prüfen mit Wartezeit nach falschen Versuchen. Meldung steht direkt unter dem Feld. */
function useCheck(p: D.Profile, onOk: () => void) {
  const [code, setCode] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const go = async () => {
    if (busy || !P.hasPin(p)) return;
    const left = P.waitLeft(p.id); if (left) { setMsg(`Bitte noch ${seconds(left)} warten.`); return; }
    setBusy(true); const ok = await P.checkPin(p.pin, code); setBusy(false); setCode('');
    if (ok) { P.passed(p.id); setMsg(''); onOk(); return; }
    const wait = P.failed(p.id); setMsg(wait ? `Die PIN passt nicht. Bitte ${seconds(wait)} warten.` : 'Die PIN passt nicht.');
  };
  return { code, setCode, msg, busy, go };
}

/** Steht auf der Seite „Workbooks“, solange gesperrt */
export function PinGate(props: { profile: D.Profile; onForgot: () => void }) {
  const c = useCheck(props.profile, () => P.openUp(props.profile.id));
  return (
    <section className="pad__body pin-gate" aria-label="Workbooks gesperrt" data-fb="Workbooks gesperrt">
      <h3 className="first"><Icon name="lock" size={18} /> Workbooks sind gesperrt</h3>
      <p className="hint hint--left">Gib deine PIN für Workbooks ein. Bis du die App schließt, sie eine Minute im Hintergrund liegt oder du „Sperren“ antippst, bleiben sie offen.</p>
      <PinField label="PIN" value={c.code} onChange={c.setCode} onEnter={() => void c.go()} first />
      {c.msg && <p className="hint hint--left pin-msg" role="alert">{c.msg}</p>}
      <button type="button" className="go" aria-disabled={c.busy || !P.pinOk(c.code) || undefined} onClick={() => void c.go()}><Icon name="lock" size={18} /> Entsperren</button>
      <button type="button" className="btn btn--wide" onClick={props.onForgot}>PIN vergessen?</button>
    </section>
  );
}

/** Hängt im Tag: öffnet das Entsperren, wenn Überblick oder Bericht die Workbooks dazunehmen wollen */
export function PinHost(props: { profile: D.Profile }) {
  const [then, setThen] = useState<null | { f?: () => void }>(null);
  useEffect(() => { const f = (e: Event) => setThen({ f: (e as CustomEvent<(() => void) | undefined>).detail }); window.addEventListener(ASK, f); return () => window.removeEventListener(ASK, f); }, []);
  const [manage, setManage] = useState(false);
  if (manage) return <PinSheet profile={props.profile} forgot onClose={() => setManage(false)} />;
  if (!then) return null;
  return <UnlockSheet profile={props.profile} onClose={() => setThen(null)} onOk={() => { P.openUp(props.profile.id); setThen(null); then.f?.(); }} onForgot={() => { setThen(null); setManage(true); }} />;
}

function UnlockSheet(props: { profile: D.Profile; onClose: () => void; onOk: () => void; onForgot: () => void }) {
  const c = useCheck(props.profile, props.onOk);
  return (
    <Sheet title="Workbooks entsperren" place="Workbooks entsperren" onClose={props.onClose}
      foot={<button type="button" className="go" aria-disabled={c.busy || !P.pinOk(c.code) || undefined} onClick={() => void c.go()}>Entsperren</button>}>
      <p className="hint hint--left">Deine Workbooks sind mit einer PIN geschützt.</p>
      <PinField label="PIN für Workbooks" value={c.code} onChange={c.setCode} onEnter={() => void c.go()} first />
      {c.msg && <p className="hint hint--left pin-msg" role="alert">{c.msg}</p>}
      <button type="button" className="btn btn--wide" onClick={props.onForgot}>PIN vergessen?</button>
    </Sheet>
  );
}

/** Menü › „PIN für Workbooks“: festlegen, ändern, abschalten, vergessen */
export function PinSheet(props: { profile: D.Profile; onClose: () => void; onBack?: () => void; forgot?: boolean }) {
  const p = props.profile; const on = P.hasPin(p);
  const [step, setStep] = useState<'start' | 'forgot'>(props.forgot ? 'forgot' : 'start');
  const [old, setOld] = useState(''); const [a, setA] = useState(''); const [b, setB] = useState('');
  const [msg, setMsg] = useState(''); const [done, setDone] = useState(''); const [busy, setBusy] = useState(false); const [pw, setPw] = useState('');
  const t = useRef(0); useEffect(() => () => window.clearTimeout(t.current), []);
  const flash = (x: string) => { setDone(x); setMsg(''); setOld(''); setA(''); setB(''); setPw(''); window.clearTimeout(t.current); t.current = window.setTimeout(() => setDone(''), 2000); };
  const conn = connOf(p.id);
  const oldOk = async (): Promise<boolean> => {
    if (!P.hasPin(p)) return true;
    const left = P.waitLeft(p.id); if (left) { setMsg(`Bitte noch ${seconds(left)} warten.`); return false; }
    if (await P.checkPin(p.pin, old)) { P.passed(p.id); return true; }
    const wait = P.failed(p.id); setMsg(wait ? `Die bisherige PIN passt nicht. Bitte ${seconds(wait)} warten.` : 'Die bisherige PIN passt nicht.'); return false;
  };
  const set = async () => {
    if (busy) return;
    if (!P.pinOk(a)) { setMsg(`Die PIN hat ${P.PIN_MIN} bis ${P.PIN_MAX} Ziffern.`); return; }
    if (a !== b) { setMsg('Die beiden Eingaben sind nicht gleich.'); return; }
    setBusy(true);
    if (await oldOk()) { save(p.id, await P.makePin(a)); P.openUp(p.id); flash(on ? 'Neue PIN gilt ✓' : 'PIN ist eingeschaltet ✓'); }
    setBusy(false);
  };
  const off = async () => { if (busy) return; setBusy(true); if (await oldOk()) { save(p.id, P.offPin()); flash('PIN ist abgeschaltet ✓'); } setBusy(false); };
  const byPassword = async () => {
    if (busy || !conn) return; setBusy(true);
    const ok = (await makeSecret(pw, conn.secret.salt, conn.secret.rounds)).key === conn.secret.key;
    setBusy(false);
    if (!ok) { setMsg('Das Kennwort des Abgleichs passt nicht.'); return; }
    save(p.id, P.offPin()); P.passed(p.id); setStep('start'); flash('PIN ist entfernt ✓ – lege gern eine neue fest.');
  };
  const reset = () => { save(p.id, P.offPin(Date.now(), true)); P.passed(p.id); setStep('start'); flash('PIN ist entfernt ✓'); };
  const resetAt = p.pin && 'off' in p.pin && p.pin.reset ? new Date(p.pin.changed).toLocaleDateString('de-DE') : '';
  return (
    <Sheet title="PIN für Workbooks" sub={p.name} place="PIN für Workbooks" onClose={props.onClose} onBack={step === 'forgot' ? () => { setMsg(''); setStep('start'); } : props.onBack}>
      {step === 'start' ? <>
        <p className="hint hint--left">Mit einer PIN bleiben deine Workbooks und Momente zu, bis du sie eingibst – auch im Überblick, im Bericht und auf der Seite „Tag“. Die PIN gilt auf allen deinen Geräten mit Abgleich. Sie schützt vor Blicken, nicht vor Technik: Die Workbooks selbst liegen weiter unverschlüsselt in diesem Browser. „Wenn es zu viel wird“ bleibt immer ohne PIN erreichbar.</p>
        {resetAt && <p className="hint hint--left">Die PIN wurde am {resetAt} über „PIN vergessen“ ohne Prüfung entfernt.</p>}
        {on && <PinField label="Bisherige PIN" value={old} onChange={setOld} first />}
        <PinField label={on ? 'Neue PIN (4 bis 8 Ziffern)' : 'PIN (4 bis 8 Ziffern)'} value={a} onChange={setA} first={!on} fresh />
        <PinField label="Noch einmal" value={b} onChange={setB} onEnter={() => void set()} fresh />
        {msg && <p className="hint hint--left pin-msg" role="alert">{msg}</p>}
        <button type="button" className="go" aria-disabled={busy || undefined} onClick={() => void set()}><Icon name="lock" size={18} /> {done || (on ? 'Neue PIN festlegen' : 'PIN einschalten')}</button>
        <p className="sr" role="status">{done}</p>
        {on && <>
          <button type="button" className="btn btn--wide" onClick={() => void off()}>PIN abschalten<small className="soft">mit der bisherigen PIN</small></button>
          <button type="button" className="btn btn--wide" onClick={() => { setMsg(''); setStep('forgot'); }}>PIN vergessen?</button>
        </>}
      </> : conn ? <>
        <p className="hint hint--left">Mit dem Kennwort deines Abgleichs kannst du die PIN entfernen und danach eine neue festlegen. Deine Workbooks bleiben, wie sie sind.</p>
        <label className="field">Kennwort des Abgleichs<input type="password" value={pw} autoFocus data-first autoComplete="current-password" autoCapitalize="off" spellCheck={false} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void byPassword(); } }} /></label>
        {msg && <p className="hint hint--left pin-msg" role="alert">{msg}</p>}
        <button type="button" className="go" aria-disabled={busy || !pw || undefined} onClick={() => void byPassword()}>PIN entfernen</button>
      </> : <>
        <p className="hint hint--left">Ohne Abgleich gibt es kein zweites Kennwort zum Prüfen. Du kannst die PIN hier entfernen; deine Workbooks bleiben, wie sie sind. Danach steht in diesem Fenster, dass die PIN ohne Prüfung entfernt wurde – so merkst du, falls es jemand anderes war.</p>
        <button type="button" className="go" data-first onClick={reset}>PIN ohne Prüfung entfernen</button>
      </>}
    </Sheet>
  );
}
