/**
 * A491 (F-288, Option A): Oberfläche zum eigenen Passwortspeicher der Desktop-App. Hier stehen nur Seite, Benutzername und Datum;
 * Passwörter kennt allein die Hülle (desktop/e-sources/passwoerter.js).
 */
import { useEffect, useRef, useState } from 'react';
import { backdropClose } from '../workspace/backdrop';
import { uiLocale } from '../workspace/lang';
import { PASSWORD_TEXT as T } from '../workspace/terms';
import * as WP from '../workspace/webPage';
import { Icon } from './Icon';

/**
 * Leiste am Portal: bleibt, bis geantwortet ist (K5) – eine Frage, keine Meldung. Nimmt den Fokus nicht weg.
 * A493 (Enrico 24.12. 11:08 „Das übersieht man zu leicht“): feste Signalfarbe, große Schrift, leuchtet beim Erscheinen kurz auf.
 */
export function SaveBar({ page, ask, say }: { page: string; ask: WP.SaveAsk; say: (text: string) => void }) {
  const go = (was: WP.SaveAnswer) => void WP.answerSave(page, was).then((ok) => say(!ok ? T.failed : was === 'ja' ? T.saved(ask.seite) : was === 'nie' ? T.neverDone(ask.seite) : ''));
  if (ask.art === 'gesperrt')
    return (
      <div className="pwbar" role="region" aria-label={T.bar}>
        <span className="pwbar__sign"><Icon name="key" size={20} /></span>
        <p role="alert">{T.lockedBar(ask.seite)}</p>
        <span className="pwbar__btns kbar">
          <button type="button" onClick={() => go('nein')}>{T.gotIt}</button>
        </span>
      </div>
    );
  return (
    <div className="pwbar" role="region" aria-label={T.bar}>
      <span className="pwbar__sign"><Icon name="key" size={20} /></span>
      <p role="status">
        <b>{ask.art === 'anders' ? T.askNew(ask.seite) : T.ask(ask.seite)}</b> {ask.name && <span>{ask.name}</span>}
      </p>
      <span className="pwbar__btns kbar">
        <button type="button" className="is-main" onClick={() => go('ja')}>{ask.art === 'anders' ? T.update : T.save}</button>
        <button type="button" onClick={() => go('nein')}>{T.later}</button>
        {ask.art === 'neu' && <button type="button" onClick={() => go('nie')}>{T.never}</button>}
      </span>
    </div>
  );
}

/**
 * A502 (F-288): Sicherungsdatei mit eigenem Kennwort. Das Kennwort steht nur in den Feldern hier, geht einmal an die Hülle und wird danach geleert.
 * Meldungen stehen gleich unter den Knöpfen.
 */
function PasswordFile({ onLoaded }: { onLoaded: () => void }) {
  const F = T.file;
  const [mode, setMode] = useState<'' | 'save' | 'load'>('');
  const [word, setWord] = useState('');
  const [again, setAgain] = useState('');
  const [show, setShow] = useState(false);
  const [details, setDetails] = useState(true);
  const [file, setFile] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [bad, setBad] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLElement>(null);
  const from = useRef(0); // welcher der zwei Knöpfe das Formular geöffnet hat: Beim Schließen entsteht er neu
  useEffect(() => { if (mode) first.current?.focus(); }, [mode]);
  const say = (text: string, wrong = false) => { setMsg(text); setBad(wrong); };
  const close = () => { setMode(''); setWord(''); setAgain(''); setShow(false); setFile(''); window.setTimeout(() => box.current?.querySelectorAll<HTMLElement>('.pwdlg__all button')[from.current]?.focus(), 0); };
  const fail = (r: WP.FileResult) => say(F.errors[r.fehler ?? 'nichts'], true);
  const pick = async () => {
    say('');
    const r = await WP.pickPasswordFile();
    if (r.fehler || !r.name) return fail(r);
    setFile(r.name); setMode('load');
  };
  const go = async () => {
    if (busy) return;
    if (mode === 'save' && [...word].length < WP.FILE_WORD_MIN) return void (say(F.errors.kurz, true), first.current?.focus());
    if (mode === 'save' && word !== again) return say(F.differs, true);
    setBusy(true); say(F.busy);
    const r = mode === 'save' ? await WP.savePasswordFile(word, details) : await WP.loadPasswordFile(word);
    setBusy(false);
    if (r.fehler) { fail(r); if (r.fehler === 'kennwort') first.current?.select(); return; }
    say(mode === 'save' ? F.saved(r.name ?? '', r.zahl ?? 0, r.saetze ?? 0) : F.loaded(r.neu ?? 0, r.ersetzt ?? 0, r.gleich ?? 0, r.saetze ?? 0));
    if (mode === 'load') onLoaded();
    close();
  };
  const kind = show ? 'text' : 'password';
  return (
    <section ref={box} className="pwfile" aria-labelledby="pw-file">
      <h3 id="pw-file">{F.head}</h3>
      <p>{F.about}</p>
      {!mode && (
        <p className="pwdlg__all">
          <span className="kbar">
            <button type="button" onClick={() => { from.current = 0; say(''); setMode('save'); }}>{F.save}</button>
            <button type="button" onClick={() => { from.current = 1; void pick(); }}>{F.load}</button>
          </span>
        </p>
      )}
      {mode && (
        <form className="mydet__form" onSubmit={(e) => { e.preventDefault(); void go(); }}>
          <p className="pwfile__wide" id="pw-file-hint">{mode === 'save' ? F.hint(WP.FILE_WORD_MIN) : F.picked(file)}</p>
          <label className="mydet__f" style={{ gridColumn: 'span 3' }}>
            <span>{F.word}</span>
            <input ref={first} type={kind} value={word} maxLength={1000} autoComplete="off" spellCheck={false} aria-describedby="pw-file-hint" onChange={(e) => setWord(e.target.value)} />
          </label>
          {mode === 'save' && (
            <label className="mydet__f" style={{ gridColumn: 'span 3' }}>
              <span>{F.again}</span>
              <input type={kind} value={again} maxLength={1000} autoComplete="off" spellCheck={false} onChange={(e) => setAgain(e.target.value)} />
            </label>
          )}
          <p className="pwfile__wide pwfile__opts">
            <label><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> {F.show}</label>
            {mode === 'save' && <label><input type="checkbox" checked={details} onChange={(e) => setDetails(e.target.checked)} /> {F.details}</label>}
          </p>
          <p className="mydet__btns">
            <span className="kbar">
              <button type="submit" className="is-main" aria-disabled={busy}>{mode === 'save' ? F.goSave : F.goLoad}</button>
              <button type="button" onClick={() => { say(''); close(); }}>{F.cancel}</button>
            </span>
          </p>
        </form>
      )}
      <p className="pwdlg__msg" role={bad ? 'alert' : 'status'}>{msg}</p>
    </section>
  );
}

