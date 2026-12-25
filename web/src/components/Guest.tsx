/**
 * A482 (F-285): Oberfläche des Gast-Modus – Anmeldung (`?gast`), Gast-Leiste unter der Kopfleiste, Rückfrage vor Dateien,
 * Seite nach dem Abmelden und die Adresse als QR-Code am eigenen Rechner. Aufbau wie in ES-zen (`ui/Guest.tsx`).
 */
import { useEffect, useRef, useState } from 'react';
import '../App.css';
import { GistError, gistAvailable } from '../workspace/gist';
import { guestTokenUrl } from '../workspace/gist';
import * as G from '../workspace/guest';
import { GUEST_PARAM, guestBroken, guestUrl } from '../workspace/guestMode';
import { setUiLang, uiLang } from '../workspace/lang';
import { qrSvg } from '../workspace/qr';
import { GUEST_TEXT as T } from '../workspace/terms';
import { useGistState } from '../workspace/useGistSync';
import { Icon } from './Icon';
import { ModeWheel } from './ModeWheel';

const Card = (props: { title: string; children: React.ReactNode }) => {
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!document.querySelector('.guest input')) head.current?.focus();
  }, []);
  return (
    <main className="mgate guest" aria-labelledby="guest-title">
      <div className="mgate__card">
        <img className="mgate__logo" src={`${import.meta.env.BASE_URL}app-icon.svg`} alt="" width={64} height={64} />
        <h1 id="guest-title" ref={head} tabIndex={-1}>
          {props.title}
        </h1>
        {props.children}
      </div>
    </main>
  );
};

const OPTIONS = G.MINUTES.map((m) => ({ id: String(m), name: T.minutes(m) }));

export function GuestPage({ onDone }: { onDone: () => void }) {
  const [token, setToken] = useState('');
  const [min, setMin] = useState('15');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [tokenLink] = useState(() => guestTokenUrl('E-Sources', new Date()));
  const stop = guestBroken() ? T.broken : !gistAvailable ? T.embedded : '';
  if (stop)
    return (
      <Card title={T.title}>
        <p role="alert">{stop}</p>
      </Card>
    );
  const go = async () => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    try {
      await G.enterGuest(token, Number(min) as G.Minutes);
      setToken('');
      onDone();
    } catch (e) {
      setMsg(e instanceof GistError ? e.message : T.failed);
      setBusy(false);
    }
  };
  return (
    <Card title={T.title}>
      <p className="mgate__lead">{T.lead}</p>
      <p>{T.intro}</p>
      <form
        className="guest__form"
        onSubmit={(e) => {
          e.preventDefault();
          void go();
        }}
      >
        <label htmlFor="guest-key">{T.field}</label>
        <input id="guest-key" name="e-sources-gast" type="password" autoFocus value={token} autoComplete="off" autoCapitalize="off" spellCheck={false} data-lpignore="true" data-1p-ignore="true" placeholder="ghp_…" aria-describedby="guest-tip guest-msg" onChange={(e) => setToken(e.target.value)} />
        <p id="guest-tip" className="guest__hint">
          {T.private}
        </p>
        <p className="guest__hint">
          {T.tip}{' '}
          <a href={tokenLink} target="_blank" rel="noopener noreferrer">
            {T.tipLink}
          </a>
        </p>
        <span className="guest__cap" aria-hidden="true">
          {T.wheel}
        </span>
        <ModeWheel label={T.wheel} options={OPTIONS} value={min} onChange={setMin} wrap={false} />
        <button type="submit" className="mgate__pass" aria-disabled={busy}>
          {busy ? T.going : T.go}
        </button>
        <p id="guest-msg" className="mgate__note" role="alert">
          {msg}
        </p>
      </form>
      <button type="button" className="guest__lang" lang={uiLang() === 'de' ? 'en' : 'de'} onClick={() => setUiLang(uiLang() === 'de' ? 'en' : 'de')}>
        {T.other}
      </button>
    </Card>
  );
}

