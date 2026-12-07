/**
 * V192 (F-250, Doc „V190 – Layouts für die Aufgaben-Pads im Task Desk“, L6): Main Stage im Task Desk.
 * - `TaskStageView`: die Fläche im Teilungsbaum (Blatt `@stage`) mit Kopf (Art, Name, „Anderer Inhalt …“, lösen)
 *   und Inhalt – Dokument (`DocView`), Notiz (`NoteTab`) oder Portal (dasselbe Portal wie im Source Desk).
 * - `StagePick`: Auswahl „Was soll auf die Main Stage?“ – Suchfeld, drei Gruppen, Pfeiltasten, Enter, Esc.
 * Bedienung ganz per Tastatur (NF-03): Kopf ist fokussierbar, Alt/⌥+Pfeil tauscht, Alt/⌥+Umschalt+Pfeil zieht die Kante.
 */
import { type CSSProperties, type Dispatch, type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { Workspace } from '../workspace/types';
import { type StageChoice, type TaskStage, type TaskStageKind, stageChoices, stageName } from '../workspace/taskStage';
import { docById } from '../workspace/docs';
import { TASK_STAGE_TEXT as TX } from '../workspace/terms';
import { DocView } from './DocView';
import { NoteTab } from './NoteTab';
import { CardComments } from './CardComments';
import { Icon } from './Icon';
import type { IconName } from '../workspace/icons';

const KIND_ICON: Record<TaskStageKind, IconName> = { doc: 'doc', note: 'note', portal: 'slot' };
type Dir = 'left' | 'right' | 'top' | 'bottom';
const ARROW: Record<string, Dir> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'top', ArrowDown: 'bottom' };

export function TaskStageView(p: {
  ws: Workspace;
  stage: TaskStage;
  style: CSSProperties;
  dispatch: Dispatch<Action>;
  /** Portal dieses Desks zeichnen (wie im Source Desk) */
  portal: (id: string) => ReactNode;
  onChange: (at: HTMLElement | null) => void;
  onOff: (at: HTMLElement | null) => void;
  onSwap: (dir: Dir) => void;
  onEdge: (dir: Dir) => void;
}) {
  const { ws, stage } = p;
  const name = stageName(ws, stage);
  const kind = TX.kind[stage.kind];
  const headKey = (e: KeyboardEvent<HTMLElement>) => {
    const dir = ARROW[e.key];
    if (!dir || !e.altKey) return;
    e.preventDefault();
    if (e.shiftKey) p.onEdge(dir);
    else p.onSwap(dir);
  };
  const doc = stage.kind === 'doc' ? docById(ws, stage.id) : undefined;
  return (
    <section className={`tstage tstage--${stage.kind}`} style={p.style} aria-label={TX.region(name)} data-stage-kind={stage.kind}>
      <header className="tstage__head" tabIndex={0} onKeyDown={headKey} title={TX.keys} aria-label={`${TX.head(kind, name)}. ${TX.keys}`}>
        <Icon name="spotlight" size={14} />
        <span className="tstage__word">{TX.word}</span>
        <Icon name={KIND_ICON[stage.kind]} size={14} />
        <span className="tstage__name" title={`${kind}: ${name}`}>
          {name}
        </span>
        <span className="tstage__kind">{kind}</span>
        <button type="button" className="tstage__btn" onClick={(e) => p.onChange(e.currentTarget)} title={TX.change} aria-label={TX.change}>
          <Icon name="swap" size={14} />
          <span className="tstage__btnlabel">{TX.change}</span>
        </button>
        <button type="button" className="tstage__btn" onClick={(e) => p.onOff(e.currentTarget)} title={TX.off} aria-label={TX.off}>
          <Icon name="close" size={14} />
        </button>
      </header>
      <div className="tstage__body">
        {doc ? (
          <DocView doc={doc} dispatch={p.dispatch} by={ws.profile?.name || undefined} />
        ) : stage.kind === 'note' ? (
          <>
            <NoteTab ws={ws} noteId={stage.id} dispatch={p.dispatch} />
            {/* V307 (Leitsatz gleicher Aufbau): Kommentare mit @-Vorschlägen wie im Kartenfenster und im Pad */}
            <CardComments ws={ws} dispatch={p.dispatch} noteId={stage.id} say={() => undefined} />
          </>
        ) : stage.kind === 'portal' ? (
          <div className="tstage__portal">{p.portal(stage.id)}</div>
        ) : null}
      </div>
    </section>
  );
}

