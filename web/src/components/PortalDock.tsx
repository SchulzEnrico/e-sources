/**
 * A532 (F-292, Enrico 26.12.2026): Offene Portale ohne Slot. Nichts stapelt sich mehr von selbst, was keinen Platz hat, liegt hier.
 * Schmale Leiste rechts am Desk, am Telefon gibt es keine Portale. Ein Klick holt das Portal nach vorn (`fromDock`).
 * A541 (F-290, P17): Mit `scroll` liegen die Portale rechts neben dem Desk. Dieselbe Leiste an derselben Stelle, ein Klick scrollt dorthin.
 */
import { type KeyboardEvent, useRef } from 'react';
import type { PanelMeta } from '../workspace/types';
import { hostOf, panelUrl } from '../workspace/workspace';
import { PORTAL_DOCK_TEXT as T, TERMS } from '../workspace/terms';
import { SiteIcon, useDisplay } from './SiteIcon';
import { notchOf } from '../workspace/modeWheel';
import { Icon } from './Icon';
import { focusShown } from './Overflow';

export interface DeskScroll { /** nach links bzw. rechts geht es weiter */ back: boolean; on: boolean; step: (dir: -1 | 1) => void; /** Portale, die gerade ganz zu sehen sind */ shown: string[] }
export function PortalDock({ list, onOpen, onClose, scroll }: { scroll?: DeskScroll; list: PanelMeta[]; onOpen: (id: string) => void; onClose: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const icons = useDisplay().favicons; const last = useRef(0);
  if (!list.length) return null;
  const go = (i: number) => focusShown(box.current?.querySelectorAll<HTMLElement>('.portdock__go')[(i + list.length) % list.length] ?? null);
  const onKey = (e: KeyboardEvent, i: number, id: string) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const step: Record<string, () => void> = {
      ArrowDown: () => go(i + 1), ArrowRight: () => go(i + 1), ArrowUp: () => go(i - 1), ArrowLeft: () => go(i - 1), Home: () => go(0), End: () => go(-1),
      Delete: () => { onClose(id); window.setTimeout(() => focusShown(box.current?.querySelectorAll<HTMLElement>('.portdock__go')[Math.min(i, list.length - 2)] ?? document.querySelector<HTMLElement>('.area [role="tab"][aria-selected="true"]')), 60); },
    };
    const f = step[e.key]; if (!f) return;
    e.preventDefault(); e.stopPropagation(); f();
  };
  return (
    <aside className="portdock" aria-label={scroll ? T.labelRight(list.length) : T.label(list.length)} onWheel={scroll && ((e) => { const d = notchOf(e.nativeEvent) || (Math.abs(e.deltaX) > 24 ? (e.deltaX > 0 ? 1 : -1) : 0); if (!d || Date.now() - last.current < 260) return; last.current = Date.now(); scroll.step(d); })}>
      <span className="portdock__head" title={scroll ? T.rightTerm : TERMS.portalDock}>{scroll ? T.headRight : T.head}</span>
      {scroll && <div className="portdock__steps kbar" role="group" aria-label={T.steps}>
        <button type="button" aria-label={T.back} title={T.back} aria-disabled={!scroll.back} onClick={() => scroll.step(-1)}><Icon name="chevronRight" size={14} className="icon is-flip" /></button>
        <button type="button" aria-label={T.on} title={T.on} aria-disabled={!scroll.on} onClick={() => scroll.step(1)}><Icon name="chevronRight" size={14} /></button>
      </div>}
      <div className="portdock__list" ref={box}>
        {list.map((p, i) => {
          const url = panelUrl(p);
          return (
            <div key={p.id} className="portdock__item">
              <button type="button" className="portdock__go" title={scroll ? T.goTitle(p.name, p.tabs.length) : T.openTitle(p.name, p.tabs.length)} aria-label={scroll ? T.go(p.name) : T.open(p.name)} aria-current={scroll?.shown.includes(p.id) || undefined} aria-keyshortcuts="Delete" onClick={() => onOpen(p.id)} onKeyDown={(e) => onKey(e, i, p.id)}>
                {url && hostOf(url) ? <SiteIcon url={url} size={16} on={icons} /> : <Icon name="portal" size={14} />}
                <span className="portdock__name">{p.name}</span>
              </button>
              {/* Per Tastatur schließt Entf, wie in der Stack-Leiste */}
              <button type="button" className="portdock__close" tabIndex={-1} aria-label={T.close(p.name)} title={T.close(p.name)} onClick={() => onClose(p.id)}>
                <Icon name="close" size={12} />
              </button>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
