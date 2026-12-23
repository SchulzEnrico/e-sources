/**
 * A454 (F-283): ES-zen in E-Sources – das Z in der Kopfleiste öffnet das Menü „ES-zen öffnen“ (ZenMenu), „Schwebendes
 * Fenster“ zeigt die App in ZenFloat: frei verschiebbar (Kopf ziehen oder Griff mit Pfeiltasten), in der Größe änderbar
 * (Ecke unten rechts, auch mit Pfeiltasten), einklappbar zum Z. Eingeklappt bleibt die Seite geladen.
 *
 * Barrierefreiheit (NF-03): nicht-modaler Dialog mit Namen, X oben links, Esc am Rahmen schließt, Fokus zurück aufs Z.
 */
import { type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import zenLogo from '../../es-zen/public/favicon.svg';
import { ZEN_TEXT as Z } from '../workspace/terms';
import { PAD_SHEETS_MAX } from '../workspace/noteObjects';
import { TAB_MAX, tabLabel } from '../workspace/workspace';
import type { PanelMeta, Tab, Workspace } from '../workspace/types';
import { ZEN_MIN, ZEN_URL, type ZenWindow, zenRect, zenTabs } from '../workspace/zenWindow';
import { guestSafe } from '../workspace/guestMode';
import { Icon } from './Icon';
import { focusQuiet } from './Tooltip';
import { Item, Menu, MenuHead, MenuPages } from './PanelFrame';

export const ZenLogo = ({ size = 18 }: { size?: number }) => <img className="zenlogo" src={zenLogo} alt="" aria-hidden="true" width={size} height={size} draggable={false} />;

/** Die Seite selbst – im schwebenden Fenster und im Pad mit denselben Rechten. */
export const ZenFrame = ({ className, hidden }: { className: string; hidden?: boolean }) => (
  <iframe
    className={className}
    src={guestSafe(ZEN_URL)}
    // Name ohne `title`: Der Tooltip „ES-zen“ läge sonst beim Überfahren über der App
    aria-label="ES-zen"
    hidden={hidden}
    referrerPolicy="strict-origin-when-cross-origin"
    // Kamera für Strichcode und Foto der Nährwerttabelle; ohne allow-top-navigation wie in den Portalen
    allow="fullscreen; clipboard-write; camera; web-share"
    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads"
  />
);
/** A463: Pad › ⋮ › „Als schwebendes Fenster“ – die App öffnet das Fenster und nimmt den Reiter aus dem Pad. */
export const ZEN_FLOAT_EVENT = 'esource:zenfloat';

export interface ZenMenuProps {
  ws: Workspace;
  className: string;
  /** Slots dieses Desks; auf dem Telefon leer. */
  slots: { id: string; name: string; panels: PanelMeta[]; full: boolean }[];
  phone: boolean;
  /** A463: Pads dieses Desks, in die ES-zen als Reiter passt; `here` = dort ist es schon offen */
  pads: { id: string; name: string; full: boolean; here: boolean }[];
  /** `pad` fehlt = neues Pad am üblichen Platz */
  onPad: (pad?: string) => void;
  /** Lageplan für ein neues Pad; fehlt im Notes & Docs Desk (dort ordnen sich die Pads selbst an) */
  padPlan?: (close: () => void, back: () => void) => ReactNode;
  /** Seite „Platz wählen“ (Lageplan) */
  plan: (close: () => void, back: () => void) => ReactNode;
  onFloat?: () => void;
  onNewTab: (panel: string) => void;
  onTab: (panel: string, tab: Tab) => void;
  onStack: (slot: string) => void;
  onOutside: (how: 'tab' | 'window') => void;
  onHelp: () => void;
}

/** Das Z mit seinem Menü – in der Kopfleiste und im Kopf des schwebenden Fensters derselbe Aufbau. */
export function ZenMenu(p: ZenMenuProps) {
  return (
    <Menu className={p.className} icon={p.onFloat ? <ZenLogo size={16} /> : <><Icon name="switchDesk" size={14} /> {Z.switch}</>} label={p.onFloat ? Z.menu : Z.elsewhere}>
      {(close) => (
        <MenuPages>
          {(page, go) => {
            if (page === 'place') return p.plan(close, () => go(''));
            if (page === 'pad-place' && p.padPlan) return p.padPlan(close, () => go(''));
            const slot = p.slots.find((s) => `slot:${s.id}` === page);
            if (slot)
              return (
                <>
                  <Item icon="back" back hint={Z.backHint} onClick={() => go('')}>{Z.back(slot.name)}</Item>
                  {slot.panels.map((m) => (
                    <li key={m.id} role="none">
                      <ul role="group" className="menu__group" aria-label={Z.portal(m.name)}>
                        <MenuHead>{Z.portal(m.name)}</MenuHead>
                        <Item icon="portal" disabled={m.tabs.length >= TAB_MAX} hint={m.tabs.length >= TAB_MAX ? Z.tabsFull(TAB_MAX) : undefined} onClick={() => (close(), p.onNewTab(m.id))}>{Z.newTab}</Item>
                        {zenTabs(m.tabs).map((t) => (
                          <Item key={t.id} icon="source" hint={t.url ? Z.replaceHint : undefined} onClick={() => (close(), p.onTab(m.id, t))}>{Z.inTab(tabLabel(t, p.ws))}</Item>
                        ))}
                      </ul>
                    </li>
                  ))}
                  <li className="menu__sep" role="separator" />
                  <Item icon="stack" disabled={slot.full} hint={slot.full ? Z.stackFull : Z.stackHint} onClick={() => (close(), p.onStack(slot.id))}>{Z.stack}</Item>
                </>
              );
            return (
              <>
                {p.onFloat && <Item icon="layouts" hint={Z.floatHint} onClick={() => (close(), p.onFloat!())}>{Z.float}</Item>}
                {!p.phone && (
                  <>
                    <MenuHead>{Z.inPad}</MenuHead>
                    <Item icon="newPad" hint={Z.newPadHint} onClick={() => (close(), p.onPad())}>{Z.newPad}</Item>
                    {p.padPlan && <Item icon="pad" hint={Z.newPadPlaceHint} onClick={() => go('pad-place')}>{Z.newPadPlace}</Item>}
                    {p.pads.map((x) => (
                      <Item key={x.id} icon="pad" disabled={x.full && !x.here} hint={x.here ? Z.inPadNow : x.full ? Z.padFull(PAD_SHEETS_MAX) : Z.toPadHint} onClick={() => (close(), p.onPad(x.id))}>{Z.toPad(x.name)}</Item>
                    ))}
                    <MenuHead>{Z.inSlot}</MenuHead>
                    {p.slots.map((s) => (
                      <Item key={s.id} icon="slot" hint={Z.slotHint} onClick={() => go(`slot:${s.id}`)}>{Z.slot(s.name)}</Item>
                    ))}
                    <Item icon="newSlot" hint={Z.newSlotHint} onClick={() => go('place')}>{Z.newSlot}</Item>
                  </>
                )}
                <MenuHead>{Z.outside}</MenuHead>
                <Item icon="launcher" onClick={() => (close(), p.onOutside('tab'))}>{Z.outTab}</Item>
                <Item icon="launcher" onClick={() => (close(), p.onOutside('window'))}>{Z.outWindow}</Item>
                <li className="menu__sep" role="separator" />
                <Item icon="help" onClick={() => (close(), p.onHelp())}>{Z.help}</Item>
              </>
            );
          }}
        </MenuPages>
      )}
    </Menu>
  );
}

const STEP = 20;
const toZen = () => window.setTimeout(() => document.querySelector<HTMLElement>('.toolbar .tb-zen')?.focus(), 0);

export function ZenFloat({ state, onState, focusReq, say, menu }: { state: ZenWindow; onState: (p: Partial<ZenWindow>) => void; focusReq: number; say: (t: string) => void; menu: ReactNode }) {
  const box = useRef<HTMLElement>(null);
  const [view, setView] = useState({ w: window.innerWidth, h: window.innerHeight });
  /** beim Ziehen: Ausgangslage und Zeiger; `moved` trennt Klick und Ziehen am eingeklappten Z */
  const drag = useRef<{ id: number; px: number; py: number; from: { x: number; y: number; w: number; h: number }; size: boolean; moved: boolean } | null>(null);
  const wasMoved = useRef(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const on = () => setView({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  /**
   * A464 (Lehre 360): Fokus auf den Griff, nie auf das X – ein schnelles zweites Enter schloss das Fenster gleich wieder.
   * Im selben Schritt und ohne Tooltip (Lehren 359, 363).
   */
  const toHead = (min: boolean) => focusQuiet(box.current?.querySelector<HTMLElement>(min ? '.zenwin__mini' : '.zenwin__grip') ?? null);
  useEffect(() => {
    if (!focusReq) return;
    toHead(state.min);
    // A464: Kommt ES-zen aus einem Pad, zeigt das Pad wieder seine Notiz, und die holt sich den Fokus in den Text
    const t = window.setTimeout(() => !box.current?.contains(document.activeElement) && toHead(state.min), 60);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusReq]);

  const MINI = 44;
  const full = zenRect(state, view.w, view.h);
  // Eingeklappt liegt das Z an der linken oberen Ecke des Fensters – dort steht beim Einklappen auch der Zeiger
  const r = state.min ? { ...full, w: MINI, h: MINI, ...(state.x >= 0 ? { x: Math.min(Math.max(8, state.x), view.w - MINI - 8), y: Math.min(Math.max(8, state.y), view.h - MINI - 8) } : {}) } : full;

  const close = () => {
    onState({ open: false });
    say(Z.closed);
    toZen();
  };
  const fold = (min: boolean) => {
    flushSync(() => onState({ min }));
    say(min ? Z.folded : Z.unfolded);
    toHead(min);
  };
  const start = (size: boolean) => (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    if (!size && !state.min && (e.target as HTMLElement).closest('button:not(.zenwin__grip)')) return;
    drag.current = { id: e.pointerId, px: e.clientX, py: e.clientY, from: r, size, moved: false };
    wasMoved.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.px;
    const dy = e.clientY - d.py;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    if (!d.moved) setBusy(true);
    d.moved = wasMoved.current = true;
    if (d.size) return onState({ x: d.from.x, y: d.from.y, w: Math.max(ZEN_MIN.w, Math.min(d.from.w + dx, view.w - d.from.x - 8)), h: Math.max(ZEN_MIN.h, Math.min(d.from.h + dy, view.h - d.from.y - 8)) });
    onState({ x: Math.max(8, Math.min(d.from.x + dx, view.w - d.from.w - 8)), y: Math.max(8, Math.min(d.from.y + dy, view.h - d.from.h - 8)) });
  };
  const end = () => {
    drag.current = null;
    setBusy(false);
  };
  const arrows = (size: boolean) => (e: ReactKeyboardEvent) => {
    const k = e.shiftKey ? STEP * 5 : STEP;
    const d = { ArrowLeft: [-k, 0], ArrowRight: [k, 0], ArrowUp: [0, -k], ArrowDown: [0, k] }[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    const next = size
      ? { x: r.x, y: r.y, w: Math.max(ZEN_MIN.w, Math.min(r.w + d[0], view.w - r.x - 8)), h: Math.max(ZEN_MIN.h, Math.min(r.h + d[1], view.h - r.y - 8)) }
      : { x: Math.max(8, Math.min(r.x + d[0], view.w - r.w - 8)), y: Math.max(8, Math.min(r.y + d[1], view.h - r.h - 8)) };
    onState(next);
    say(size ? Z.sized(next.w ?? r.w, next.h ?? r.h) : Z.moved(next.x, next.y));
  };
  const drags = { onPointerMove: move, onPointerUp: end, onPointerCancel: end };

  return (
    <section
      ref={box}
      className={`zenwin${state.min ? ' is-min' : ''}${busy ? ' is-busy' : ''}`}
      style={{ left: r.x, top: r.y, width: r.w, height: r.h }}
      role="dialog"
      aria-label={Z.window}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.defaultPrevented) return;
        e.preventDefault();
        e.stopPropagation();
        close();
      }}
    >
      {state.min ? (
        <button type="button" className="zenwin__mini" onPointerDown={start(false)} {...drags} onKeyDown={arrows(false)} onClick={() => !wasMoved.current && fold(false)} title={Z.unfoldTitle} aria-label={Z.unfoldTitle}>
          <ZenLogo size={24} />
        </button>
      ) : (
        <header className="zenwin__head" onPointerDown={start(false)} {...drags}>
          <button type="button" className="launcher__btn zenwin__x" onClick={close} title={Z.close} aria-label={Z.close}>
            <Icon name="close" size={14} />
          </button>
          <button type="button" className="launcher__grip zenwin__grip" onKeyDown={arrows(false)} title={Z.grip} aria-label={Z.grip}>⠿</button>
          <ZenLogo size={16} />
          <h2 className="launcher__title">ES-zen</h2>
          {menu}
          <button type="button" className="launcher__btn" onClick={() => fold(true)} title={Z.fold} aria-label={Z.fold}>–</button>
        </header>
      )}
      <ZenFrame className="zenwin__frame" hidden={state.min} />
      {!state.min && (
        <button type="button" className="zenwin__size" onPointerDown={start(true)} {...drags} onKeyDown={arrows(true)} title={Z.size} aria-label={Z.size}>
          <span aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
