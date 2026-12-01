/**
 * V205 (F-232 „Dokumente wie im Report“): Formular „0 Deckblatt“ als Blatt wie Seite 1 des Reports –
 * Logo oben, Titel in Serifenschrift, weinrote Linie, Untertitel, großes Titelbild in der Mitte,
 * Angaben (Verfasser, Grundlage, Datum) unten links. Keine Kopf- und Fußzeile (wie im Report).
 * Jede Angabe liegt nur einmal: Titel = Projektname, Logo = Logo des Projekts, der Rest in `ProjectCharter`.
 */
import { useEffect, useRef, useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { Project, ProjectCharter } from '../workspace/types';
import * as Fk from '../workspace/formKit';
import * as Fm from '../workspace/fieldMedia';
import { noticeLater } from '../workspace/flash';
import { COVER_SHEET_TEXT as C, MEDIA_TEXT as T_MEDIA, PAPER_TEXT as S } from '../workspace/terms';
import { Field, PaperSizeWheel, paperZoom, usePaperSize } from './ProjectSheet';
import { PaperLogo, mediaDrop, storeMedia, useMediaUrl } from './FieldMedia';
import { Icon } from './Icon';

type Tell = (at: string, text: string, undo?: () => void) => void;

/** Titelbild: groß in der Mitte; Einfügen/Ändern, Entfernen mit Rückgängig am Ort, Ziehen und Einfügen auf die Fläche. */
function CoverPic({ p, value, onSave, tell, m }: { p: Project; value: string | undefined; onSave: (v: string | null) => void; tell: Tell; m: (at: string) => React.ReactNode }) {
  const { text, media } = Fm.splitMedia(value);
  const pic = media.find((x) => x.ref === 'img');
  const { url } = useMediaUrl(pic?.id ?? '');
  const input = useRef<HTMLInputElement>(null);
  const addBtn = useRef<HTMLButtonElement>(null);
  const put = async (files: File[]) => {
    const f = files.find((x) => Fm.mediaKindOf(x.type, x.name) === 'img');
    if (!f) return tell('pic', C.picOnlyImg);
    const { added, msgs } = await storeMedia([f], 1);
    if (!added.length) return tell('pic', msgs.join(' '));
    // Ein Titelbild: das neue ersetzt das alte, andere Medien und Text im Feld bleiben
    const before = value ?? null;
    onSave(Fm.joinMedia(text, [...media.filter((x) => x.id !== pic?.id), ...added]) || null);
    tell('pic', C.picSaved, () => onSave(before));
  };
  const remove = () => {
    if (!pic) return;
    const before = value ?? null;
    onSave(Fm.joinMedia(text, media.filter((x) => x.id !== pic.id)) || null);
    tell('pic', C.picGone, () => onSave(before));
    window.setTimeout(() => addBtn.current?.focus(), 0);
  };
  const shown = pic && url;
  return (
    <div className={`cover__pic${shown ? ' has-pic' : ''}`} role="group" aria-label={C.picArea} {...mediaDrop((f) => void put(f))}>
      {shown ? <img src={url} alt={C.picAlt(p.name)} /> : <span className="cover__picEmpty">{pic && url === null ? S.empty : C.picEmpty}</span>}
      <span className="cover__picTools">
        <button ref={addBtn} type="button" onClick={() => input.current?.click()} title={C.picHint}>
          <Icon name="image" size={12} /> {pic ? C.picChange : C.picAdd}
        </button>
        {pic && (
          <button type="button" onClick={remove} aria-label={C.picRemove} title={C.picRemove}>
            <Icon name="close" size={11} />
          </button>
        )}
        <input
          ref={input}
          type="file"
          hidden
          accept={Fm.LOGO_ACCEPT}
          onChange={(e) => {
            const f = [...(e.target.files ?? [])];
            e.target.value = '';
            void put(f);
          }}
        />
        {m('pic')}
      </span>
    </div>
  );
}

export function CoverSheet({ p, dispatch, say }: { p: Project; dispatch: (a: Action) => void; say: (t: string) => void }) {
  const c: ProjectCharter = p.charter ?? {};
  const [size, setSize] = usePaperSize(say);
  const [msg, setMsg] = useState<{ text: string; at: string; undo?: () => void } | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const tell: Tell = (at, text, undo) => {
    window.clearTimeout(timer.current);
    setMsg({ text, at, undo });
    say(text);
    timer.current = noticeLater(() => setMsg(null), undo ? 2 : 1);
  };
  const m = (at: string) =>
    msg?.at === at ? (
      <span className="paper__msg" role="status">
        {msg.text}
        {msg.undo && (
          <>
            {' '}
            <button type="button" className="fmedia__undo" onClick={() => (msg.undo!(), setMsg(null))}>
              {T_MEDIA.undo}
            </button>
          </>
        )}
      </span>
    ) : null;
  const label = (k: string) => Fk.shownField('charter', k)?.label ?? k;
  const charter = (key: keyof ProjectCharter) => (v: string | number | null) => {
    dispatch({ type: 'charterEdit', id: p.id, patch: { [key]: v } });
    tell(key, S.saved(label(key)));
  };
  const rename = (v: string | number | null) => {
    if (!v) return;
    dispatch({ type: 'projectEdit', id: p.id, patch: { name: String(v) } });
    tell('name', S.saved(C.titleLabel));
  };
  const info = (k: 'author' | 'basis' | 'submitted', kind: 'text' | 'date' = 'text') => (
    <tr>
      <th scope="row">{label(k)}:</th>
      <td>
        <Field label={label(k)} kind={kind} value={c[k] as string | undefined} onSave={charter(k)} say={say} />
        {m(k)}
      </td>
    </tr>
  );
  return (
    <div className="paper__wrap">
      <div className="paper__bar">
        <PaperSizeWheel size={size} setSize={setSize} />
        <span className="lc__muted paper__hint" title={C.barHint}>{C.barHint}</span>
      </div>
      <article className="paper paper--cover" style={paperZoom(size, p)} aria-label={C.title(p.name)}>
        <div className="cover__logoBox" role="group" aria-label={C.logoBox}>
          <PaperLogo p={p} dispatch={dispatch} say={say} />
        </div>
        <div className="cover__title">
          <Field label={C.titleLabel} value={p.name} onSave={rename} say={say} />
          {m('name')}
        </div>
        <div className="cover__sub">
          <Field label={label('coverSub')} value={c.coverSub} onSave={charter('coverSub')} placeholder={label('coverSub')} say={say} />
          {m('coverSub')}
        </div>
        <CoverPic p={p} value={c.coverPic} onSave={(v) => dispatch({ type: 'charterEdit', id: p.id, patch: { coverPic: v } })} tell={tell} m={m} />
        <table className="cover__kv" aria-label={C.infos}>
          <tbody>
            {info('author')}
            {info('basis')}
            {info('submitted', 'date')}
          </tbody>
        </table>
      </article>
    </div>
  );
}
