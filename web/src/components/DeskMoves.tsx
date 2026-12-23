import type { ReactNode } from 'react';
import { DESK_DRAG_TEXT, PORTAL_HEAD_TEXT } from '../workspace/terms';
import { Item, MenuHead } from './PanelFrame';

/** A485 (F-286, Z7): ein Desk als Ziel – Lageplan und, für Sheets, die Pads dort. */
export interface MovePlace {
  id: string;
  name: string;
  into?: { id: string; name: string; full: boolean; run: () => void }[];
  plan?: (done: () => void, back: () => void) => ReactNode;
}

/** Menü-Seite „Verschieben“: erst der Desk, dann der Lageplan (`<root>:<Desk>`). `back` = Seite davor. */
export function DeskMoves(p: { page: string; root: string; back?: string; head: string; places: MovePlace[]; go: (page: string) => void; close: () => void }) {
  const sub = p.page.startsWith(`${p.root}:`) ? p.page.slice(p.root.length + 1) : null;
  const at = sub === null ? undefined : p.places.find((x) => x.id === sub);
  if (at?.plan) return <>{at.plan(p.close, () => p.go(p.back || p.root))}</>;
  return (
    <>
      <Item icon="back" onClick={() => p.go(p.back ?? '')}>{PORTAL_HEAD_TEXT.back}</Item>
      <MenuHead>{p.head}</MenuHead>
      {p.places.map((x) => (
        <li key={x.id || 'main'} role="none">
          <ul role="group" aria-label={x.name} className="menu__group">
            <MenuHead>{x.name}</MenuHead>
            {x.into?.map((q) => (
              <Item key={q.id} icon="pad" disabled={q.full} onClick={() => (p.close(), q.run())}>{q.name}</Item>
            ))}
            {x.plan && <Item icon="layouts" onClick={() => p.go(`${p.root}:${x.id}`)}>{DESK_DRAG_TEXT.dockIn(x.name)}</Item>}
          </ul>
        </li>
      ))}
    </>
  );
}
