/**
 * A539 (F-290, Doc A531): Spaces eines Case wählen, einer, mehrere oder keiner. Im Cockpit „Collections“ und im Dialog „Cases & Spaces“ gleich.
 * Karte bzw. Zeile stehen im ersten Space, in jedem weiteren steht ein kurzer Hinweis mit Weg dorthin: Es bleibt ein einziger Case.
 */
import type { ReactNode } from 'react';
import { hasWork } from '../workspace/afterWork';
import { spacesOfCase } from '../workspace/caseSpaces';
import { spacesOf } from '../workspace/cases';
import { CASE_SPACE_TEXT as T } from '../workspace/terms';
import type { Case, Space, Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';

const named = (ws: Workspace, c: Case): Space[] => spacesOfCase(c).flatMap((id) => spacesOf(ws).find((s) => s.id === id) ?? []);
const dot = (s: { color?: string }) => <span className="cases__dot" style={s.color ? { background: s.color } : undefined} aria-hidden="true" />;
const esc = (id: string) => CSS.escape(id);

/** Knopf in der Kopfzeile des Case, nennt die Spaces */
export function SpaceButton({ ws, c, open, onOpen }: { ws: Workspace; c: Case; open: boolean; onOpen: (open: boolean) => void }) {
  if (!spacesOf(ws).length) return null;
  const now = T.list(named(ws, c).map((s) => s.name));
  return <button type="button" className="help__run cspace__btn" data-spacebtn={c.id} aria-expanded={open} aria-label={T.of(c.name, now)} title={T.of(c.name, now)} onClick={() => onOpen(!open)} onKeyDown={(e) => { if (open && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onOpen(false); } }}>{T.button(now)}</button>;
}

/** Haken je Space, direkt unter der Kopfzeile. Der Case kann dabei in einen anderen Abschnitt wandern, der Fokus geht mit */
export function SpacePick({ ws, c, open, onOpen, dispatch, say, root }: { ws: Workspace; c: Case; open: boolean; onOpen: (open: boolean) => void; dispatch: (a: Action) => void; say: (t: string) => void; /** worin der Fokus gesucht wird */ root: () => HTMLElement | null }) {
  if (!open || !spacesOf(ws).length) return null;
  const ids = named(ws, c).map((s) => s.id);
  const focus = (sel: string) => window.setTimeout(() => root()?.querySelector<HTMLElement>(sel)?.focus(), 0);
  const close = () => { onOpen(false); focus(`[data-spacebtn="${esc(c.id)}"]`); };
  const set = (s: Space, on: boolean) => {
    const next = on ? [...ids, s.id] : ids.filter((x) => x !== s.id);
    dispatch({ type: 'caseEdit', id: c.id, spaces: next });
    say(T.said(c.name, T.list(next.map((id) => spacesOf(ws).find((x) => x.id === id)!.name))));
    focus(`[data-spacepick="${esc(c.id)}"] input[value="${esc(s.id)}"]`);
  };
  return (
    <div className="csets__pick cspace__pick" role="group" data-spacepick={c.id} aria-label={T.pickOf(c.name)} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }}>
      <p className="help__text">{T.hint}{ids.length > 1 && hasWork(ws) ? ` ${T.rest}` : ''}</p>
      {spacesOf(ws).map((s) => <label key={s.id}><input type="checkbox" value={s.id} checked={ids.includes(s.id)} onChange={(e) => set(s, e.target.checked)} />{dot(s)} {s.name}</label>)}
      <button type="button" className="help__run" onClick={close}>{T.done}</button>
    </div>
  );
}

/** Hinweis in jedem weiteren Space */
export function CaseAlso({ ws, c, onGo, children }: { ws: Workspace; c: Case; onGo: () => void; children?: ReactNode }) {
  const home = named(ws, c)[0];
  return (
    <li className="cspace__also" data-also={c.id}>
      <span className="cspace__name">{dot(c)} {c.name}</span>
      <span className="cspace__at">{T.also(home?.name ?? '')}</span>
      <span className="csets__do">{children}<button type="button" className="help__run" aria-label={T.goOf(c.name, home?.name ?? '')} onClick={onGo}>{T.go}</button></span>
    </li>
  );
}
