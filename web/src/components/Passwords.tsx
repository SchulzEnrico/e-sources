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
        <p>{T.intro}</p>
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
                <button type="button" onClick={() => (sure === e.id ? done(WP.deletePassword(e.id), T.deleted(e.seite)) : setSure(e.id))} aria-label={T.deleteLabel(e.seite, e.name, sure === e.id)}>{sure === e.id ? T.sure : T.remove}</button>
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
        {(list === 'error' || (l && l.eintraege.length + l.nie.length > 0)) && (
          <p className="pwdlg__all">
            <button type="button" onClick={() => (sure === '*' ? done(WP.clearPasswords(), T.allDeleted) : setSure('*'))}>{sure === '*' ? T.allSure : T.all}</button>
          </p>
        )}
      </div>
    </dialog>
  );
}