export function StagePick(p: { ws: Workspace; desk: string; current?: TaskStage; onPick: (c: StageChoice) => void; onClose: () => void }) {
  const [q, setQ] = useState('');
  const list = useMemo(() => stageChoices(p.ws, p.desk, q), [p.ws, p.desk, q]);
  const box = useRef<HTMLDivElement>(null);
  const find = useRef<HTMLInputElement>(null);
  useEffect(() => find.current?.focus(), []);
  const btns = () => [...(box.current?.querySelectorAll<HTMLButtonElement>('.tspick__opt') ?? [])];
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      return p.onClose();
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return;
    const all = btns();
    if (!all.length) return;
    e.preventDefault();
    const i = all.indexOf(document.activeElement as HTMLButtonElement);
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : e.key === 'ArrowDown' ? (i < 0 ? 0 : Math.min(all.length - 1, i + 1)) : i <= 0 ? -1 : i - 1;
    if (to < 0) find.current?.focus();
    else all[to].focus();
  };
  const groups: TaskStageKind[] = ['doc', 'note', 'portal'];
  return (
    <div className="tspick__veil" onPointerDown={(e) => e.target === e.currentTarget && p.onClose()}>
      <div className="tspick" role="dialog" aria-modal="true" aria-labelledby="tspick-title" aria-describedby="tspick-hint" ref={box} onKeyDown={onKey}>
        <div className="tspick__head">
          <h2 id="tspick-title" className="tspick__title">
            <Icon name="spotlight" size={16} /> {TX.pickTitle}
          </h2>
          <button type="button" className="tstage__btn" onClick={p.onClose} aria-label={TX.close} title={TX.closeEsc}>
            <Icon name="close" size={14} />
          </button>
        </div>
        <p id="tspick-hint" className="tspick__hint">
          {TX.pickHint}
        </p>
        <input
          ref={find}
          className="tspick__find"
          type="search"
          value={q}
          placeholder={TX.pickFind}
          aria-label={TX.pickFind}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && list[0]) {
              e.preventDefault();
              p.onPick(list[0]);
            }
          }}
        />
        {list.length === 0 && <p className="tspick__none">{TX.pickNone}</p>}
        <div className="tspick__groups">
          {groups.map((g) => {
            const items = list.filter((c) => c.kind === g);
            return (
              <section key={g} className="tspick__group" aria-label={TX.group[g]}>
                <h3 className="tspick__gtitle">
                  <Icon name={KIND_ICON[g]} size={14} /> {TX.group[g]} ({items.length})
                </h3>
                {items.length === 0 ? (
                  <p className="tspick__none">{TX.pickEmpty(TX.group[g])}</p>
                ) : (
                  <ul className="tspick__list">
                    {items.map((c) => {
                      const on = p.current?.kind === c.kind && p.current.id === c.id;
                      const hint = c.kind === 'portal' ? TX.tabs(c.hint) : c.hint;
                      return (
                        <li key={`${c.kind}:${c.id}`}>
                          <button type="button" className={`tspick__opt${on ? ' is-on' : ''}`} aria-current={on || undefined} onClick={() => p.onPick(c)} title={`${TX.kind[c.kind]}: ${c.name}`}>
                            <span className="tspick__name">{c.name}</span>
                            <span className="tspick__sub">{hint}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
