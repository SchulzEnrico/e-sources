/**
 * A494 (F-289, Doc „A494 – Kontaktdaten mit einem Klick“): „Meine Angaben“ für Kontaktformulare in der Desktop-App.
 * Aufbewahrt sie allein die Hülle (desktop/e-sources/angaben.js), hier stehen sie nur, solange das Fenster offen ist.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { backdropClose } from '../workspace/backdrop';
import { DETAILS_TEXT as T } from '../workspace/terms';
import { onWindows } from '../workspace/desktop';
import * as WP from '../workspace/webPage';
import { Icon } from './Icon';

/** Anordnung wie auf einem Briefbogen: Person, Anschrift, Erreichbarkeit. `w` = Breite in Sechsteln der Zeile */
const FIELDS: { key: Exclude<WP.DetailKey, 'anrede'>; w: number; type?: string; auto: string }[] = [
  { key: 'vorname', w: 3, auto: 'given-name' },
  { key: 'nachname', w: 3, auto: 'family-name' },
  { key: 'geburtstag', w: 2, type: 'date', auto: 'bday' },
  { key: 'firma', w: 4, auto: 'organization' },
  { key: 'strasse', w: 4, auto: 'address-line1' },
  { key: 'hausnummer', w: 2, auto: 'off' },
  { key: 'plz', w: 2, auto: 'postal-code' },
  { key: 'ort', w: 4, auto: 'address-level2' },
  { key: 'land', w: 6, auto: 'country-name' },
  { key: 'telefon', w: 3, type: 'tel', auto: 'tel' },
  { key: 'email', w: 3, type: 'email', auto: 'email' },
];
/** A495: Ein einzelnes Wort im Profil ist der Vorname, sonst ist das letzte Wort der Nachname */
export const splitName = (words: string[]) => (words.length > 1 ? { vorname: words.slice(0, -1).join(' '), nachname: words.at(-1)! } : { vorname: words[0] ?? '', nachname: '' });
/** A497: neue Liefer- oder Rechnungsadresse. Person, Land und Erreichbarkeit kommen aus dem ersten Satz, Firma und Anschrift bleiben leer */
export const addressSet = (saetze: readonly WP.DetailSet[], titel: string): WP.DetailSet => {
  const { anrede, vorname, nachname, land, telefon, email, geburtstag } = saetze[0] ?? WP.EMPTY_DETAILS;
  const taken = new Set(saetze.map((s) => s.titel.toLowerCase()));
  let name = titel;
  for (let i = 2; taken.has(name.toLowerCase()); i++) name = `${titel} ${i}`;
  return { ...WP.EMPTY_DETAILS, anrede, vorname, nachname, land, telefon, email, geburtstag, titel: name };
};
const who = (s: WP.DetailSet) => [s.vorname, s.nachname].filter(Boolean).join(' ') || s.firma || s.email || s.telefon || s.ort || s.strasse;

