/**
 * V192 (F-148 D1-Reste, Doc „V188 – Word und Excel“, W2/W8/W13):
 * - `NoteDocChips`: Dokumente an einer Notiz als Chips – Klick öffnet, × löst den Verweis (Rückgängig am Ort),
 *   „+ Dokument …“ hängt ein abgelegtes Dokument an, Ziehen eines Dokuments auf die Notiz ebenso.
 * - `DocsList`: Liste aller Dokumente im Cockpit „Notizen“ (Filter „Dokumente“) – Enter öffnet, Ziehen hängt an.
 * Öffnen läuft über das Fenster-Ereignis `DOC_OPEN_EVENT` (App zeigt das Dokument-Fenster).
 */
import { uiLocale } from '../workspace/lang';
import { type DragEvent, type KeyboardEvent, useRef, useState } from 'react';
import type { Dispatch, MutableRefObject } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { DocFile } from '../workspace/docs';
import type { Note, Workspace } from '../workspace/types';
import * as Dc from '../workspace/docs';
import { DOC_LOOK_TEXT as DLT, DOC_TEXT, NOTE_DOCS_TEXT as TX, TASKS_TEXT } from '../workspace/terms';
import * as DB from '../workspace/docBulk';
import * as Pj from '../workspace/projects';
import { titleOf } from '../workspace/notes';
import { NoticeLine, useNotice } from './SheetViews';
import { SortWheel, useDocSort } from './SortWheel';
import * as LS from '../workspace/listSort';
import { Icon } from './Icon';
import { DocKindIcon, openDocColors, toneStyle, useDocTones } from './DocLook';
import * as DL from '../workspace/docLook';

export const openDoc = (id: string) => window.dispatchEvent(new CustomEvent(Dc.DOC_OPEN_EVENT, { detail: id }));
const kindName = (d: DocFile) => DOC_TEXT.kinds[d.kind] ?? d.kind;
const hasDoc = (e: DragEvent) => [...e.dataTransfer.types].includes(Dc.DOC_DRAG);
export const dragDoc = (e: DragEvent, d: DocFile) => {
  e.dataTransfer.setData(Dc.DOC_DRAG, d.id);
  e.dataTransfer.setData('text/plain', d.name);
  e.dataTransfer.effectAllowed = 'copyLink';
};