export function PasswordsDialog({ onClose }: { onClose: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [list, setList] = useState<WP.PasswordList | null | 'error'>(null);
  const [msg, setMsg] = useState('');
  /** Zeile, die auf ein zweites Ja zum Löschen wartet; '*' = alle */
  const [sure, setSure] = useState('');
  const load = () => WP.listPasswords().then((l) => setList(l ?? 'error'));
  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    const back = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    void load();
    return () => (back?.isConnected && back !== document.body ? back : document.querySelector<HTMLElement>('button.tb-gear'))?.focus?.();
  }, []);
  const done = (work: Promise<boolean>, text: string) =>
    void work.then((ok) => {
      setMsg(ok ? text : T.failed);
      setSure('');
      void load();
      // Der gedrückte Knopf ist mit seiner Zeile weg: Fokus bleibt im Fenster
      window.setTimeout(() => dlg.current && !dlg.current.contains(document.activeElement) && dlg.current.querySelector<HTMLElement>('.help__x')?.focus(), 60);
    });
  const day = (ms: number) => new Date(ms).toLocaleDateString(uiLocale(), { dateStyle: 'medium' });
  const l = list && list !== 'error' ? list : null;
  return (
    <dialog
      ref={dlg}
      className="help pwdlg"
      aria-labelledby="pw-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      {...backdropClose(onClose)}
    >
      <header className="help__head">
        <button type="button" className="help__x" onClick={onClose} title={T.close} aria-label={T.close}>
          <Icon name="close" size={14} />
        </button>
        <h2 id="pw-title">{T.title}</h2>
      </header>
      <div className="help__body pwdlg__body">
        <p>{WP.hasPasswordFile() ? T.introFile : T.intro}</p>
        <p className="pwdlg__msg" role="status">{msg}</p>
        {list === 'error' && <p role="alert">{T.locked}</p>}
        {l && !l.eintraege.length && <p>{T.none}</p>}
        {l && l.eintraege.length > 0 && (
          <ul className="pwdlg__list">
            {l.eintraege.map((e) => (
              <li key={e.id}>
                <span className="pwdlg__who"><b>{e.seite}</b><span>{e.name || T.noName}</span></span>
                <span className="pwdlg__day">{day(e.zeit)}</span>
                <button type="button" onClick={() => void WP.copyPassword(e.id).then((ok) => setMsg(ok ? T.copied : T.copyFailed))} aria-label={T.copyLabel(e.seite, e.name)}>{T.copy}</button>
                <button data-del="" type="button" onClick={() => (sure === e.id ? done(WP.deletePassword(e.id), T.deleted(e.seite)) : setSure(e.id))} aria-label={T.deleteLabel(e.seite, e.name, sure === e.id)}>{sure === e.id ? T.sure : T.remove}</button>
              </li>
            ))}
          </ul>
        )}
        {l && l.nie.length > 0 && (
          <>
            <h3>{T.neverHead}</h3>
            <ul className="pwdlg__list">
              {l.nie.map((o) => (
                <li key={o}>
                  <span className="pwdlg__who"><b>{o.replace(/^https?:\/\/(www\.)?/, '')}</b></span>
                  <button type="button" onClick={() => done(WP.askAgain(o), T.askAgainDone)}>{T.askAgain}</button>
                </li>
              ))}
            </ul>
          </>
        )}
        {l && WP.hasPasswordFile() && <PasswordFile onLoaded={() => void load()} />}
        {(list === 'error' || (l && l.eintraege.length + l.nie.length > 0)) && (
          <p className="pwdlg__all">
            <button data-del="" type="button" onClick={() => (sure === '*' ? done(WP.clearPasswords(), T.allDeleted) : setSure('*'))}>{sure === '*' ? T.allSure : T.all}</button>
          </p>
        )}
      </div>
    </dialog>
  );
}