export function MyDetailsDialog({ name, onClose }: { name: string; onClose: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [list, setList] = useState<WP.DetailList | null | 'error'>(null);
  const [edit, setEdit] = useState<WP.DetailSet | null>(null);
  const [msg, setMsg] = useState('');
  /** wartet auf ein zweites Ja zum Löschen; '*' = alle */
  const [sure, setSure] = useState('');
  /** A495: Nach einem Neubau wartet der Schlüsselbund auf das Mac-Kennwort. So lange zählt kein zweiter Klick, sonst gäbe es den Satz doppelt. */
  const busy = useRef(false);
  /** Neuer Satz: beim ersten Mal steht der Name aus dem Profil schon da */
  const fresh = (first: boolean): WP.DetailSet => {
    const words = first ? name.trim().split(/\s+/).filter(Boolean) : [];
    return { ...WP.EMPTY_DETAILS, titel: first ? T.firstTitle : '', ...splitName(words), land: first ? T.homeCountry : '' };
  };
  const focus = (sel: string) => window.setTimeout(() => dlg.current?.querySelector<HTMLElement>(sel)?.focus(), 60);
  const load = async () => {
    const l = (await WP.listDetails()) ?? 'error';
    setList(l);
    return l;
  };
  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    const back = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    void load().then((l) => {
      if (l === 'error' || l.saetze.length) return;
      setEdit(fresh(true));
      focus('#md-vorname');
    });
    return () => (back?.isConnected && back !== document.body ? back : document.querySelector<HTMLElement>('button.tb-gear'))?.focus?.();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const done = (work: () => Promise<boolean>, text: string, then?: () => void) => {
    if (busy.current) return;
    busy.current = true;
    const slow = window.setTimeout(() => setMsg(onWindows() ? T.waitingWin : T.waiting), 1200);
    void work().finally(() => { window.clearTimeout(slow); busy.current = false; }).then(async (ok) => {
      setMsg(ok ? text : T.failed);
      setSure('');
      await load();
      if (ok) then?.();
      // Der gedrückte Knopf ist weg: Fokus bleibt im Fenster
      window.setTimeout(() => dlg.current && !dlg.current.contains(document.activeElement) && dlg.current.querySelector<HTMLElement>('.help__x')?.focus(), 60);
    });
  };
  const open = (s: WP.DetailSet, at = s.id ? '#md-vorname' : '#md-titel') => {
    setMsg('');
    setSure('');
    setEdit(s);
    focus(at);
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    if (!who(edit).trim()) {
      setMsg(T.empty);
      focus('#md-vorname');
      return;
    }
    done(() => WP.saveDetails(edit), T.saved, () => setEdit(null));
  };
  const l = list && list !== 'error' ? list : null;
  const birthday = WP.keepsBirthday();
  const put = (key: WP.DetailKey | 'titel', v: string) => setEdit((s) => s && { ...s, [key]: v });
  return (
    <dialog
      ref={dlg}
      className="help pwdlg mydet"
      aria-labelledby="md-title"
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
        <h2 id="md-title">{T.title}</h2>
      </header>
      <div className="help__body pwdlg__body">
        <p>{T.intro}</p>
        {l && edit && !l.saetze.length && <p>{T.later}</p>}
        {!edit && <p className="pwdlg__msg" role="status">{msg}</p>}
        {list === 'error' && <p role="alert">{onWindows() ? T.lockedWin : T.locked}</p>}
        {l && !edit && l.saetze.length > 0 && (
          <ul className="pwdlg__list">
            {l.saetze.map((s) => (
              <li key={s.id}>
                <span className="pwdlg__who">
                  <b>{s.titel || who(s)}</b>
                  <span>{[s.titel && who(s), [s.strasse, s.hausnummer].filter(Boolean).join(' '), [s.plz, s.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ')}</span>
                </span>
                <span className="kbar">
                  <button type="button" onClick={() => open({ ...s })} aria-label={T.editLabel(s.titel || who(s))}>{T.edit}</button>
                  <button data-del="" type="button" onClick={() => (sure === s.id ? done(() => WP.deleteDetails(s.id), T.deleted) : setSure(s.id))} aria-label={T.deleteLabel(s.titel || who(s), sure === s.id)}>{sure === s.id ? T.sure : T.remove}</button>
                </span>
              </li>
            ))}
          </ul>
        )}
        {l && !edit && (
          <p className="pwdlg__all">
            <span className="kbar">
              {l.saetze.length > 0 && [T.delivery, T.billing].map((t) => (
                <button key={t} type="button" onClick={() => open(addressSet(l.saetze, t), '#md-strasse')} aria-label={T.addLabel(t)}>+ {t}</button>
              ))}
              <button type="button" onClick={() => open(fresh(!l.saetze.length))}>{l.saetze.length ? T.more : T.first}</button>
            </span>
          </p>
        )}
        {l && edit && (
          <form className="mydet__form" onSubmit={save}>
            <label className="mydet__f" style={{ gridColumn: 'span 3' }}>
              <span>{T.set}</span>
              <input id="md-titel" value={edit.titel} maxLength={40} autoComplete="off" placeholder={T.setHint} onChange={(e) => put('titel', e.target.value)} />
            </label>
            <label className="mydet__f" style={{ gridColumn: 'span 3' }}>
              <span>{T.fields.anrede}</span>
              <select value={edit.anrede} onChange={(e) => put('anrede', e.target.value)}>
                <option value="">{T.noTitle}</option>
                <option value="Herr">{T.mr}</option>
                <option value="Frau">{T.ms}</option>
              </select>
            </label>
            {FIELDS.filter((f) => birthday || f.key !== 'geburtstag').map((f) => (
              <label key={f.key} className="mydet__f" style={{ gridColumn: `span ${f.key === 'firma' && !birthday ? 6 : f.w}` }}>
                <span>{T.fields[f.key]}</span>
                <input id={`md-${f.key}`} type={f.type ?? 'text'} value={edit[f.key]} maxLength={200} autoComplete={f.auto} onChange={(e) => put(f.key, e.target.value)} />
              </label>
            ))}
            <p className="mydet__btns">
              <span className="kbar">
                <button type="submit">{T.save}</button>
                <button type="button" onClick={() => (l.saetze.length ? (setEdit(null), setMsg(''), focus('.pwdlg__list button')) : onClose())}>{T.cancel}</button>
              </span>
              <span role="status">{msg}</span>
            </p>
          </form>
        )}
        {l && !edit && l.nicht.length > 0 && (
          <>
            <h3>{T.offHead}</h3>
            <ul className="pwdlg__list">
              {l.nicht.map((o) => (
                <li key={o}>
                  <span className="pwdlg__who"><b>{o.replace(/^https?:\/\/(www\.)?/, '')}</b></span>
                  <button type="button" onClick={() => done(() => WP.offerDetails(o), T.offerDone)}>{T.offer}</button>
                </li>
              ))}
            </ul>
          </>
        )}
        {(list === 'error' || (l && !edit && l.saetze.length > 1)) && (
          <p className="pwdlg__all">
            <button data-del="" type="button" onClick={() => (sure === '*' ? done(() => WP.clearDetails(), T.allDeleted) : setSure('*'))}>{sure === '*' ? T.allSure : T.all}</button>
          </p>
        )}
      </div>
    </dialog>
  );
}