export function NoteDocChips({ ws, note, dispatch, by, dropRef }: { ws: Workspace; note: Note; dispatch: Dispatch<Action>; by?: string; dropRef?: MutableRefObject<((id: string) => void) | null> }) {
  const docs = Dc.docsOfNote(ws, note);
  const tones = useDocTones(ws);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState<{ text: string; undo?: () => void } | null>(null);
  const [over, setOver] = useState(false);
  const addBtn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const choices = adding ? Dc.docsToAttach(ws, note, q) : [];
  const setAttach = (attach: Note['attach']) => dispatch({ type: 'noteEdit', id: note.id, patch: { attach }, by });
  const attach = (d: DocFile) => {
    setAttach(Dc.attachDocRef(note, d));
    setMsg({ text: TX.attached(d.name) });
    setAdding(false);
    setQ('');
    window.setTimeout(() => addBtn.current?.focus(), 0);
  };
  // V278 (Prüfliste 20): die ganze Notiz nimmt ein gezogenes Dokument an – angehängt wird hier, mit Meldung am Ort
  if (dropRef)
    dropRef.current = (id: string) => {
      const d = Dc.docById(ws, id);
      if (d) attach(d);
    };
  const newDoc = (kind: Dc.DocNewRequest['kind']) => {
    setAdding(false);
    setQ('');
    window.dispatchEvent(new CustomEvent<Dc.DocNewRequest>(Dc.DOC_NEW_EVENT, { detail: { kind, attachTo: note.id } }));
  };
  const detach = (d: DocFile) => {
    const before = note.attach;
    setAttach(Dc.detachDocRef(note, d.id));
    setMsg({ text: TX.detached(d.name), undo: () => (setAttach(before), setMsg(null)) });
  };
  const listKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setAdding(false);
      addBtn.current?.focus();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const btns = [...(list.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
    if (!btns.length) return;
    e.preventDefault();
    const i = btns.indexOf(document.activeElement as HTMLButtonElement);
    btns[Math.max(0, Math.min(btns.length - 1, e.key === 'ArrowDown' ? i + 1 : i - 1))]?.focus();
  };
  return (
    <div
      className={`ndocs${over ? ' is-over' : ''}`}
      role="group"
      aria-label={TX.group}
      onDragOver={(e) => {
        if (!hasDoc(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'link';
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        if (!hasDoc(e)) return;
        e.preventDefault();
        setOver(false);
        const d = Dc.docById(ws, e.dataTransfer.getData(Dc.DOC_DRAG));
        if (d) attach(d);
      }}
    >
      {docs.map((d) => (
        <span key={d.id} className="ndocs__chip ndocs__chip--kind" style={toneStyle(tones(d.kind))} data-kind={d.kind}>
          {/* V313 (F-275): farbiger Chip – Fläche getönt, Rand kräftig, großes Symbol, Name fett; Ansage „Dokument, Word: Name“ */}
          <button type="button" className="ndocs__open" onClick={() => openDoc(d.id)} draggable onDragStart={(e) => dragDoc(e, d)} title={TX.open(d.name)} aria-label={`${DLT.chip(kindName(d), d.name)} – ${TX.open(d.name)}`}>
            <span className="dkind dkind--big" aria-hidden="true">
              <Icon name={DL.DOC_ICON[d.kind]} size={18} />
            </span>
            <span className="ndocs__name">{d.name}</span>
            <span className="ndocs__kind">{kindName(d)}</span>
          </button>
          {Dc.docBound(d, note.id) ? (
            <span className="ndocs__bound">{TX.bound}</span>
          ) : (
            <button type="button" className="ndocs__x" onClick={() => detach(d)} title={TX.detach(d.name)} aria-label={TX.detach(d.name)}>
              <Icon name="close" size={12} />
            </button>
          )}
        </span>
      ))}
      <button ref={addBtn} type="button" className="ndocs__add" onClick={() => setAdding((x) => !x)} aria-expanded={adding} title={TX.addHint}>
        {TX.add}
      </button>
      {/* V313 (F-275, Option 3): am Chip ein Sprung zur Einstellung – die Farben selbst stehen im Zahnrad › Darstellung */}
      {docs.length > 0 && (
        <button type="button" className="ndocs__colors" onClick={openDocColors} title={DLT.toSettingsHint}>
          {DLT.toSettings}
        </button>
      )}
      {over && <span className="ndocs__drop">{TX.drop}</span>}
      {adding && (
        <div className="ndocs__pick" onKeyDown={listKey}>
          <input
            autoFocus
            type="search"
            value={q}
            placeholder={TX.find}
            aria-label={TX.find}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && choices[0]) {
                e.preventDefault();
                attach(choices[0]);
              }
            }}
          />
          <ul ref={list} className="ndocs__list">
            {choices.length === 0 && <li className="ndocs__none">{TX.none}</li>}
            {choices.map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => attach(d)}>
                  <DocKindIcon ws={ws} kind={d.kind} size={14} /> {d.name} <span className="ndocs__kind">{kindName(d)}</span>
                </button>
              </li>
            ))}
            {/* V272 (F-267, allgemeine Regel): wo man etwas anhängt, kann man es auch gleich neu anlegen */}
            {/* V287 (F-272): „Text-Dokument aus dieser Notiz“ – die Recherche als Dokument ausarbeiten */}
            {(['word', 'note', 'excel', 'file'] as const).map((k) => (
              <li key={k} className="ndocs__new">
                <button type="button" onClick={() => newDoc(k)} title={TX.newHint[k]}>
                  <Icon name={k === 'excel' ? 'table' : k === 'file' ? 'download' : k === 'note' ? 'note' : 'catEditor'} size={13} /> {TX.newKind[k]}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {msg && (
        <span className="ndocs__msg" role="status">
          {msg.text}
          {msg.undo && (
            <button type="button" onClick={msg.undo}>
              {TX.undo}
            </button>
          )}
        </span>
      )}
    </div>
  );
}

/**
 * V302 (Vorschlag aus V301, Leitsatz „gleicher Aufbau“): die Dokumente-Liste bekommt dieselben Werkzeuge wie die
 * Notiz-Bibliothek – Filter „Projekt“ (mit „Ohne Projekt“), Projekt je Zeile (entfällt beim Filtern) und „Mehrere …“:
 * Projekt zuordnen/lösen, an eine Notiz hängen, Alle/Keine, Fertig. Meldung unter der Leiste mit Fokus auf
 * „Rückgängig“, danach ist die Auswahl wieder da; Esc in Leiste oder Liste beendet die Auswahl (Fokus auf „Mehrere …“).
 * Ohne `dispatch` gibt es keine Mehrfachauswahl.
 */
export function DocsList({ ws, query, onStage, dispatch, say }: { ws: Workspace; query: string; onStage?: (d: DocFile) => void; dispatch?: Dispatch<Action>; say?: (t: string) => void }) {
  const all = Dc.docsOf(ws);
  const [proj, setProj] = useState('');
  const list0 = Dc.docsList(ws, query, (k) => DOC_TEXT.kinds[k] ?? k);
  const projList = DB.projectsOfDocs(ws, all);
  const projNow = proj === '-' ? null : Pj.projectById(ws, proj);
  const projOn = proj === '-' || !!projNow;
  const noProj = all.filter((d) => !Pj.projectById(ws, d.project)).length;
  // V302: Rad „Sortieren“ (neueste / Name / Art) – gleiche Bauart wie in der Notiz-Bibliothek
  const [sortBy, setSortBy] = useDocSort();
  const list = LS.sortDocs(projOn ? DB.docsInProject(ws, list0, proj) : list0, sortBy, (k) => DOC_TEXT.kinds[k] ?? k);
  const box = useRef<HTMLUListElement>(null);
  const root = useRef<HTMLElement>(null);
  // ---- „Mehrere …“ ----
  const [pick, setPick] = useState<Set<string> | null>(null);
  const [at, setAt] = useState(false);
  const [projTo, setProjTo] = useState('');
  const [noteQ, setNoteQ] = useState('');
  const { notice, shown: msg } = useNotice();
  const picked = pick ? list.filter((d) => pick.has(d.id)) : [];
  const allPicked = !!list.length && picked.length === list.length;
  const rows = () => [...(box.current?.querySelectorAll<HTMLButtonElement>('.dlist__open') ?? [])];
  const toggle = (id: string) =>
    setPick((old) => {
      const next = new Set(old ?? []);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const start = () => (setPick(new Set()), window.setTimeout(() => rows()[0]?.focus(), 0));
  const end = () => (setPick(null), setAt(false), setNoteQ(''), window.setTimeout(() => root.current?.querySelector<HTMLElement>('.dlist__pickbtn')?.focus(), 0));
  const done = (text: string, first: string, ids: string[], undo: () => void) => {
    notice({
      text,
      focus: `.dlist__open[data-id="${first}"]`,
      undo: () => {
        undo();
        setPick((old) => (old ? new Set(ids) : old));
      },
    });
    say?.(text);
    window.setTimeout(() => root.current?.querySelector<HTMLElement>('.todo__pickmsg .note__undo')?.focus(), 0);
  };
  const projSorted = [...Pj.projectsOf(ws)].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const projName = projTo === '-' ? '' : (Pj.projectById(ws, projTo)?.name ?? '');
  const projReady = projTo === '-' || !!projName;
  const assign = () => {
    if (!dispatch || !picked.length || !projReady) return;
    const ids = picked.map((d) => d.id);
    const project = projTo === '-' ? undefined : projTo;
    const r = DB.projectDocs(ws, ids, project);
    setAt(true);
    if (!r.before.length) return notice({ text: TX.manyNone });
    dispatch({ type: 'docProjectMany', ids, ...(project ? { project } : {}) });
    const before = r.before;
    done(TX.projectedMany(before.length, projName, ids.length - before.length), before[0].id, ids, () => dispatch({ type: 'docsBack', before }));
  };
  const targets = pick ? DB.noteTargets(ws, noteQ) : [];
  const attachTo = (n: Note) => {
    if (!dispatch || !picked.length) return;
    const ids = picked.map((d) => d.id);
    const r = DB.attachDocs(ws, ids, n.id);
    setAt(true);
    setNoteQ('');
    if (!r.before) return notice({ text: TX.manyNone });
    dispatch({ type: 'docAttachMany', ids, note: n.id });
    const before = r.before;
    done(TX.attachedMany(r.done, titleOf(n) || TX.noteFind, ids.length - r.done), ids[0], ids, () => dispatch({ type: 'notesBack', before: [before] }));
  };
  // V316: „Von Notizen lösen“ – Verweise aus allen Notizen, Dokumente bleiben
  const onNotes = pick ? DB.docsOnNotes(ws, picked.map((d) => d.id)) : 0;
  const detach = () => {
    if (!dispatch || !picked.length) return;
    const ids = picked.map((d) => d.id);
    const r = DB.detachDocs(ws, ids);
    setAt(true);
    if (!r.before.length) return notice({ text: TX.detachNone });
    dispatch({ type: 'docDetachMany', ids });
    const before = r.before;
    done(TX.detachedMany(r.links, before.length, r.rest), ids[0], ids, () => dispatch({ type: 'notesBack', before }));
  };
  /** Esc in Leiste oder Liste beendet die Auswahl (V298-Regel) */
  const esc = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Escape' || !pick) return false;
    e.preventDefault();
    e.stopPropagation();
    end();
    return true;
  };
  const move = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (esc(e)) return;
    const btns = rows();
    const i = btns.indexOf(e.currentTarget);
    const to = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? btns.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    btns[Math.max(0, Math.min(btns.length - 1, to))]?.focus();
  };
  const noteKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const btns = [...(root.current?.querySelectorAll<HTMLButtonElement>('.dlist__notes button') ?? [])];
    if (!btns.length) return;
    e.preventDefault();
    const i = btns.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowUp' && i <= 0) return root.current?.querySelector<HTMLInputElement>('.dlist__notefind')?.focus();
    btns[Math.max(0, Math.min(btns.length - 1, e.key === 'ArrowDown' ? i + 1 : i - 1))]?.focus();
  };
  const head = TX.listHead(list.length);
  return (
    <section className="dlist" aria-label={head} ref={root}>
      <h3 className="dlist__head">
        <Icon name="doc" size={15} /> {head}
      </h3>
      {all.length > 0 && (
        <div className="libnotes__tools dlist__tools">
          {(projList.length > 0 || projOn) && (
            <label className="libnotes__src libnotes__proj" title={TX.projPickHint}>
              {TX.projPick}
              <select value={projOn ? proj : ''} onChange={(e) => setProj(e.target.value)}>
                <option value="">{TX.projAll}</option>
                {projList.map((x) => (
                  <option key={x.project.id} value={x.project.id}>
                    {TX.projOpt(x.project.name, x.count)}
                  </option>
                ))}
                {noProj > 0 && <option value="-">{TX.projOpt(TX.projWithout, noProj)}</option>}
              </select>
            </label>
          )}
          {all.length > 1 && <SortWheel kind="docs" value={sortBy} onChange={(v) => setSortBy(v as LS.DocSort)} />}
          {dispatch && !pick && list.length > 0 && (
            <button type="button" className="tdk__pickbtn todo__pickbtn dlist__pickbtn help__run" onClick={start} title={TX.pickModeHint} aria-label={TX.pickModeHint}>
              {TX.pickMode}
            </button>
          )}
        </div>
      )}
      {pick && (
        <div className="todo__pick libnotes__pick dlist__pick">
          <div className="tdk__pickbar" role="group" aria-label={TX.pickBar} onKeyDown={esc}>
            <span className="tdk__pickn" role="status">
              {TASKS_TEXT.picked(picked.length)}
            </span>
            {(projSorted.length > 0 || picked.some((d) => d.project)) && (
              <span className="tdk__pickset" role="group" aria-label={TX.projHint}>
                <label className="tdk__picklbl">
                  {TX.projTo}
                  <select value={projTo} onChange={(e) => setProjTo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && projReady && (e.preventDefault(), assign())}>
                    <option value="">{TX.projChoose}</option>
                    <option value="-">{TX.projNone}</option>
                    {projSorted.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="button" className="help__run" disabled={!picked.length || !projReady} onClick={assign} title={TX.projHint}>
                  {TX.projSet}
                </button>
              </span>
            )}
            <span className="tdk__pickset dlist__noteset" role="group" aria-label={TX.noteHint} onKeyDown={noteKey}>
              <label className="tdk__picklbl">
                {TX.noteTo}
                <input
                  className="dlist__notefind"
                  type="search"
                  value={noteQ}
                  placeholder={TX.noteFind}
                  title={TX.noteHint}
                  disabled={!picked.length}
                  onChange={(e) => setNoteQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && targets[0]) (e.preventDefault(), attachTo(targets[0]));
                    if (e.key === 'Escape' && noteQ) (e.preventDefault(), e.stopPropagation(), setNoteQ(''));
                  }}
                />
              </label>
              {noteQ.trim() && (
                <ul className="dlist__notes" aria-label={TX.noteTo}>
                  {targets.length === 0 && <li className="ndocs__none">{TX.noteNone}</li>}
                  {targets.map((n) => (
                    <li key={n.id}>
                      <button type="button" onClick={() => attachTo(n)}>
                        <Icon name="note" size={13} /> {titleOf(n) || '–'}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </span>
            <button type="button" className="help__run dlist__detach" disabled={!onNotes} onClick={detach} title={onNotes ? TX.detachHint : TX.detachNone}>
              {TX.detachMany}
            </button>
            <button type="button" className="help__run" onClick={() => setPick(allPicked ? new Set() : new Set(list.map((d) => d.id)))}>
              {allPicked ? TASKS_TEXT.pickNone : TASKS_TEXT.pickAll}
            </button>
            <button type="button" className="help__run tdk__pickend" onClick={end} title={TX.pickDoneHint}>
              {TASKS_TEXT.pickDone}
            </button>
          </div>
          {at && (
            <div className="todo__pickmsg">
              <NoticeLine shown={msg} />
            </div>
          )}
        </div>
      )}
      {all.length === 0 ? (
        <p className="dlist__none">{TX.listEmpty}</p>
      ) : list.length === 0 ? (
        <p className="dlist__none">{TX.listNone}</p>
      ) : (
        <ul ref={box} className="dlist__rows">
          {list.map((d) => {
            const n = Dc.notesWithDoc(ws, d.id).length;
            const where = TX.where(n);
            const pn = projOn ? '' : (Pj.projectById(ws, d.project)?.name ?? '');
            const on = !!pick?.has(d.id);
            // in der Auswahl wählt Klick/Leertaste/Enter das Dokument statt es zu öffnen (wie die Notiz-Bibliothek)
            const act = pick
              ? { role: 'checkbox' as const, 'aria-checked': on, onClick: () => toggle(d.id), title: TX.pickRow(d.name), 'aria-label': `${TX.pickRow(d.name)} – ${kindName(d)}${pn ? `, ${TX.projOf(pn)}` : ''}` }
              : { draggable: true, onDragStart: (e: DragEvent) => dragDoc(e, d), onClick: () => openDoc(d.id), 'aria-label': `${TX.row(d.name, kindName(d), where)}${pn ? ` ${TX.projOf(pn)}.` : ''}` };
            return (
              <li key={d.id} className={`dlist__row${on ? ' is-picked' : ''}`}>
                <button type="button" className="dlist__open" data-id={d.id} onKeyDown={move} {...act}>
                  {pick ? (
                    <span className="libnotes__tick" aria-hidden="true">
                      {on ? '☑︎' : '☐︎'}
                    </span>
                  ) : (
                    <DocKindIcon ws={ws} kind={d.kind} size={15} />
                  )}
                  <span className="dlist__name">{d.name}</span>
                  <span className="dlist__cell">{kindName(d)}</span>
                  <span className="dlist__cell dlist__proj" title={pn ? TX.projOf(pn) : undefined}>
                    {pn}
                  </span>
                  <span className="dlist__cell">{Dc.sizeText(d.size)}</span>
                  <span className="dlist__cell" title={TX.cols.where}>
                    {where}
                  </span>
                  <span className="dlist__cell">{new Date(d.saved ?? d.at).toLocaleDateString(uiLocale())}</span>
                </button>
                {onStage && !pick && (
                  <button type="button" className="dlist__stage" onClick={() => onStage(d)} title={TX.stage} aria-label={`${TX.stage}: ${d.name}`}>
                    <Icon name="spotlight" size={14} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <span className="sr-only" role="status">
        {projOn ? TX.projFound(projNow?.name ?? TX.projWithout, list.length) : ''}
      </span>
    </section>
  );
}
