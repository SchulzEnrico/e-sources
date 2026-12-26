/**
 * V117 (F-206 Schritt 10, Inside, entschieden V116 – PD1–PD10):
 * - `DeskProjectMenu`: ⋮ neben dem Desk-Namen – „An Projekt binden …“, Bindung lösen, „Neue Notizen zuordnen“ (PD4),
 *   „Alles zeigen“ (PD5), „Im Project Desk zeigen“. Meldung am Ort mit Rückgängig.
 * - `DeskProjectBar`: Pflicht-Umschalter im Kopf des Project Desks auf einem gebundenen Desk (PD3) mit
 *   „Zurück zu …“ und „An dieses Projekt binden“; Meldung am Ort.
 * - `ScopeNote`: „Nur „X“ · Alles zeigen“ in Suche, Library-Notizen und Fokus (PD5).
 * Logik in workspace/deskProject.ts.
 */
import { useExchange, type ImportMsg } from './ProjectExchange';
import { EXCHANGE_TEXT as XT } from '../workspace/terms';
import { type CSSProperties, useEffect, useState } from 'react';
import type { Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import * as Dp from '../workspace/deskProject';
import { projectById, projectsOf } from '../workspace/projects';
import { DESK_PROJECT_TEXT as T } from '../workspace/terms';
import { noticeLater } from '../workspace/flash';
import { Item, Menu, MenuHead } from './PanelFrame';
import { Icon } from './Icon';
import { ModeWheel } from './ModeWheel';
import { ProjectLogo } from './FieldMedia';

type Msg = { text: string; undo?: () => void } | null;

/**
 * V120 (F-230 Schritt 3): Ein Import legt einen eigenen Desk an und zeigt ihn – die Meldung mit „Rückgängig“ geht mit
 * und erscheint am ⋮ des neuen Desks (dort, wo der Blick jetzt ist). Rückgängig nimmt Projekt und Desk zurück.
 */
let carried: { win: string; msg: ImportMsg } | null = null;
export const carryMsg = (win: string, msg: ImportMsg) => void (carried = { win, msg });
function takeCarried(win: string): ImportMsg | null {
  if (!carried || carried.win !== win) return null;
  const m = carried.msg;
  carried = null;
  return m;
}

/** Meldung am Ort (Regel Enrico V113: „#perfekte Fokussierung“), verschwindet von selbst. */
export function useMsg(): [Msg, (text: string, undo?: () => void) => void, () => void] {
  const [msg, setMsg] = useState<Msg>(null);
  // V324: Der Zeitgeber hängt an der Meldung selbst (Effekt auf `msg`), nicht an einem Ref, das nur beim Setzen
  // gestartet wird. Vorher blieb eine beim Einhängen gesetzte Meldung (Import-Meldung am neuen Desk) für immer stehen:
  // React baut im Entwicklungsmodus jede Komponente probeweise ab und wieder auf – der Abbau löschte den Zeitgeber,
  // die Meldung blieb. Jetzt startet jede sichtbare Meldung ihren Zeitgeber neu, solange sie steht.
  useEffect(() => {
    if (!msg) return;
    const t = noticeLater(() => setMsg((m) => (m === msg ? null : m)), msg.undo ? 3 : 2);
    return () => window.clearTimeout(t);
  }, [msg]);
  const say = (text: string, undo?: () => void) => setMsg({ text, undo });
  return [msg, say, () => setMsg(null)];
}

export function MsgLine({ msg, onUndo }: { msg: Msg; onUndo: () => void }) {
  if (!msg) return null;
  return (
    <span className="dpj__msg" role="status">
      {msg.text}
      {msg.undo && (
        <button type="button" className="help__run" onClick={onUndo}>
          {T.undo}
        </button>
      )}
    </span>
  );
}

export function DeskProjectMenu(p: { ws: Workspace; win: string; deskName: string; dispatch: (a: Action) => void; onOpen: () => void; say: (t: string) => void; onOwn?: (project: string, justMade?: string, sheet?: string, msg?: ImportMsg) => void }) {
  const { ws, win, dispatch } = p;
  const b = Dp.bindingOf(ws, win);
  const bound = b ? projectById(ws, b.project) : undefined;
  const list = projectsOf(ws);
  const scope = Dp.deskScope();
  const [msg, show, clear] = useMsg();
  const tell = (text: string, undo?: () => void) => (show(text, undo), p.say(text));
  const undo = () => {
    msg?.undo?.();
    clear();
    tell(T.undone);
  };
  // V118 (F-230, F10): Export/Import am Desk – Meldung und Rückfrage hier am ⋮
  const xc = useExchange(ws, dispatch, tell, (pid, name, sheet, m) => (p.onOwn ? p.onOwn(pid, name, sheet, m) : undefined));
  // V120: mitgebrachte Import-Meldung des vorigen Desks hier am ⋮ zeigen
  useEffect(() => {
    const m = takeCarried(win);
    if (m) tell(m.text, m.undo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win]);
  const bind = (pid: string) => {
    const before = ws.deskProjects?.[win]?.project;
    dispatch({ type: 'deskBind', win, project: pid });
    tell(T.bound(projectById(ws, pid)?.name ?? ''), () => dispatch({ type: 'deskBind', win, project: before }));
  };
  const unbind = () => {
    if (!bound) return;
    dispatch({ type: 'deskBind', win });
    tell(T.unbound(bound.name), () => dispatch({ type: 'deskBind', win, project: bound.id }));
  };
  // V234 (F-255, Doc „Knopf „Projekt …“ (Inside)“, Option B, PJ1–PJ6): Filter-Chip statt „Projekt …“ – ungebunden
  // „Alle Projekte ▾“, gebunden „Nur <Name> ▾“ mit × daneben; Klick öffnet gleich die Liste der Projekte. „Importieren …“
  // steht jetzt in der Projektliste neben „+ Projekt“; der Begriff „Inside“ fällt weg.
  return (
    <span className={`dpj${bound ? ' is-bound' : ''}`} style={bound?.accent ? ({ '--dpj': bound.accent } as CSSProperties) : undefined}>
      {/* A534 (F-290, P16): Ohne Filter steht hier kein Chip mehr, den Platz hat der Scrollbutton „Case“. Gesetzt wird der Filter im Project Desk */}
      {bound && <Menu
        className="dpj__chip"
        icon={
          <>
            {bound ? <ProjectLogo p={bound} size={16} /> : <Icon name="filter" size={13} />}
            <span className="dpj__name" aria-hidden="true">{bound ? T.onlyShort(bound.name) : T.allShort}</span>
            <Icon name="chevronDown" size={11} className="icon dpj__caret" />
          </>
        }
        label={`${T.menu(p.deskName)}: ${bound ? T.onlyShort(bound.name) : T.allShort} (${T.menuHint})`}
      >
        {(close) => (
          <>
            <MenuHead>{T.head}</MenuHead>
            <li className="menu__note dpj__note">{T.headNote}</li>
            <Item checked={!bound} hint={T.allHint} onClick={() => (close(), unbind())}>
              {T.allItem}
            </Item>
            {list.length === 0 && <li className="menu__note">{T.none}</li>}
            {list.map((x) => (
              <Item key={x.id} checked={x.id === bound?.id} onClick={() => (close(), x.id !== bound?.id && bind(x.id))}>
                {T.onlyShort(x.name)}
                {x.state === 'done' || x.state === 'stopped' ? ` · ${T.closed}` : ''}
              </Item>
            ))}
            {bound && (
              <>
                <li className="menu__sep" role="separator" />
                <Item icon="project" onClick={() => (close(), p.onOpen())}>
                  {T.open}
                </Item>
                <Item checked={b!.assign !== false} hint={T.assignHint} onClick={() => {
                  const on = b!.assign === false;
                  dispatch({ type: 'deskAssign', win, on });
                  tell(on ? T.assignOn : T.assignOff, () => dispatch({ type: 'deskAssign', win, on: !on }));
                }}>
                  {T.assign}
                </Item>
                <Item checked={scope.all} hint={T.showAllHint} onClick={() => {
                  const all = Dp.toggleShowAll();
                  tell(all ? T.allOn : T.allOff(bound.name), () => Dp.toggleShowAll());
                }}>
                  {T.showAll}
                </Item>
                <Item icon="download" hint={XT.exportHint} onClick={() => (close(), xc.exportProject(bound.id))}>
                  {XT.export}
                </Item>
              </>
            )}
          </>
        )}
      </Menu>}
      {bound && (
        <button type="button" className="dpj__x" aria-label={T.unbind(bound.name)} title={`${T.unbind(bound.name)} – ${T.unbindHint}`} onClick={unbind}>
          <Icon name="close" size={11} />
        </button>
      )}
      <MsgLine msg={msg} onUndo={undo} />
      {xc.node}
    </span>
  );
}

/** PD3: Pflicht-Umschalter im Kopf des Project Desks auf einem gebundenen Desk. */
export function DeskProjectBar(p: { ws: Workspace; win: string; shown: string; onShow: (id: string) => void; dispatch: (a: Action) => void; say: (t: string) => void }) {
  const { ws, win } = p;
  const boundId = Dp.boundProject(ws, win);
  const bound = projectById(ws, boundId);
  const shown = projectById(ws, p.shown);
  const [msg, show, clear] = useMsg();
  if (!bound) return null;
  const list = projectsOf(ws);
  const tell = (text: string, undo?: () => void) => (show(text, undo), p.say(text));
  const closed = (s?: string) => s === 'done' || s === 'stopped';
  return (
    <div className="dpj__bar" role="group" aria-label={T.switchLabel}>
      <span className="layouts__label pj__wheel">
        <span aria-hidden="true">{T.switchCap}</span>
        <ModeWheel
          label={T.switchLabel}
          value={p.shown}
          onChange={(id) => (p.onShow(id), p.say(`${T.switchCap}: ${projectById(ws, id)?.name ?? ''}`))}
          options={list.map((x) => ({
            id: x.id,
            name: x.name,
            hint: [x.id === boundId ? T.boundMark : '', closed(x.state) ? T.closed : '', T.switchHint].filter(Boolean).join(' · '),
          }))}
        />
      </span>
      {/* V234 (F-257 ZT5, Enrico 14:12 „verspringt“): feste Plätze – Zustand und beide Knöpfe stehen immer da, ausgegraut,
          solange das gezeigte Projekt das gefilterte ist; beim Drehen verrutscht nichts */}
      <span className={`dpj__state${closed(bound.state) ? '' : ' is-hidden'}`} aria-hidden={closed(bound.state) ? undefined : true}>{T.closed}</span>
      {(() => {
        const other = !!shown && shown.id !== bound.id;
        return (
          <>
            <button type="button" className={`help__run${other ? '' : ' is-off'}`} aria-disabled={other ? undefined : true} title={other ? T.backToHint : T.sameHint(bound.name)} onClick={() => other && (p.onShow(bound.id), p.say(T.backTo(bound.name)))}>
              {T.backTo(bound.name)}
            </button>
            <button
              type="button"
              className={`help__run${other ? '' : ' is-off'}`}
              aria-disabled={other ? undefined : true}
              title={other ? T.bindHereHint(shown!.name, bound.name) : T.sameHint(bound.name)}
              onClick={() => {
                if (!other) return;
                p.dispatch({ type: 'deskBind', win, project: shown!.id });
                tell(T.bound(shown!.name), () => p.dispatch({ type: 'deskBind', win, project: bound.id }));
              }}
            >
              {T.bindHere}
            </button>
          </>
        );
      })()}
      <MsgLine
        msg={msg}
        onUndo={() => {
          msg?.undo?.();
          clear();
          p.say(T.undone);
        }}
      />
    </div>
  );
}

/** PD5: „Nur „X“ · Alles zeigen“ – nur auf einem gebundenen Desk. */
export function ScopeNote({ ws, className }: { ws: Workspace; className?: string }) {
  const s = Dp.deskScope();
  const pj = projectById(ws, s.project);
  if (!pj) return null;
  return (
    <p className={`dpj__scope${className ? ` ${className}` : ''}`} title={T.onlyHint}>
      <span>{s.all ? T.allNote : T.only(pj.name)}</span>
      <button type="button" className="help__run" tabIndex={className?.includes('search') ? -1 : undefined} onMouseDown={(e) => e.preventDefault()} onClick={() => Dp.toggleShowAll()}>
        {s.all ? T.onlyBtn(pj.name) : T.showAllBtn}
      </button>
    </p>
  );
}
