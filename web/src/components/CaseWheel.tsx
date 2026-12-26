/** A534 (F-290, P16): Scrollbutton „Case“ in der Kopfleiste, an der Stelle von „Alle Projekte“: freier Desk, dann alle offenen Cases */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { caseStops, loadFreeDesk, noteTurn, saveFreeDesk, stopHere, turnedHere } from '../workspace/caseWheel';
import { CASE_SET_TEXT as T } from '../workspace/terms';
import type { Workspace } from '../workspace/types';
import { windowName } from '../workspace/windows';
import { Icon } from './Icon';
import { ModeWheel } from './ModeWheel';
import { focusQuiet } from './Tooltip';

export function CaseWheel({ ws, win, hidden, onGo }: { ws: Workspace; win: string; hidden?: (win: string) => boolean; onGo: (win: string) => void }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => saveFreeDesk(win), [win]);
  // Mit der Tastatur gedreht: Der Fokus bleibt am Rad, auch auf dem neuen Desk
  useLayoutEffect(() => { if (turnedHere(win)) focusQuiet(box.current?.querySelector<HTMLElement>('[role=slider]') ?? null, { preventScroll: true }); }, [win]);
  const stops = caseStops(ws, win, loadFreeDesk(), hidden);
  if (!stops.length) return null;
  return (
    <span className="tb-padbox tb-casewheelbox" ref={box}>
      <span className="tb-padname" aria-hidden="true">{T.wheel}</span>
      <ModeWheel
        className="tb-viewwheel tb-padwheel tb-casewheel"
        label={T.wheelLabel}
        value={stopHere(win)}
        onChange={(id) => {
          const to = stops.find((s) => s.id === id); if (!to) return;
          noteTurn(box.current?.contains(document.activeElement) ? to.win : null);
          onGo(to.win);
        }}
        options={stops.map((s) => ({
          id: s.id, name: s.case || s.lost ? windowName(ws, s.win) : T.free, hint: s.case || s.lost ? T.wheelHint(windowName(ws, s.win)) : T.freeHint(windowName(ws, s.win)),
          glyph: s.case || s.lost ? <span className="tb-groupdot" style={{ background: s.case?.color ?? 'var(--muted)' }} aria-hidden="true" /> : <Icon name="desk" size={13} />,
        }))}
      />
    </span>
  );
}