export function LeftPage() {
  return (
    <Card title={T.leftTitle}>
      <p className="mgate__lead">
        <Icon name="check" size={16} /> {T.left}
      </p>
      <ul className="guest__list">
        {T.leftList.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <p>
        <a href={G.TOKENS_URL} target="_blank" rel="noopener noreferrer">
          {T.leftToken}
        </a>
      </p>
      <a className="mgate__pass guest__again" href={`?${GUEST_PARAM}`}>
        {T.leftAgain}
      </a>
    </Card>
  );
}

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Unter der Kopfleiste: wer, was, Abmelden. Hinweis und Rückfrage erscheinen an derselben Stelle. */
export function GuestBar() {
  const g = G.useGuest();
  const sync = useGistState();
  const [, tick] = useState(0);
  const [ask, setAsk] = useState(false);
  const left = G.leftMs();
  const warn = !!g && !g.leaving && left <= G.WARN_MS;
  useEffect(() => {
    const i = window.setInterval(() => tick((x) => x + 1), warn ? 1000 : 2000);
    return () => window.clearInterval(i);
  }, [warn]);
  if (!g) return null;
  const out = async (force = false) => setAsk((await G.leaveGuest({ force })) === 'unsent');
  const state = g.leaving || sync.status === 'busy' ? T.sending : G.unsent() ? `${T.open}${sync.status === 'error' && sync.error ? `: ${sync.error}` : ''}` : T.sent;
  return (
    <section className={`guestbar${warn || ask ? ' guestbar--ask' : ''}`} aria-label={T.region}>
      <Icon name="catLock" size={14} />
      {ask && !g.leaving ? (
        <>
          <p role="alert">{T.unsent}</p>
          <button type="button" autoFocus onClick={() => void out()}>
            {T.again}
          </button>
          <button type="button" onClick={() => void out(true)}>
            {T.force}
          </button>
        </>
      ) : warn ? (
        <>
          <p>
            <span className="sr-only" role="alert">
              {T.warn(T.oneMinute)}
            </span>
            <span aria-hidden="true">{T.warn(clock(left))}</span>
          </p>
          <button type="button" autoFocus onClick={() => G.touch(Date.now() + 2000)}>
            {T.stay}
          </button>
        </>
      ) : (
        <>
          <p>
            <b>{T.bar(g.login)}</b> · {T.nothing}
          </p>
          <span className="guestbar__state" role="status">
            {state}
          </span>
        </>
      )}
      {!(ask && !g.leaving) && (
        <button type="button" className="guestbar__out" title={T.outHint} aria-disabled={g.leaving} onClick={() => void out()}>
          {g.leaving ? T.sending : T.out}
        </button>
      )}
    </section>
  );
}

/** Rückfrage je Datei, nur als Gast */
export function GuestFiles() {
  const [asked, setAsked] = useState<{ name: string; done: (ok: boolean) => void } | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    G.setAskFile((name) => new Promise((done) => setAsked((old) => (old?.done(false), { name, done }))));
    return () => G.setAskFile(null);
  }, []);
  useEffect(() => {
    if (!asked) return;
    const back = document.activeElement as HTMLElement | null;
    if (!dlg.current?.open) dlg.current?.showModal();
    return () => void (back?.isConnected && back.focus?.());
  }, [asked]);
  if (!asked) return null;
  const end = (ok: boolean) => {
    asked.done(ok);
    setAsked(null);
  };
  return (
    <dialog
      ref={dlg}
      className="help sync guest__file"
      aria-labelledby="guest-file"
      onCancel={(e) => {
        e.preventDefault();
        end(false);
      }}
    >
      <header className="help__head">
        <button type="button" className="help__x" onClick={() => end(false)} title={T.fileNo} aria-label={T.fileNo}>
          <Icon name="close" size={14} />
        </button>
        <h2 id="guest-file">{T.fileTitle}</h2>
      </header>
      <div className="help__body sync__body">
        <p>{T.fileText(asked.name)}</p>
        <div className="sync__btns">
          <button type="button" className="sync__main" autoFocus onClick={() => end(false)}>
            {T.fileNo}
          </button>
          <button type="button" onClick={() => end(true)}>
            {T.fileYes}
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** Am eigenen Rechner im Fenster „Abgleich zwischen Geräten“: Adresse der Gast-Anmeldung, nie mit Schlüssel */
export function GuestQr() {
  const url = guestUrl(window.location.href);
  const [said, setSaid] = useState('');
  const say = (t: string) => {
    setSaid(t);
    window.setTimeout(() => setSaid(''), 2000);
  };
  return (
    <div className="guestqr">
      <div className="guestqr__code" role="img" aria-label={T.qrLabel(url)} dangerouslySetInnerHTML={{ __html: qrSvg(url, 108, url) }} />
      <div>
        <p className="sync__note">
          <strong>{T.qrHead}</strong>
        </p>
        <p className="sync__note">{T.qrText}</p>
        <p className="guestqr__url">{url}</p>
        <div className="sync__btns">
          <button type="button" onClick={() => void navigator.clipboard.writeText(url).then(() => say(T.copied), () => say(T.copyFail))}>
            <Icon name="copy" size={14} /> {T.copy}
          </button>
          <span role="status">{said}</span>
        </div>
        <p className="sync__note">
          <a href={G.TOKENS_URL} target="_blank" rel="noopener noreferrer">
            {T.tokens}
          </a>
        </p>
      </div>
    </div>
  );
}
