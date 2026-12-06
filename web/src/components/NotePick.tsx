/**
 * V300 (Leitsatz „gleicher Aufbau“): Mehrfachauswahl für Notizen – eine Leiste für die Notiz-Bibliothek (Portal und
 * Cockpit, V299) und den Notizblock. Gleiche Bedienung wie „Mehrere …“ bei Aufgaben (V296–V298): Knopf „Mehrere …“,
 * Leiste mit Zahl, Aktionen, Alle/Keine, Fertig; Meldung unter der Leiste mit Fokus auf „Rückgängig“, danach ist die
 * Auswahl wieder da; Esc in Leiste oder Liste beendet die Auswahl (Fokus auf „Mehrere …“).
 * Aktionen: mit Source verknüpfen, von der gefilterten Source lösen (V299), archivieren (V300) und – im Notizblock –
 * in ein anderes Sheet verschieben (V300, Ziele wie „Verschieben nach …“, Taste V); V301: einem Projekt zuordnen oder
 * vom Projekt lösen (wie das Feld „Projekt“ in der Notiz).
 */
import { type KeyboardEvent, type ReactNode, useState } from 'react';
import type { Bookmark, Note, Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import * as NS from '../workspace/noteSources';
import * as NB from '../workspace/noteBulk';
import * as Sh from '../workspace/sheets';
import * as Pj from '../workspace/projects';
import { LIB_TEXT, TASKS_TEXT } from '../workspace/terms';
import { NoticeLine, useNotice } from './SheetViews';

export function useNotePick(o: {
  ws: Workspace;
  dispatch?: (a: Action) => void;
  by?: string;
  root: { current: HTMLElement | null };
  /** gezeigte Notizen in ihrer Reihenfolge – gezählt und gewählt wird nur, was man sieht */
  shown: Note[];
  rowSel: (id: string) => string;
  focusFirst: () => void;
  /** eigene Klasse des Knopfs „Mehrere …“ (z. B. libnotes__pickbtn) */
  btnClass: string;
  /** gefilterte Source → „Von „…“ lösen“ */
  srcNow?: Bookmark;
  /** Notizblock: aus diesem Sheet verschieben */
  sheetId?: string;
  say?: (t: string) => void;
}) {
  const { ws, dispatch, by, shown } = o;
  const [pick, setPick] = useState<Set<string> | null>(null);
  const [at, setAt] = useState(false);
  const [linkTo, setLinkTo] = useState('');
  const [moveTo, setMoveTo] = useState('');
  const [projTo, setProjTo] = useState('');
  const { notice: noticeRaw, shown: msg } = useNotice();
  const picked = pick ? shown.filter((n) => pick.has(n.id)) : [];
  const allPicked = !!shown.length && picked.length === shown.length;
  const toggle = (id: string) =>
    setPick((old) => {
      const next = new Set(old ?? []);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const start = () => (setPick(new Set()), window.setTimeout(o.focusFirst, 0));
  const end = () => (setPick(null), setAt(false), window.setTimeout(() => o.root.current?.querySelector<HTMLElement>(`.${o.btnClass}`)?.focus(), 0));
  const focusUndo = () => window.setTimeout(() => o.root.current?.querySelector<HTMLElement>('.todo__pickmsg .note__undo')?.focus(), 0);
  /** gemeinsame Meldung: Text, Fokus nach „Rückgängig“ auf die erste geänderte Zeile, danach wieder gewählt */
  const done = (text: string, first: string, ids: string[], undo: () => void) => {
    noticeRaw({
      text,
      focus: o.rowSel(first),
      undo: () => {
        undo();
        setPick((old) => (old ? new Set(ids) : old));
      },
    });
    if (o.say) o.say(text);
    focusUndo();
  };
  const many = (type: 'noteLinkMany' | 'noteUnlinkMany', source: { id: string; title: string }) => {
    if (!dispatch || !picked.length) return;
    const ids = picked.map((n) => n.id);
    const r = type === 'noteLinkMany' ? NS.linkMany(ws, ids, source.id) : NS.unlinkMany(ws, ids, source.id);
    setAt(true);
    if (!r.done) return noticeRaw({ text: LIB_TEXT.manyNone });
    dispatch({ type, ids, source: source.id, by });
    const back = r.back;
    done(
      type === 'noteLinkMany' ? LIB_TEXT.linkedMany(r.done, source.title, ids.length - r.done) : LIB_TEXT.unlinkedMany(r.done, source.title),
      Object.keys(back)[0],
      ids,
      () => dispatch({ type: 'noteSourcesBack', back, by }),
    );
  };
  // V300: „Archivieren“ – im Cockpit verschwinden archivierte Notizen aus der Liste, deshalb Fokus auf „Rückgängig“
  const archive = () => {
    if (!dispatch || !picked.length) return;
    const ids = picked.map((n) => n.id);
    const r = NB.archiveNotes(ws, ids);
    setAt(true);
    if (!r.before.length) return noticeRaw({ text: LIB_TEXT.manyNone });
    dispatch({ type: 'noteArchiveMany', ids, by });
    const before = r.before;
    done(LIB_TEXT.archivedMany(before.length, ids.length - before.length), before[0].id, ids, () => dispatch({ type: 'notesBack', before }));
  };
  // V300: im Notizblock mehrere Notizen in ein anderes Sheet – „Rückgängig“ setzt jede an ihre alte Stelle (V284)
  const targets = o.sheetId ? Sh.moveTargets(ws, o.sheetId) : [];
  const target = targets.find((t) => t.id === moveTo);
  const move = () => {
    const from = o.sheetId;
    if (!dispatch || !from || !target || !picked.length) return;
    let cur = ws;
    const moved: { id: string; at?: Sh.SheetSpot }[] = [];
    for (const n of picked) {
      const at0 = Sh.spotOf(ws, from, n.id);
      const r = Sh.moveToSheet(cur, n.id, from, target.id, { by });
      if (!r.ok) continue;
      cur = r.ws;
      moved.push({ id: n.id, ...(at0 ? { at: at0 } : {}) });
    }
    setAt(true);
    if (!moved.length) return noticeRaw({ text: LIB_TEXT.manyNone });
    for (const m of moved) dispatch({ type: 'sheetMoveTo', note: m.id, from, to: target.id, by });
    const ids = picked.map((n) => n.id);
    // aufsteigend nach alter Stelle zurück – so landet jede wieder genau dort, wo sie war
    const back = [...moved].sort((a, b) => (a.at?.index ?? 0) - (b.at?.index ?? 0));
    done(LIB_TEXT.movedMany(moved.length, target.name, ids.length - moved.length), moved[0].id, ids, () => {
      for (const m of back) dispatch({ type: 'sheetMoveTo', note: m.id, from: target.id, to: from, by, ...(m.at ? { at: m.at } : {}) });
    });
  };
  // V301: „Projekt zuordnen“ – '-' = kein Projekt (lösen); gleiche Meldung und „Rückgängig“ wie „Archivieren“
  const projList = [...Pj.projectsOf(ws)].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const projName = projTo === '-' ? '' : (Pj.projectById(ws, projTo)?.name ?? '');
  const projReady = projTo === '-' || !!projName;
  const assign = () => {
    if (!dispatch || !picked.length || !projReady) return;
    const ids = picked.map((n) => n.id);
    const project = projTo === '-' ? undefined : projTo;
    const r = NB.projectNotes(ws, ids, project);
    setAt(true);
    if (!r.before.length) return noticeRaw({ text: LIB_TEXT.manyNone });
    dispatch({ type: 'noteProjectMany', ids, ...(project ? { project } : {}) });
    const before = r.before;
    done(LIB_TEXT.projectedMany(before.length, projName, ids.length - before.length), before[0].id, ids, () => dispatch({ type: 'notesBack', before }));
  };
  const linkSource = ws.bookmarks.find((b) => b.id === linkTo);
  const linkList = [...ws.bookmarks].sort((a, b) => a.title.localeCompare(b.title, 'de'));
  /** V298-Regel: Esc in Leiste oder Liste beendet die Auswahl, Fokus auf „Mehrere …“ */
  const esc = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Escape' || !pick) return false;
    e.preventDefault();
    e.stopPropagation();
    end();
    return true;
  };
  const button: ReactNode =
    dispatch && !pick && shown.length > 0 ? (
      <button type="button" className={`tdk__pickbtn todo__pickbtn ${o.btnClass} help__run`} onClick={start} title={LIB_TEXT.pickModeHint} aria-label={LIB_TEXT.pickModeHint}>
        {LIB_TEXT.pickMode}
      </button>
    ) : null;
  const bar: ReactNode = pick ? (
    <div className="todo__pick libnotes__pick">
      <div className="tdk__pickbar" role="group" aria-label={o.sheetId ? LIB_TEXT.pickBarPad : LIB_TEXT.pickBar} onKeyDown={esc}>
        <span className="tdk__pickn" role="status">
          {TASKS_TEXT.picked(picked.length)}
        </span>
        {o.sheetId && (
          <span className="tdk__pickset" role="group" aria-label={LIB_TEXT.moveHint}>
            <label className="tdk__picklbl">
              {LIB_TEXT.moveTo}
              <select value={moveTo} onChange={(e) => setMoveTo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && target && (e.preventDefault(), move())}>
                <option value="">{LIB_TEXT.moveChoose}</option>
                {targets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="help__run" disabled={!picked.length || !target} onClick={move} title={LIB_TEXT.moveHint}>
              {LIB_TEXT.moveSet}
            </button>
          </span>
        )}
        <span className="tdk__pickset" role="group" aria-label={LIB_TEXT.linkHint}>
          <label className="tdk__picklbl">
            {LIB_TEXT.linkTo}
            <select value={linkTo} onChange={(e) => setLinkTo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && linkSource && (e.preventDefault(), many('noteLinkMany', linkSource))}>
              <option value="">{LIB_TEXT.linkChoose}</option>
              {linkList.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="help__run" disabled={!picked.length || !linkSource} onClick={() => linkSource && many('noteLinkMany', linkSource)} title={LIB_TEXT.linkHint}>
            {LIB_TEXT.linkSet}
          </button>
        </span>
        {(projList.length > 0 || picked.some((n) => n.project)) && (
          <span className="tdk__pickset" role="group" aria-label={LIB_TEXT.projHint}>
            <label className="tdk__picklbl">
              {LIB_TEXT.projTo}
              <select value={projTo} onChange={(e) => setProjTo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && projReady && (e.preventDefault(), assign())}>
                <option value="">{LIB_TEXT.projChoose}</option>
                <option value="-">{LIB_TEXT.projNone}</option>
                {projList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="help__run" disabled={!picked.length || !projReady} onClick={assign} title={LIB_TEXT.projHint}>
              {LIB_TEXT.projSet}
            </button>
          </span>
        )}
        {o.srcNow && (
          <button type="button" className="help__run" disabled={!picked.length} onClick={() => o.srcNow && many('noteUnlinkMany', o.srcNow)} title={LIB_TEXT.unlinkHint}>
            {LIB_TEXT.unlinkFrom(o.srcNow.title)}
          </button>
        )}
        <button type="button" className="help__run libnotes__archive" disabled={!picked.length} onClick={archive} title={LIB_TEXT.archiveHint}>
          {LIB_TEXT.archive}
        </button>
        <button type="button" className="help__run" onClick={() => setPick(allPicked ? new Set() : new Set(shown.map((n) => n.id)))}>
          {allPicked ? TASKS_TEXT.pickNone : TASKS_TEXT.pickAll}
        </button>
        <button type="button" className="help__run tdk__pickend" onClick={end} title={LIB_TEXT.pickDoneHint}>
          {TASKS_TEXT.pickDone}
        </button>
      </div>
      {at && (
        <div className="todo__pickmsg">
          <NoticeLine shown={msg} />
        </div>
      )}
    </div>
  ) : null;
  /** Zeile in der Auswahl: Klick/Leertaste/Enter wählt statt zu öffnen (wie Kanban, Matrix und Bibliothek) */
  const rowAct = (id: string, title: string) => ({ role: 'checkbox' as const, 'aria-checked': !!pick?.has(id), onClick: () => toggle(id), title: TASKS_TEXT.pickRow(title) });
  const tick = (id: string) => (pick?.has(id) ? '☑︎' : '☐︎');
  return { pick, picked, toggle, esc, button, bar, rowAct, tick };
}
