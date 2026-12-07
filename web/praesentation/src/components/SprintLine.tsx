/**
 * V215 (F-104): Zeile zum laufenden Sprint – Name, Ziel, Zeitraum, „n von m Points erledigt · k Stories offen“.
 * Gemeinsam für das Projekt-Board (ProjectKanban, auch ohne Board) und persönliche Kanban-Sheets auf einem gebundenen
 * Desk (Inside, Doc V211 S12) – überall gleicher Aufbau (NF-08). `extra` hängt einen Hinweis an (Zählung, Herkunft).
 * V218: `SprintPull` – „Sprint-Stories hierher holen …“ im persönlichen Board (Auswahl, Spiegel bei Heimat-Board,
 * Meldung am Ort mit Rückgängig).
 */
import { type Dispatch, type ReactNode, useRef, useState } from 'react';
import type { Project, Sprint, Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import * as Sp from '../workspace/sprints';
import * as Pk from '../workspace/projectKanban';
import { homesOf } from '../workspace/mirrors';
import { colStateOf } from '../workspace/sheets';
import { titleOf } from '../workspace/notes';
import { NOTE_TEXT, SCRUM_TEXT as ST, TERMS } from '../workspace/terms';
import { fmtDay } from './ProjectPsp';
import { NoticeLine, useNotice } from './SheetViews';

const explain = (t: string) => t.split(' = ').slice(1).join(' = ') || t;

export function SprintLine({ ws, p, run, extra }: { ws: Workspace; p: Project; run: Sprint; extra?: ReactNode }) {
  const tasks = Sp.sprintTasks(ws, p.id, run.id);
  const sum = Sp.sumOf(tasks);
  const open = tasks.filter((n) => n.state !== 'done' && n.state !== 'archived').length;
  return (
    <p className="pkb__sprint" title={explain(TERMS.sprint ?? '')}>
      <strong>{ST.boardHead(run.name, run.goal, run.start ? fmtDay(run.start) : '…', run.end ? fmtDay(run.end) : '…')}</strong>
      <span>{ST.boardSum(sum.done, sum.points, open)}</span>
      {extra}
    </p>
  );
}

/** V218 (F-104): Stories des laufenden Sprints, die noch fehlen, aufs persönliche Board holen. */
export function SprintPull({ ws, dispatch, sheetId, p, run, by, say }: { ws: Workspace; dispatch: Dispatch<Action>; sheetId: string; p: Project; run: Sprint; by?: string; say: (t: string) => void }) {
  const missing = Pk.sprintStoriesMissing(ws, sheetId, p.id, run.id);
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<Set<string>>(new Set());
  const { notice, shown } = useNotice();
  const btn = useRef<HTMLButtonElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const id = `${sheetId}-pull`;
  const begin = () => {
    // vorausgewählt: alles, was noch nicht erledigt ist
    setPick(new Set(missing.filter((n) => n.state !== 'done').map((n) => n.id)));
    setOpen(true);
    window.setTimeout(() => wrap.current?.querySelector<HTMLInputElement>('.spull__list input')?.focus(), 0);
  };
  const close = () => (setOpen(false), window.setTimeout(() => btn.current?.focus(), 0));
  const go = () => {
    const ids = missing.filter((n) => pick.has(n.id)).map((n) => n.id);
    if (!ids.length) return (notice({ text: ST.pullNothing }), say(ST.pullNothing));
    const r = Pk.pullSprintStories(ws, sheetId, ids, { by, colState: colStateOf });
    const got = [...r.mirrored, ...r.placed];
    dispatch({ type: 'sprintPull', sheet: sheetId, ids, by });
    const text = ST.pullDone(got.length, r.mirrored.length);
    notice({ text, undo: () => (dispatch({ type: 'sprintUnpull', sheet: sheetId, ids: got, by }), say(ST.pullUndone)) });
    say(text);
    setOpen(false);
    // Fokus auf „Rückgängig“ in der Meldung am Ort (der Knopf verschwindet, wenn alles geholt ist)
    window.setTimeout(() => (wrap.current?.querySelector<HTMLButtonElement>('.note__undo') ?? btn.current)?.focus(), 0);
  };
  if (!missing.length && !open && !shown) return null;
  return (
    <div className="spull" ref={wrap}>
      {missing.length > 0 && (
        <button ref={btn} type="button" className="help__run" aria-expanded={open} aria-controls={id} title={ST.pullHint} onClick={() => (open ? close() : begin())} onKeyDown={(e) => open && e.key === 'Escape' && (e.preventDefault(), e.stopPropagation(), close())}>
          {ST.pull(missing.length)}
        </button>
      )}
      {open && (
        <div
          id={id}
          className="spull__box"
          role="group"
          aria-label={ST.pullHead(run.name)}
          onKeyDown={(e) => e.key === 'Escape' && (e.preventDefault(), e.stopPropagation(), close())}
        >
          <p className="spull__head">{ST.pullHead(run.name)}</p>
          <p className="spull__acts">
            <button type="button" className="help__run" onClick={() => setPick(new Set(missing.map((n) => n.id)))}>{ST.pullAll}</button>
            <button type="button" className="help__run" onClick={() => setPick(new Set())}>{ST.pullNone}</button>
          </p>
          <ul className="spull__list">
            {missing.map((n) => {
              const mirror = homesOf(ws, n.id).length > 0;
              return (
                <li key={n.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={pick.has(n.id)}
                      onChange={(e) =>
                        setPick((old) => {
                          const x = new Set(old);
                          if (e.target.checked) x.add(n.id);
                          else x.delete(n.id);
                          return x;
                        })
                      }
                    />
                    <span>{titleOf(n) || NOTE_TEXT.untitled}</span>
                    <span className="lc__muted">
                      {' '}
                      · {NOTE_TEXT.states[n.state] ?? n.state}
                      {n.storyPoints !== undefined && ` · ${ST.pullPoints(n.storyPoints)}`}
                      {mirror && ` · ${ST.pullMirror}`}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          <p className="spull__acts">
            <button type="button" className="fbq__save" onClick={go}>{ST.pullGo(pick.size)}</button>
            <button type="button" className="help__run" onClick={close}>{ST.pullCancel}</button>
          </p>
        </div>
      )}
      <NoticeLine shown={shown} />
    </div>
  );
}
